"use strict";
/* Geo3D — cálculo puro del modo 3D y de las correlaciones (sin DOM; también `require` en Node).
   Ejes locales en metros: x = este, y = norte, z = cota. Ángulos en grados.
   Polaridad normal: la normal de las capas apunta hacia arriba y hacia el techo. */
var Geo3D = {
  R: Math.PI / 180,

  /* ---------- geodesia ---------- */
  /** marco local alrededor de (lat0, lon0): metros por grado (serie WGS84) */
  marco(lat0, lon0) {
    const f = lat0 * this.R;
    return { lat0, lon0,
      mx: 111412.84 * Math.cos(f) - 93.5 * Math.cos(3 * f) + 0.118 * Math.cos(5 * f),
      my: 111132.954 - 559.822 * Math.cos(2 * f) + 1.175 * Math.cos(4 * f) };
  },
  aXY(m, lat, lon) { return [(lon - m.lon0) * m.mx, (lat - m.lat0) * m.my]; },
  aLL(m, x, y) { return [m.lat0 + y / m.my, m.lon0 + x / m.mx]; },

  /* ---------- unidades y contactos ---------- */
  espesorTotal(units) { return units.reduce((s, u) => s + (Number(u.thickness) || 0), 0); },

  /** contactos de base a techo: la base de cada unidad y el techo de la última */
  contactos(units) {
    const out = []; let h = 0;
    units.forEach((u, i) => { out.push({ uid: u.uid, lado: "base", h, i }); h += Number(u.thickness) || 0; });
    if (units.length) out.push({ uid: units[units.length - 1].uid, lado: "techo", h, i: units.length });
    return out;
  },

  /** altura (m sobre la base) de una referencia {uid, lado}; null si la unidad ya no existe */
  altura(units, ref) {
    let h = 0;
    for (const u of units) {
      const t = Number(u.thickness) || 0;
      if (ref && u.uid === ref.uid) return ref.lado === "techo" ? h + t : h;
      h += t;
    }
    return null;
  },

  /** pares de correlaciones que se cruzan entre dos columnas: [{a, b, cols:[id, id]}] */
  cruces(corrs, cols) {
    const out = [], H = corrs.map((c) => new Map(cols.map((k) => [k.id, c.refs[k.id] ? this.altura(k.units, c.refs[k.id]) : null])));
    for (let i = 0; i < corrs.length; i++) for (let j = i + 1; j < corrs.length; j++) {
      const both = cols.filter((k) => H[i].get(k.id) != null && H[j].get(k.id) != null);
      buscar: for (let a = 0; a < both.length; a++) for (let b = a + 1; b < both.length; b++) {
        const da = H[i].get(both[a].id) - H[j].get(both[a].id), db = H[i].get(both[b].id) - H[j].get(both[b].id);
        if (da * db < 0) { out.push({ a: corrs[i], b: corrs[j], cols: [both[a].id, both[b].id] }); break buscar; }
      }
    }
    return out;
  },

  /** orden de puntos [{id, x, y}] a lo largo de su eje principal (de O a E, o de S a N): [{id, s}] en m */
  ordenar(pts) {
    if (!pts.length) return [];
    const n = pts.length, cx = pts.reduce((s, p) => s + p.x, 0) / n, cy = pts.reduce((s, p) => s + p.y, 0) / n;
    let xx = 0, yy = 0, xy = 0;
    for (const p of pts) { const a = p.x - cx, b = p.y - cy; xx += a * a; yy += b * b; xy += a * b; }
    const t = 0.5 * Math.atan2(2 * xy, xx - yy);
    let u = [Math.cos(t), Math.sin(t)];
    if (Math.abs(u[0]) > 1e-9 ? u[0] < 0 : u[1] < 0) u = [-u[0], -u[1]];
    const r = pts.map((p) => ({ id: p.id, s: (p.x - cx) * u[0] + (p.y - cy) * u[1] })).sort((a, b) => a.s - b.s);
    const s0 = r[0].s;
    return r.map((q) => ({ id: q.id, s: q.s - s0 }));
  },

  /* ---------- planos ---------- */
  /** normal unitaria hacia arriba de un plano con manteo `dip` hacia el azimut `dir` */
  normal(dip, dir) {
    const d = dip * this.R, a = dir * this.R;
    return [Math.sin(d) * Math.sin(a), Math.sin(d) * Math.cos(a), Math.cos(d)];
  },
  dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; },

  /** ejes unitarios del plano: rumbo (regla de la mano derecha) y línea de manteo */
  ejes(dip, dir) {
    const d = dip * this.R, a = dir * this.R;
    return { rumbo: [Math.sin(a - Math.PI / 2), Math.cos(a - Math.PI / 2), 0],
      manteo: [Math.sin(a) * Math.cos(d), Math.cos(a) * Math.cos(d), -Math.sin(d)] };
  },

  /** rectángulo del plano centrado en c: 4 esquinas y el tic que marca el sentido de manteo */
  tableta(c, dip, dir, r, k = 0.7) {
    const { rumbo: u, manteo: v } = this.ejes(dip, dir);
    const p = (a, b) => [0, 1, 2].map((i) => c[i] + r * (a * u[i] + b * v[i]));
    return { esquinas: [p(-1, -k), p(1, -k), p(1, k), p(-1, k)], tic: [p(0, 0), p(0, k)] };
  },

  /** altura estratigráfica de un plano {p:[x,y,z], dip, dir} sobre la base B de una columna */
  alturaDelPlano(pl, B) {
    return this.dot(this.normal(pl.dip, pl.dir), [pl.p[0] - B[0], pl.p[1] - B[1], pl.p[2] - B[2]]);
  },

  /** traza del plano sobre una grilla de cotas (fila 0 al norte): segmentos [[p, q]…] en x, y, z.
      g = {z, nx, ny, w, h}, centrada en el origen. Cuadrados marchantes sobre n·(terreno − p) = 0. */
  traza(pl, g) {
    const n = this.normal(pl.dip, pl.dir), { nx, ny, w, h, z } = g, F = new Float64Array(nx * ny), out = [];
    const X = (i) => (i / (nx - 1) - 0.5) * w, Y = (j) => (0.5 - j / (ny - 1)) * h;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i;
      F[k] = n[0] * (X(i) - pl.p[0]) + n[1] * (Y(j) - pl.p[1]) + n[2] * (z[k] - pl.p[2]);
      if (F[k] === 0) F[k] = 1e-9;
    }
    const cr = (i, j, a, b) => {
      const ka = j * nx + i, kb = b * nx + a, t = F[ka] / (F[ka] - F[kb]);
      return [X(i) + (X(a) - X(i)) * t, Y(j) + (Y(b) - Y(j)) * t, z[ka] + (z[kb] - z[ka]) * t];
    };
    for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
      const a = F[j * nx + i], b = F[j * nx + i + 1], c = F[(j + 1) * nx + i + 1], d = F[(j + 1) * nx + i];
      if (!(isFinite(a) && isFinite(b) && isFinite(c) && isFinite(d))) continue;
      const p = [];
      if (a * b < 0) p.push(cr(i, j, i + 1, j));
      if (b * c < 0) p.push(cr(i + 1, j, i + 1, j + 1));
      if (c * d < 0) p.push(cr(i, j + 1, i + 1, j + 1));
      if (d * a < 0) p.push(cr(i, j, i, j + 1));
      if (p.length === 2) out.push([p[0], p[1]]);
      else if (p.length === 4) {                                  // silla: decide el valor del centro
        if ((a + b + c + d) * a > 0) out.push([p[0], p[1]], [p[2], p[3]]);
        else out.push([p[0], p[3]], [p[1], p[2]]);
      }
    }
    return out;
  },

  /** autovalores y autovectores de una matriz simétrica 3×3 (Jacobi), de mayor a menor */
  eig3(A) {
    const a = A.map((r) => r.slice()), V = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    for (let s = 0; s < 50; s++) {
      if (Math.abs(a[0][1]) + Math.abs(a[0][2]) + Math.abs(a[1][2]) < 1e-14) break;
      for (const [p, q] of [[0, 1], [0, 2], [1, 2]]) {
        if (Math.abs(a[p][q]) < 1e-15) continue;
        const th = 0.5 * Math.atan2(2 * a[p][q], a[q][q] - a[p][p]), c = Math.cos(th), sn = Math.sin(th);
        for (let k = 0; k < 3; k++) { const x = a[k][p], y = a[k][q]; a[k][p] = c * x - sn * y; a[k][q] = sn * x + c * y; }
        for (let k = 0; k < 3; k++) { const x = a[p][k], y = a[q][k]; a[p][k] = c * x - sn * y; a[q][k] = sn * x + c * y; }
        for (let k = 0; k < 3; k++) { const x = V[k][p], y = V[k][q]; V[k][p] = c * x - sn * y; V[k][q] = sn * x + c * y; }
      }
    }
    return [0, 1, 2].map((i) => ({ val: a[i][i], vec: [V[0][i], V[1][i], V[2][i]] })).sort((x, y) => y.val - x.val);
  },

  /** plano de mejor ajuste por 3 o más puntos [[x,y,z]…].
      disp: dispersión (m) perpendicular a la línea principal de los puntos; alineados: es casi nula */
  ajustar(pts) {
    const n = pts.length;
    if (n < 3) return null;
    const c = [0, 1, 2].map((k) => pts.reduce((s, p) => s + p[k], 0) / n), C = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
    for (const p of pts) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) C[i][j] += (p[i] - c[i]) * (p[j] - c[j]);
    const e = this.eig3(C);
    let v = e[2].vec;
    if (v[2] < 0) v = v.map((x) => -x);
    return { p: c, dip: Math.atan2(Math.hypot(v[0], v[1]), v[2]) / this.R, dir: (Math.atan2(v[0], v[1]) / this.R + 360) % 360,
      rms: Math.sqrt(Math.max(0, e[2].val) / n), alineados: !(e[1].val > 4e-4 * e[0].val), disp: Math.sqrt(Math.max(0, e[1].val) / n), n };
  },
  /** incertidumbre (°) de un plano ajustado si cada punto tiene un error vertical `sz` (m):
      el plano puede girar alrededor de la línea principal de los puntos */
  errorAjuste(r, sz) { return Math.atan2(Math.max(sz, r.rms), Math.sqrt(r.n) * r.disp) / this.R; },

  /** ángulo (°) entre dos planos */
  angulo(a, b) {
    return Math.acos(Math.min(1, Math.abs(this.dot(this.normal(a.dip, a.dir), this.normal(b.dip, b.dir))))) / this.R;
  },

  /* ---------- fallas ---------- */
  /** superficie de una falla en metros locales. Dos formas de guardarla:
      {origen:"punto", lat, lon, z, dip, dir}: plano por un punto.
      {origen:"traza", pts:[[lat, lon, z]…], dip|null, dir|null, lado}: la traza prolongada con manteo constante;
      sin `dir` mantea perpendicular a la cuerda de la traza, hacia su `lado`; sin `dip` se toma vertical. */
  superficie(f, m) {
    const tiene = (v) => v != null && v !== "" && isFinite(v);
    if (f.origen === "punto") {
      const q = this.aXY(m, f.lat, f.lon), dip = Math.max(1, f.dip);
      return { plano: true, p: [q[0], q[1], f.z], dip, dir: f.dir, n: this.normal(dip, f.dir), supuesta: false };
    }
    const pts = (f.pts || []).map((p) => [...this.aXY(m, p[0], p[1]), p[2]]);
    if (pts.length < 2) return null;
    const a = pts[0], b = pts[pts.length - 1], dx = b[0] - a[0], dy = b[1] - a[1];
    if (Math.hypot(dx, dy) < 1) return null;
    const az = Math.atan2(dx, dy) / this.R, dir = ((tiene(f.dir) ? Number(f.dir) : az + (f.lado === "izquierda" ? -90 : 90)) % 360 + 360) % 360;
    const dip = tiene(f.dip) ? Math.max(1, Number(f.dip)) : 90, r = dir * this.R, v = [Math.sin(r), Math.cos(r)], u = [-v[1], v[0]];
    return { plano: false, pts, dip, dir, supuesta: !tiene(f.dip), v, u, q: pts.map((p) => [p[0] * u[0] + p[1] * u[1], p[0] * v[0] + p[1] * v[1], p[2]]) };
  },
  /** posición de un punto respecto de la falla: s = distancia (m), positiva en el bloque hacia el que mantea
      (el colgante); dentro = false si queda más allá de los extremos de la traza */
  ladoFalla(S, p) {
    if (S.plano) return { s: this.dot(S.n, [p[0] - S.p[0], p[1] - S.p[1], p[2] - S.p[2]]), dentro: true };
    const u = p[0] * S.u[0] + p[1] * S.u[1], v = p[0] * S.v[0] + p[1] * S.v[1], d = S.dip * this.R, cot = S.dip >= 90 ? 0 : 1 / Math.tan(d);
    const s = (vt, zt) => (v - vt - (zt - p[2]) * cot) * Math.sin(d);
    let r = null;
    for (let i = 1; i < S.q.length; i++) {
      const a = S.q[i - 1], b = S.q[i], du = b[0] - a[0];
      if (Math.abs(du) < 1e-9 || (u - a[0]) * (u - b[0]) > 0) continue;
      const t = (u - a[0]) / du, k = s(a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t);
      if (r == null || Math.abs(k) < Math.abs(r)) r = k;
    }
    if (r != null) return { s: r, dentro: true };
    const e = S.q.reduce((a, b) => Math.abs(b[0] - u) < Math.abs(a[0] - u) ? b : a);
    return { s: s(e[1], e[2]), dentro: false };
  },
  /** fracciones (0–1) del tramo a→b en que atraviesa la falla */
  cortesFalla(S, a, b, n = 80) {
    const en = (t) => { const r = this.ladoFalla(S, [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t)); if (Math.abs(r.s) < 1e-9) r.s = 1e-9; return r; }, out = [];
    let p = en(0);
    for (let i = 1; i <= n; i++) {
      const q = en(i / n);
      if (p.s * q.s < 0 && p.dentro && q.dentro) {
        let lo = (i - 1) / n, hi = i / n;
        for (let j = 0; j < 30; j++) { const c = (lo + hi) / 2; if (en(c).s * p.s > 0) lo = c; else hi = c; }
        // un salto brusco de s no es un corte: pasa donde la traza se devuelve
        if (Math.abs(en(lo).s) < 1) out.push((lo + hi) / 2);
      }
      p = q;
    }
    return out;
  },
  /** ¿quedan a y b en bloques distintos? (número impar de cortes) */
  separados(S, a, b) { return this.cortesFalla(S, a, b).length % 2 === 1; },
  /** recorta un polígono [[x,y,z]…] y deja lo que está en el mismo bloque que `ref` */
  recortar(pol, S, ref) {
    const g = Math.sign(this.ladoFalla(S, ref).s) || 1, f = (p) => { const r = this.ladoFalla(S, p); return r.dentro ? r.s * g : Infinity; };
    const F = pol.map(f), out = [];
    pol.forEach((a, i) => {
      const j = (i + 1) % pol.length, b = pol[j];
      if (F[i] >= 0) out.push(a);
      if (F[i] * F[j] < 0) { const t = isFinite(F[i]) && isFinite(F[j]) ? F[i] / (F[i] - F[j]) : 0.5; out.push([0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * t)); }
    });
    return out.length > 2 ? out : [];
  },
  /** separación de un mismo contacto a ambos lados de una falla. a, b: posición en cada bloque; ma, mb: su manteo {dip, dir}.
      estrat = separación estratigráfica (m, perpendicular a las capas): promedio de prolongar la capa desde a y desde b;
      dif = cuánto discrepan. buz = desplazamiento equivalente según el manteo de la falla (m, + = colgante baja: sentido
      normal), si no hubo componente de rumbo, y k = cuánto separa las capas cada metro de ese desplazamiento;
      brazo = metros de separación por radián de error en el manteo (prolongar la capa lejos amplifica el error); buz es null si la falla es casi paralela a las capas, vertical o sin manteo. */
  separacion(S, a, ma, b, mb) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], na = this.normal(ma.dip, ma.dir), nb = this.normal(mb.dip, mb.dir);
    const g = this.ladoFalla(S, b).s > 0 ? 1 : -1, ea = this.dot(na, d) * g, eb = this.dot(nb, d) * g, e = (ea + eb) / 2;
    const w = this.ejes(S.dip, S.dir).manteo, k = (this.dot(na, w) + this.dot(nb, w)) / 2;
    const br = (m) => { const j = this.ejes(m.dip, m.dir); return Math.hypot(this.dot(j.manteo, d), this.dot(j.rumbo, d) * Math.sin(m.dip * this.R)); };
    return { estrat: Math.abs(e), dif: Math.abs(ea - eb), k, brazo: Math.max(br(ma), br(mb)), buz: S.supuesta || S.dip > 89 || Math.abs(k) < 0.17 ? null : e / k };
  },

  /* ---------- columna sobre la ladera ---------- */
  /** manteo {dip, dir} de cada unidad; las que no tienen toman el de la más cercana. null si ninguna tiene */
  manteos(units, rumboDe) {
    const own = units.map((u) => {
      const r = rumboDe(u.rumbo), d = parseFloat(u.manteo);
      return r == null || !isFinite(d) || d < 0 || d > 90 ? null
        : { dip: d, dir: (r + (u.dirBuz === "izquierda" ? 270 : 90)) % 360 };
    });
    if (!own.some(Boolean)) return null;
    return own.map((o, i) => {
      for (let k = 0; !o && k < own.length; k++) o = own[i - k] || own[i + k] || null;
      return o;
    });
  },

  /** recorrido medido en terreno para una unidad: avance horizontal hacia el techo [dx, dy] o null */
  avance(u, m) {
    const L = parseFloat(u.dh), az = parseFloat(u.azTraza), dH = Math.abs(parseFloat(u.deltaH));
    if (!(L > 0) || !isFinite(az)) return null;
    const a = az * this.R, v = [Math.sin(a) * L, Math.cos(a) * L];
    if (m && isFinite(dH)) {
      // desnivel con signo: «neg» = la ladera cae hacia donde mantean las capas
      const cg = Math.cos((az - m.dir) * this.R), dz = dH * (u.signChoice === "pos" ? 1 : -1) * (cg >= 0 ? 1 : -1);
      if (this.dot(this.normal(m.dip, m.dir), [v[0], v[1], dz]) < 0) return [-v[0], -v[1]];   // se midió de techo a base
    }
    return v;
  },

  /** ubica cada contacto sobre el terreno.
      base [x,y], techo [x,y]|null, zEn(x,y) → cota o null, paso en m.
      → {metodo: "medidas"|"manteo"|"proporcional", contactos:[{x,y,z,h}], linea:[{x,y,z,h}], cierre, avisos} o null */
  ladera(units, o) {
    const n = units.length, H = this.espesorTotal(units), av = [];
    if (!n || !(H > 0)) return null;
    const m = this.manteos(units, o.rumboDe), B = o.base, T = o.techo;
    const D = T ? Math.hypot(T[0] - B[0], T[1] - B[1]) : 0, paso = o.paso || 10;
    const alt = [0]; for (const u of units) alt.push(alt[alt.length - 1] + (Number(u.thickness) || 0));
    const fin = (metodo, xy, cierre) => {
      const linea = [], cont = [];
      for (let i = 0; i <= n; i++) {
        const z = o.zEn(xy[i][0], xy[i][1]);
        if (z == null) return null;
        cont.push({ x: xy[i][0], y: xy[i][1], z, h: alt[i] });
      }
      for (let i = 0; i < n; i++) {
        const a = cont[i], b = cont[i + 1], k = Math.max(1, Math.min(400, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / paso)));
        for (let j = i ? 1 : 0; j <= k; j++) {
          const x = a.x + (b.x - a.x) * j / k, y = a.y + (b.y - a.y) * j / k, z = o.zEn(x, y);
          if (z == null) return null;
          linea.push({ x, y, z, h: a.h + (b.h - a.h) * j / k });
        }
      }
      return { metodo, contactos: cont, linea, cierre, avisos: av };
    };

    // espesor que resulta de las coordenadas, el relieve y los manteos
    const perfil = [];
    let geo = null;
    if (T && D > 0) {
      const N = Math.max(40, Math.min(2000, Math.ceil(D / Math.max(1, paso / 2))));
      for (let i = 0; i <= N; i++) {
        const x = B[0] + (T[0] - B[0]) * i / N, y = B[1] + (T[1] - B[1]) * i / N;
        perfil.push([x, y, o.zEn(x, y)]);
      }
      if (perfil.some((p) => p[2] == null)) return null;
    }
    /** recorre el perfil acumulando espesor con el manteo de la unidad en que se está; k = factor de cierre */
    const recorrer = (k) => {
      const xy = [perfil[0].slice(0, 2)]; let h = 0, i = 0;
      for (let j = 1; j < perfil.length; j++) {
        const a = perfil[j - 1], b = perfil[j], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
        let t = 0;
        while (t < 1) {
          const nn = this.normal(m[Math.min(i, n - 1)].dip, m[Math.min(i, n - 1)].dir), r = this.dot(nn, d);
          const falta = k > 0 && i < n - 1 ? alt[i + 1] * k - h : Infinity;
          if (r * (1 - t) < falta) { h += r * (1 - t); break; }
          const dt = Math.max(0, falta / r); t += dt; h += r * dt; i++;
          xy.push([a[0] + d[0] * t, a[1] + d[1] * t]);
        }
      }
      return { h, xy };
    };
    if (m && perfil.length) {
      // el factor de cierre se afina porque el manteo cambia de una unidad a otra
      let k = 1, r = recorrer(1);
      geo = r.h;
      for (let it = 0; it < 30 && r.h > 0; it++) { const q = r.h / H; if (Math.abs(q - k) < 1e-5) break; k = (k + q) / 2; r = recorrer(k); }
      if (r.h > 0) r = recorrer(k);
      if (r.h > 0 && r.xy.length === n && k > 0.5 && k < 2) { r.xy.push(T.slice(0, 2)); r.k = k; perfil.r = r; }
    }
    const cierre = geo == null ? {} : { espesor: H, calculado: geo, dif: geo - H };

    // 1) medidas de terreno por unidad
    const pasos = units.map((u, i) => this.avance(u, m && m[i]));
    if (pasos.every(Boolean)) {
      const xy = [B.slice(0, 2)], L = pasos.map((v) => Math.hypot(v[0], v[1])), Lt = L.reduce((a, b) => a + b, 0);
      for (const v of pasos) { const p = xy[xy.length - 1]; xy.push([p[0] + v[0], p[1] + v[1]]); }
      if (T && D > 0) {
        const e = [T[0] - xy[n][0], T[1] - xy[n][1]], d = Math.hypot(e[0], e[1]);
        cierre.descalce = d; cierre.recorrido = Lt;
        if (d <= 0.25 * Lt) {                                    // reparte el descalce según lo recorrido
          let s = 0;
          for (let i = 1; i <= n; i++) { s += L[i - 1]; xy[i][0] += e[0] * s / Lt; xy[i][1] += e[1] * s / Lt; }
          return fin("medidas", xy, cierre);
        }
        av.push(`Las medidas de terreno terminan a ${Math.round(d)} m del techo indicado (más de 25 % del recorrido): no se usaron para ubicar los contactos.`);
      } else return fin("medidas", xy, cierre);
    }
    if (!T || !(D > 0)) return null;
    // 2) corte del terreno con el plano de cada contacto
    if (perfil.r) return fin("manteo", perfil.r.xy, cierre);
    if (m) av.push("Las coordenadas, el relieve y los manteos no son compatibles con el espesor de la columna: revisa base, techo y sentido de manteo.");
    // 3) reparto proporcional
    return fin("proporcional", alt.map((h) => [B[0] + (T[0] - B[0]) * h / H, B[1] + (T[1] - B[1]) * h / H]), cierre);
  },

  /* ---------- relieve ---------- */
  /** paleta turbo aproximada (polinomio de Google, Apache-2.0); x en [0,1] → [r,g,b] 0–255 */
  turbo(x) {
    x = Math.max(0, Math.min(1, x));
    const p = (c) => Math.round(255 * Math.max(0, Math.min(1, c.reduceRight((s, k) => s * x + k, 0))));
    return [p([0.13572138, 4.61539260, -42.66032258, 132.13108234, -152.94239396, 59.28637943]),
      p([0.09140261, 2.19418839, 4.84296658, -14.18503333, 4.27729857, 2.82956604]),
      p([0.10667330, 12.64194608, -60.58204836, 110.36276771, -89.90310912, 27.34824973])];
  },
  /** sombreado (az 315°, alt 45°) de una grilla con fila 0 al norte */
  sombra(z, nx, ny, cell) {
    const out = new Float32Array(nx * ny);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const a = Math.max(0, i - 1), b = Math.min(nx - 1, i + 1), c = Math.max(0, j - 1), d = Math.min(ny - 1, j + 1);
      const gx = (z[j * nx + b] - z[j * nx + a]) / ((b - a) * cell), gy = (z[c * nx + i] - z[d * nx + i]) / ((d - c) * cell);
      out[j * nx + i] = Math.max(0, (gx * 0.5 - gy * 0.5 + Math.SQRT1_2) / Math.hypot(gx, gy, 1));
    }
    return out;
  },
};
if (typeof module === "object" && module.exports) module.exports = Geo3D;
