"use strict";
/* Dem3D — relieve e imágenes para el 3D: teselas Terrarium, GeoTIFF propio y zona sin conexión.
   Adaptado de perfiles-geologicos/pwa/js/{dem,zone}.js. b = {n, s, e, w} en grados. */
var Dem3D = {
  Z: 13,                                   // ~15 m/píxel en Chile; la fuente es de ~30 m
  CACHE: "colest-teselas-v1",              // sobrevive a las actualizaciones (ver sw.js)
  listas: new Map(),
  propio: null,
  URLS: {
    dem: (z, x, y) => `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`,
    esri: (z, x, y) => `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`,
    s2: (z, x, y) => `https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2020_3857/default/g/${z}/${y}/${x}.jpg`,
  },

  async abrirCache() { try { return await caches.open(this.CACHE); } catch { return null; } },   // file:// no tiene

  /** tesela como Blob: primero la zona guardada, después la red; null si no hay */
  async blob(url) {
    const c = await this.abrirCache();
    if (c) { const r = await c.match(url).catch(() => null); if (r) return r.blob(); }
    try { const r = await fetch(url, { mode: "cors", credentials: "omit" }); return r.ok ? await r.blob() : null; } catch { return null; }
  },

  pix(lat, lon, z) {
    const n = 256 * 2 ** z, s = Math.sin(lat * Math.PI / 180);
    return [(lon + 180) / 360 * n, (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n];
  },
  rango(b, z) {
    const a = this.pix(b.n, b.w, z), c = this.pix(b.s, b.e, z), f = (v) => Math.floor(v / 256);
    return { x0: f(a[0]), y0: f(a[1]), x1: f(c[0]), y1: f(c[1]) };
  },
  cuenta(b, z) { const r = this.rango(b, z); return (r.x1 - r.x0 + 1) * (r.y1 - r.y0 + 1); },

  async tesela(z, x, y) {
    const k = `${z}/${x}/${y}`;
    if (this.listas.has(k)) return this.listas.get(k);
    const bl = await this.blob(this.URLS.dem(z, x, y));
    if (!bl) return null;                                         // sin red: se reintenta la próxima vez
    try {
      const bmp = await createImageBitmap(bl, { colorSpaceConversion: "none", premultiplyAlpha: "none" });
      const cv = document.createElement("canvas"); cv.width = cv.height = 256;
      const c = cv.getContext("2d", { willReadFrequently: true });
      c.drawImage(bmp, 0, 0);
      const d = c.getImageData(0, 0, 256, 256).data;
      this.listas.set(k, d);
      return d;
    } catch { return null; }
  },

  /** deja listas las teselas del recuadro; devuelve cuántas faltaron */
  async preparar(b, z) {
    const r = this.rango(b, z), t = [];
    for (let x = r.x0; x <= r.x1; x++) for (let y = r.y0; y <= r.y1; y++) t.push(this.tesela(z, x, y));
    return (await Promise.all(t)).filter((q) => !q).length;
  },

  /** píxel global, también a través del borde de tesela */
  px(gx, gy, z) {
    const tx = Math.floor(gx / 256), ty = Math.floor(gy / 256), d = this.listas.get(`${z}/${tx}/${ty}`);
    if (!d) return null;
    const i = ((gy - ty * 256) * 256 + (gx - tx * 256)) * 4;
    return d[i] * 256 + d[i + 1] + d[i + 2] / 256 - 32768;
  },
  /** cota del relieve global (bilineal entre centros de píxel) */
  global(lat, lon, z) {
    const p = this.pix(lat, lon, z), fx = p[0] - 0.5, fy = p[1] - 0.5, x = Math.floor(fx), y = Math.floor(fy), u = fx - x, v = fy - y;
    const a = this.px(x, y, z), b = this.px(x + 1, y, z), c = this.px(x, y + 1, z), d = this.px(x + 1, y + 1, z);
    if (a == null || b == null || c == null || d == null) return a ?? b ?? c ?? d;
    return (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + d * u) * v;
  },
  cota(lat, lon, z) { return this.enPropio(lat, lon) ?? this.global(lat, lon, z); },

  /* ---------- relieve propio (GeoTIFF) ---------- */
  /** sistema de un código EPSG de uso en Chile → {geo} o {zona, sur, datum}; null si no se reconoce */
  crs(c) {
    if ([4326, 4170, 4674, 5360, 8949, 9148, 9153, 9184, 20041].includes(c)) return { geo: true, datum: "WGS84" };
    const w = /^32([67])(\d\d)$/.exec(String(c));
    if (w) return { zona: Number(w[2]), sur: w[1] === "7", datum: "WGS84" };
    const S = { "SIRGAS-Chile": { 17: [31977, 31992], 18: [5362, 8950, 9149, 9154, 20048, 31978, 31993], 19: [5361, 8951, 9150, 9155, 20049, 31979, 31994] },
      PSAD56: { 17: [24877], 18: [24878], 19: [24879] }, SAD69: { 17: [29177, 29187], 18: [29178, 29188], 19: [29179, 29189] } };
    for (const [datum, z] of Object.entries(S)) for (const [zona, l] of Object.entries(z)) if (l.includes(c)) return { zona: Number(zona), sur: true, datum };
    return null;
  },

  /** lee un GeoTIFF de cotas; aUtm = conversión WGS84 → UTM de la app */
  async cargar(buf, nombre, aUtm) {
    const img = await (await GeoTIFF.fromArrayBuffer(buf)).getImage(), w = img.getWidth(), h = img.getHeight();
    if (w * h > 64e6) throw new Error(`el DEM es muy grande (${w}×${h}): recórtalo a la zona`);
    const gk = img.getGeoKeys() || {}, code = gk.ProjectedCSTypeGeoKey || gk.GeographicTypeGeoKey;
    if (!code || code === 32767) throw new Error("el GeoTIFF no declara su código EPSG");
    const crs = this.crs(code);
    if (!crs) throw new Error(`sistema EPSG:${code} no soportado (usa WGS84, SIRGAS, o UTM en PSAD56 o SAD69)`);
    const [ox, oy] = img.getOrigin(), [rx, ry] = img.getResolution(), ras = await img.readRasters({ samples: [0] });
    this.propio = { nombre, w, h, d: ras[0], ox, oy, rx, ry, nd: img.getGDALNoData(), res: Math.abs(rx) * (crs.geo ? 111000 : 1),
      ir: crs.geo ? (la, lo) => [lo, la] : (la, lo) => { const u = aUtm(la, lo, crs.zona, crs.sur, crs.datum); return [u.E, u.N]; } };
  },
  /** cota bilineal del relieve propio; null fuera de él o sin dato */
  enPropio(lat, lon) {
    const u = this.propio;
    if (!u) return null;
    const [x, y] = u.ir(lat, lon), fx = (x - u.ox) / u.rx - 0.5, fy = (y - u.oy) / u.ry - 0.5;
    if (!(fx >= 0 && fy >= 0 && fx <= u.w - 1 && fy <= u.h - 1)) return null;
    const i = Math.min(u.w - 2, Math.floor(fx)), j = Math.min(u.h - 2, Math.floor(fy)), a = fx - i, b = fy - j, k = j * u.w + i;
    const v = [u.d[k], u.d[k + 1], u.d[k + u.w], u.d[k + u.w + 1]];
    if (v.some((q) => !isFinite(q) || q === u.nd || q < -1000 || q > 9000)) return null;
    return (v[0] * (1 - a) + v[1] * a) * (1 - b) + (v[2] * (1 - a) + v[3] * a) * b;
  },

  /* ---------- zona sin conexión ---------- */
  plan(b, z) {
    const t = [], add = (u, q) => { const r = this.rango(b, q); for (let x = r.x0; x <= r.x1; x++) for (let y = r.y0; y <= r.y1; y++) t.push(u(q, x, y)); };
    add(this.URLS.dem, z);
    for (let q = 11; q <= 14; q++) add(this.URLS.s2, q);
    return t;
  },
  async guardarZona(b, z, avance) {
    const c = await this.abrirCache();
    if (!c) throw new Error("este navegador no permite guardar la zona (abre la app desde su dirección https)");
    const cola = this.plan(b, z), total = cola.length; let hechas = 0, malas = 0;
    await Promise.all(Array.from({ length: 6 }, async () => {
      while (cola.length) {
        const u = cola.shift();
        try { if (!(await c.match(u))) { const r = await fetch(u, { mode: "cors", credentials: "omit" }); if (!r.ok) throw 0; await c.put(u, r); } } catch { malas++; }
        avance(++hechas, total);
      }
    }));
    return { total, malas };
  },
  async borrarZona() { try { return await caches.delete(this.CACHE); } catch { return false; } },
};
if (typeof module === "object" && module.exports) module.exports = Dem3D;
