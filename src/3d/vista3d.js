"use strict";
/* Vista3D — columnas, planos y correlaciones sobre el relieve (Three.js).
   Escena adaptada de perfiles-geologicos/pwa/js/view3d.js. Ejes: x este, y norte, z cota;
   los cálculos van en metros (Geo3D) y la escena en km. La exageración vertical es la
   escala z de `mundo`. React entrega datos y acciones en `Vista3D.host` (ver app.jsx) y
   llama a cambio() cuando algo cambia; aquí no se guarda nada del proyecto. */
var Vista3D = {
  on: false, host: null, T: null, c: null, m: null, seq: 0, texs: new Map(),
  op: { modo: "poste", amp: 0, ve: 1, tex: "cota", alfa: 1, margen: 1, relleno: false, rotulos: true, cortar: true },
  abierto: new Set(["col"]), herr: null, plSel: null, faSel: null, trz: [],
  TIPOS: { litologica: "Litológica", cronologica: "Cronológica", bio: "Bioestratigráfica", guia: "Capa guía" },
  COLORES: ["#e4572e", "#2f9ed8", "#f2b134", "#7b5ea7", "#3aa66b", "#d6438a", "#8d6e4c", "#25b6b0"],

  $(id) { return document.getElementById(id); },
  esc: (s) => String(s ?? "").replace(/[&<>"']/g, (q) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[q])),
  n: (v, d = 0) => v == null || !isFinite(v) ? "—" : Number(v).toLocaleString("es-CL", { minimumFractionDigits: d, maximumFractionDigits: d }),
  id: () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
  movil: () => matchMedia("(max-width:760px)").matches,

  /* ================= abrir y cerrar ================= */
  /** las librerías van incrustadas como texto inerte: se ejecutan recién aquí */
  libreria(id, global) {
    if (window[global]) return window[global];
    const s = document.createElement("script");
    s.textContent = this.$(id).textContent;
    document.head.appendChild(s); s.remove();
    if (!window[global]) throw new Error("no se pudo iniciar " + global);
    return window[global];
  },

  async abrir() {
    if (this.on) return;
    this.on = true;
    try { Object.assign(this.op, JSON.parse(localStorage.getItem("colest.v3d") || "{}")); } catch { /* sin almacenamiento */ }
    const r = document.createElement("div");
    r.id = "v3d"; r.innerHTML = `<canvas id="v3cv" tabindex="0" aria-label="Columnas sobre el relieve: arrastra para desplazarte; con Mayús, para girar e inclinar"></canvas>
      <div id="v3nav" role="group" aria-label="Navegación"><button id="v3bru" data-a="norte" title="Clic: norte arriba. Arrastrar: girar e inclinar" aria-label="Brújula: norte arriba"><svg viewBox="-20 -20 40 40" width="38" height="38" aria-hidden="true"><path d="M0-18 5 0H-5Z" fill="#C0392B"/><path d="M0 18 5 0H-5Z" fill="#8B7A5E"/></svg></button><button id="v3incl" data-a="inclinar" title="Ver desde arriba o en perspectiva">2D</button><button class="zz" data-a="zoom" data-v="0.6" title="Acercar" aria-label="Acercar">+</button><button class="zz" data-a="zoom" data-v="1.67" title="Alejar" aria-label="Alejar">−</button></div>
      <div id="v3panel" class="${this.movil() ? "shut" : ""}"><div class="vh"><button data-a="panel" aria-label="Mostrar u ocultar los controles">☰</button><b>Columnas en 3D</b><button data-a="cerrar" aria-label="Volver al editor">✕</button></div><div id="v3b"></div></div>
      <div id="v3herr" hidden></div><div id="v3info" hidden></div><div id="v3msg" role="status"></div><div id="v3pie"></div>
      <input id="v3file" type="file" accept=".tif,.tiff" hidden>`;
    document.body.appendChild(r); document.body.style.overflow = "hidden";
    r.addEventListener("click", (e) => { const b = e.target.closest("[data-a]"); if (b && b.tagName !== "SELECT" && b.tagName !== "INPUT") this.accion(b.dataset, b); });
    r.addEventListener("change", (e) => { const b = e.target; if (b.dataset.a) this.accion(b.dataset, b); });
    r.addEventListener("input", (e) => { const b = e.target; if (b.type === "range") this.rango(b); });
    this.$("v3file").onchange = (e) => this.cargarDem(e.target.files[0]);
    this.tecla = (e) => { if (e.key === "Escape") { if (this.herr) this.usar(null); else this.cerrar(); } };
    addEventListener("keydown", this.tecla);
    this.msg("Iniciando el 3D…");
    await new Promise((k) => setTimeout(k, 30));
    try {
      this.T = this.libreria("lib-three", "THREE");
      if (!this.on) return;
      this.escena();
      if (!Dem3D.propio) {
        const g = await this.host.idbGet("demPropio").catch(() => null);
        if (g && g.buf) { this.libreria("lib-geotiff", "GeoTIFF"); await Dem3D.cargar(g.buf, g.nombre, this.host.aUtm).catch(() => {}); }
      }
      await this.rehacer();
    } catch (e) { this.falla(e); }
  },

  cerrar() {
    if (!this.on) return;
    this.on = false; this.seq++; this.herr = null;
    removeEventListener("keydown", this.tecla);
    const c = this.c;
    if (c) { c.ro.disconnect(); c.controls.dispose(); cancelAnimationFrame(c.raf); this.vaciar(c.mundo); c.r.dispose(); c.r.forceContextLoss(); }   // iOS limita los contextos vivos
    this.c = this.m = null; this.texs.clear();
    this.$("v3d").remove(); document.body.style.overflow = "";
    this.host.cerrar();
  },

  msg(t, mal) { const e = this.$("v3msg"); if (e) { e.textContent = t || ""; e.hidden = !t; e.classList.toggle("mal", !!mal); } },
  falla(e) { console.error(e); if (this.on) this.msg("No se pudo armar el 3D: " + e.message, true); },
  cambio() { clearTimeout(this.tm); if (this.on && this.c) this.tm = setTimeout(() => this.rehacer().catch((e) => this.falla(e)), 60); },
  guardarOp() { try { localStorage.setItem("colest.v3d", JSON.stringify(this.op)); } catch { /* sin almacenamiento */ } },

  /* ================= escena ================= */
  escena() {
    const T = this.T, cv = this.$("v3cv"), r = new T.WebGLRenderer({ canvas: cv, antialias: true });
    r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); r.setClearColor(new T.Color(0x1b150e), 1);
    const scene = new T.Scene(), mundo = new T.Group(), cam = new T.PerspectiveCamera(38, 1, 0.01, 1000), g = {};
    scene.add(mundo); cam.up.set(0, 0, 1);
    for (const k of ["relieve", "planos", "fallas", "cols", "corr", "herr"]) mundo.add(g[k] = new T.Group());
    const controls = new T.OrbitControls(cam, cv);
    controls.maxPolarAngle = Math.PI * 0.97; controls.addEventListener("change", () => { this.recorte(); this.dibujar(); });
    const ro = new ResizeObserver(() => this.medida());
    this.c = { r, scene, mundo, cam, controls, g, ro, raf: 0, rot: [], postes: [] };
    ro.observe(this.$("v3d")); this.medida(); this.navegar();
    let d = null;
    cv.addEventListener("pointerdown", (e) => { d = [e.clientX, e.clientY]; });
    cv.addEventListener("pointerup", (e) => { if (d && e.button === 0 && this.m && Math.hypot(e.clientX - d[0], e.clientY - d[1]) < 7) this.toque(e); d = null; });
    cv.addEventListener("webglcontextlost", (e) => { e.preventDefault(); if (this.on && this.c && this.c.r === r) this.msg("El navegador liberó la memoria gráfica: cierra y vuelve a abrir el 3D.", true); });
  },
  recorte() {
    const c = this.c; if (!this.m) return;
    const near = Math.max(0.0005, Math.min(this.m.ext / 1000 * 0.004, c.controls.getDistance() * 0.05));
    if (Math.abs(near - c.cam.near) > near * 0.1) { c.cam.near = near; c.cam.updateProjectionMatrix(); }
  },
  /** la columna bajo el cursor o, si no hay, el terreno */
  bajo(e) {
    return this.m && (this.rayo(e, this.c.g.cols.children.filter((o) => o.userData.col))[0] || this.rayo(e, [this.m.malla])[0]);
  },
  /** antes de acercar, lleva el centro de giro a la profundidad de lo que hay bajo el cursor (la imagen no cambia):
      así la distancia se mide hasta la columna y no hasta el terreno que tiene encima */
  apuntar(e) {
    const c = this.c, q = c && this.bajo(e); if (!q) return;
    const v = c.cam.getWorldDirection(new this.T.Vector3()), d = q.point.clone().sub(c.cam.position).dot(v);
    if (d > c.controls.minDistance) c.controls.target.copy(c.cam.position).addScaledVector(v, d);
  },
  /* ---- navegación como en Google Earth ---- */
  navegar() {
    const c = this.c, k = c.controls, cv = this.$("v3cv"), cont = this.$("v3d"), bru = this.$("v3bru"), mano = k._panUp;
    // valores de THREE.MOUSE (0 girar, 1 zoom, 2 desplazar) y THREE.TOUCH (1 desplazar, 3 zoom y girar); Mayús o Ctrl + izquierdo gira
    Object.assign(k.mouseButtons, { LEFT: 2, MIDDLE: 0, RIGHT: 1 }); Object.assign(k.touches, { ONE: 1, TWO: 3 });
    k.zoomToCursor = true; k.keyPanSpeed = 40; k.listenToKeyEvents(cv);
    // se desplaza sobre el terreno; casi de perfil, en el plano de la pantalla (si no, no se podría subir ni bajar por un sondaje)
    const plano = () => { k.screenSpacePanning = Math.abs(Math.PI / 2 - k.getPolarAngle()) < 0.35; };
    for (const t of ["pointerdown", "wheel", "keydown"]) cont.addEventListener(t, plano, { capture: true, passive: true });
    k._panUp = (d, m) => mano.call(k, k.screenSpacePanning ? d : d / Math.max(0.3, Math.abs(Math.cos(k.getPolarAngle()))), m);   // el terreno sigue al cursor
    // acercar apunta primero a lo que se está mirando: rueda, botón derecho y pellizco
    cont.addEventListener("wheel", (e) => { if (e.target === cv) { c.anim = 0; this.apuntar(e); } }, { capture: true, passive: true });
    const toques = new Map();
    cont.addEventListener("pointerdown", (e) => {
      if (e.target !== cv) return;
      if (e.pointerType !== "touch") { if (e.button === 2) this.apuntar(e); return; }
      if (e.isPrimary) toques.clear();
      toques.set(e.pointerId, e);
      if (toques.size === 2) { const [a, b] = [...toques.values()]; this.apuntar({ clientX: (a.clientX + b.clientX) / 2, clientY: (a.clientY + b.clientY) / 2 }); }
    }, { capture: true });
    for (const t of ["pointerup", "pointercancel"]) cont.addEventListener(t, (e) => toques.delete(e.pointerId), { capture: true });
    // al arrastrar sobre la columna o el terreno, el punto tomado queda bajo el cursor
    let toma = null; const T = this.T, rc = new T.Raycaster();
    const suelo = (e, z) => { const r = cv.getBoundingClientRect(); rc.setFromCamera(new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2), c.cam); const { origin: o, direction: v } = rc.ray, t = (z - o.z) / v.z; return t > 0 && isFinite(t) ? v.clone().multiplyScalar(t).add(o) : null; };
    cv.addEventListener("pointerdown", (e) => { const q = !k.screenSpacePanning && this.bajo(e); toma = q ? q.point.clone() : null; });
    for (const h of ["_handleMouseMovePan", "_handleTouchMovePan"]) {
      const orig = k[h];
      k[h] = (e) => {
        const p = toma && suelo(e, toma.z);
        if (!p || p.distanceTo(c.cam.position) > 4 * k.getDistance()) { orig.call(k, e); return; }   // cerca del horizonte se iría muy lejos
        const v = toma.clone().sub(p); k.target.add(v); c.cam.position.add(v); k._panStart.set(e.clientX, e.clientY); k.update(); this.dibujar();
      };
    }
    // botón derecho: hacia abajo acerca, hacia arriba aleja, en torno al punto donde se apretó
    k._handleMouseDownDolly = (e) => { k._updateZoomParameters(e.clientX, e.clientY); k._dollyStart.set(e.clientX, e.clientY); };
    k._handleMouseMoveDolly = (e) => {
      const y = e.clientY - k._dollyStart.y; k._dollyStart.set(e.clientX, e.clientY);
      if (y) { k[y > 0 ? "_dollyIn" : "_dollyOut"](0.99 ** Math.abs(y)); k.update(); }
    };
    k.addEventListener("start", () => { c.anim = 0; });
    cv.addEventListener("mousedown", (e) => { if (e.button === 1) e.preventDefault(); });
    cv.addEventListener("pointerdown", () => cv.focus({ preventScroll: true }));
    cv.addEventListener("dblclick", (e) => { const q = !this.herr && this.bajo(e); if (q) { this.apuntar(e); this.ir({ zoom: 0.4, en: q.point }); } });
    cv.addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const f = { n: () => this.ir({ az: 0 }), u: () => this.ir({ phi: 0.001 }), r: () => { c.anim = 0; if (this.m) this.vista("obl"); }, "+": () => this.ir({ zoom: 0.6 }), "-": () => this.ir({ zoom: 1.67 }) }[e.key.toLowerCase()];
      if (f) { e.preventDefault(); f(); }
    });
    // dos dedos girando entre sí: gira el modelo
    const ded = new Map(), ang = () => { const [a, b] = [...ded.values()]; return Math.atan2(b[1] - a[1], b[0] - a[0]); };
    cv.addEventListener("pointerdown", (e) => { if (e.pointerType === "touch") ded.set(e.pointerId, [e.clientX, e.clientY]); });
    cv.addEventListener("pointermove", (e) => {
      if (!ded.has(e.pointerId)) return;
      const dos = ded.size === 2, a = dos && ang(); ded.set(e.pointerId, [e.clientX, e.clientY]);
      if (dos) { const g = ang() - a; k.rotateLeft(-Math.atan2(Math.sin(g), Math.cos(g))); }
    });
    for (const t of ["pointerup", "pointercancel"]) cv.addEventListener(t, (e) => ded.delete(e.pointerId));
    // brújula: arrastrarla gira e inclina; un clic simple deja el norte arriba
    let p = null;
    bru.addEventListener("pointerdown", (e) => { p = [e.clientX, e.clientY]; c.arrastre = false; bru.setPointerCapture(e.pointerId); });
    bru.addEventListener("pointermove", (e) => {
      if (!p || (!c.arrastre && Math.hypot(e.clientX - p[0], e.clientY - p[1]) < 5)) return;
      c.arrastre = true; c.anim = 0; k._rotateLeft((e.clientX - p[0]) * 0.012); k.rotateUp((e.clientY - p[1]) * 0.008); p = [e.clientX, e.clientY];
    });
    for (const t of ["pointerup", "pointercancel"]) bru.addEventListener(t, () => { p = null; });
  },
  /** lleva la cámara, con una transición corta, a otro azimut (az), inclinación (phi, desde la vertical) o distancia (zoom, en torno a `en`) */
  ir({ az, phi, zoom = 1, en }) {
    const c = this.c; if (!c || !this.m) return;
    if (zoom !== 1 && !en) { const r = this.$("v3cv").getBoundingClientRect(); this.apuntar({ clientX: r.left + r.width * (0.5 + c.cam.view.offsetX / -r.width), clientY: r.top + r.height / 2 }); }   // botones y teclas: lo que está al centro
    const k = c.controls, t0 = k.target.clone(), a0 = k.getAzimuthalAngle(), p0 = k.getPolarAngle(), r0 = k.getDistance(), id = c.anim = {}, ini = performance.now();
    const da = az == null ? 0 : Math.atan2(Math.sin(az - a0), Math.cos(az - a0)), dp = phi == null ? 0 : phi - p0, z = Math.min(k.maxDistance, Math.max(k.minDistance, r0 * zoom)) / r0;
    const paso = () => {
      if (this.c !== c || c.anim !== id) return;
      const u = Math.min(1, (performance.now() - ini) / 300), s = u * (2 - u), q = z ** s, a = a0 + da * s, p = p0 + dp * s, r = r0 * q;
      if (en) k.target.copy(en).lerp(t0, q);
      c.cam.position.set(k.target.x + r * Math.sin(p) * Math.sin(a), k.target.y - r * Math.sin(p) * Math.cos(a), k.target.z + r * Math.cos(p));
      k.update(); this.dibujar();
      if (u < 1) requestAnimationFrame(paso); else c.anim = 0;
    };
    paso();
  },
  brujula() {
    const k = this.c.controls; this.$("v3bru").firstChild.style.transform = `rotate(${k.getAzimuthalAngle()}rad)`;
    const t = k.getPolarAngle() < 0.05 ? "3D" : "2D", b = this.$("v3incl"); if (b.textContent !== t) b.textContent = t;
  },
  medida() {
    const c = this.c, e = this.$("v3d");
    if (!c || !e || !e.clientWidth) return;
    const W = e.clientWidth, H = e.clientHeight, p = this.$("v3panel"), u = W > 760 && !p.classList.contains("shut") ? p.offsetWidth + 10 : 0;
    c.r.setSize(W, H, false); c.libre = (W - u) / H; c.cam.aspect = W / H; c.cam.setViewOffset(W, H, -u / 2, 0, W, H);
    for (const s of c.rot) this.tamRot(s);
    this.dibujar();
  },
  dibujar() {
    const c = this.c;
    if (!c || c.raf) return;
    c.raf = requestAnimationFrame(() => {
      c.raf = 0; if (this.c !== c) return;
      this.brujula(); this.girar(); this.despejar(); c.r.render(c.scene, c.cam);
    });
  },
  /** los postes miran siempre a la cámara, girando sobre su eje vertical; el metraje solo se muestra si se alcanza a leer */
  girar() {
    const c = this.c, pxkm = this.$("v3d").clientHeight / (2 * Math.tan(c.cam.fov * Math.PI / 360));
    for (const p of c.postes) {
      p.rotation.z = Math.atan2(c.cam.position.y - p.position.y, c.cam.position.x - p.position.x) + Math.PI / 2;
      const r = p.children[0];
      if (r) r.visible = r.userData.letra * pxkm / Math.hypot(c.cam.position.x - p.position.x, c.cam.position.y - p.position.y, c.cam.position.z - p.position.z * this.op.ve) >= 7;
    }
  },
  /** metraje a la derecha de un sondaje: profundidad desde la boca (H metros reales, dibujados con alto h; w = media anchura, en km) */
  regla(H, h, w) {
    const T = this.T, k = Math.min(20, 2048 / H), an = 120, m = 24, alto = Math.round(H * k), cv = document.createElement("canvas");
    cv.width = an; cv.height = alto + 2 * m;
    const x = cv.getContext("2d"), paso = H > 60 ? 10 : H > 15 ? 5 : H > 6 ? 2 : 1, marcas = [];
    for (let d = 0; d < H - paso * 0.4; d += paso) marcas.push(d);
    marcas.push(H);
    x.strokeStyle = "#fff"; x.fillStyle = "#fff"; x.lineWidth = 3; x.font = "bold 30px sans-serif"; x.textBaseline = "middle"; x.shadowColor = "#000"; x.shadowBlur = 6;
    x.beginPath(); x.moveTo(3, m); x.lineTo(3, m + alto);
    for (const d of marcas) { const y = m + (d / H) * alto; x.moveTo(3, y); x.lineTo(20, y); }
    x.stroke();
    for (const d of marcas) { const t = `${this.n(d, d % 1 ? 1 : 0)} m`, y = m + (d / H) * alto; x.fillText(t, 26, y); x.fillText(t, 26, y); }
    const u = h / 1000 / alto, z1 = h / 1000 + m * u, z0 = -m * u, g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute([w, 0, z0, w + an * u, 0, z0, w + an * u, 0, z1, w, 0, z1], 3));
    g.setAttribute("uv", new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const r = new T.Mesh(g, new T.MeshBasicMaterial({ map: this.tex(cv), side: T.DoubleSide, transparent: true, depthTest: false }));
    r.renderOrder = 3; r.userData.letra = 30 * u;
    return r;
  },
  /** rótulos encimados: quedan los de mayor prioridad (columnas, correlaciones, planos); los puntos no se ocultan */
  despejar() {
    const c = this.c, e = this.$("v3d"), W = e.clientWidth, H = e.clientHeight, v = new this.T.Vector3(), puestos = [];
    c.cam.updateMatrixWorld(); c.scene.updateMatrixWorld();
    for (const s of c.rot.filter((q) => q.userData.pr).sort((a, b) => a.userData.pr - b.userData.pr)) {
      const [w, h] = s.userData.px; s.getWorldPosition(v).project(c.cam);
      const x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H - 0.65 * h, q = [x - w / 2, y - h * 0.4, x + w / 2, y + h * 0.4];
      s.visible = Math.abs(v.z) <= 1 && !puestos.some((o) => q[0] < o[2] && q[2] > o[0] && q[1] < o[3] && q[3] > o[1]);
      if (s.visible) puestos.push(q);
    }
  },
  vaciar(g) {
    const c = this.c, ido = new Set();
    g.traverse((o) => { ido.add(o); if (o.geometry && !o.isSprite) o.geometry.dispose(); if (o.material) { if (o.material.map && !o.material.map.userData.fija) o.material.map.dispose(); o.material.dispose(); } });
    c.rot = c.rot.filter((s) => !ido.has(s));
    if (g !== c.mundo) g.clear();
  },
  tex(cv, fija) {
    const T = this.T, t = new T.CanvasTexture(cv);
    t.colorSpace = T.SRGBColorSpace; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter;
    t.anisotropy = Math.min(8, this.c.r.capabilities.getMaxAnisotropy()); t.userData = { fija };
    return t;
  },
  K: (p) => [p[0] / 1000, p[1] / 1000, p[2] / 1000],
  /** segmentos [[p,q]…] en metros, con grosor en píxeles */
  linea(segs, color, w, o = {}) {
    if (!segs.length) return null;
    const T = this.T, a = new Float32Array(segs.length * 6), ds = new Float32Array(segs.length * 2);
    let s = 0;
    segs.forEach(([p, q], i) => { a.set(this.K(p), 6 * i); a.set(this.K(q), 6 * i + 3); ds[2 * i] = s; s += Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) / 1000; ds[2 * i + 1] = s; });
    const g = new T.LineSegmentsGeometry().setPositions(a), e = this.m.ext / 1000;
    const l = new T.LineSegments2(g, new T.LineMaterial({ color: new T.Color(color), linewidth: w, dashed: !!o.guion, dashSize: e * (o.punto ? 0.003 : 0.012), gapSize: e * (o.punto ? 0.007 : 0.008), transparent: true, opacity: o.alfa ?? 1, depthTest: !o.encima }));
    if (o.guion) { l.computeLineDistances(); g.attributes.instanceDistanceStart.data.array.set(ds); }
    if (o.encima) l.renderOrder = 4;
    return l;
  },
  rotulo(txt, p, o = {}) {
    const T = this.T, fs = 44, cv = document.createElement("canvas"), f = `700 ${fs}px "Segoe UI", system-ui, sans-serif`;
    let c = cv.getContext("2d"); c.font = f; cv.width = Math.ceil(c.measureText(txt).width) + 20; cv.height = fs + 20;
    c = cv.getContext("2d"); c.font = f; c.textBaseline = "middle"; c.lineJoin = "round"; c.lineWidth = 9; c.strokeStyle = "rgba(20,14,8,.92)"; c.fillStyle = o.color || "#fff";
    c.strokeText(txt, 10, cv.height / 2); c.fillText(txt, 10, cv.height / 2);
    const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.minFilter = T.LinearFilter; t.generateMipmaps = false; t.userData = {};
    const s = new T.Sprite(new T.SpriteMaterial({ map: t, transparent: true, sizeAttenuation: false, depthWrite: false, depthTest: !o.encima }));
    s.position.set(...this.K(p)); s.center.set(0.5, o.arriba ? -0.15 : 0.5); s.renderOrder = 6;
    s.userData.px = [(o.px || 13) * cv.width / fs, (o.px || 13) * cv.height / fs];
    s.userData.pr = !o.arriba ? 0 : !o.encima ? 1 : o.px === 12 ? 3 : 2;
    this.tamRot(s); this.c.rot.push(s);
    return s;
  },
  tamRot(s) { const k = 2 * Math.tan(this.c.cam.fov * Math.PI / 360) / Math.max(1, this.$("v3d").clientHeight); s.scale.set(s.userData.px[0] * k, s.userData.px[1] * k, 1); },

  /* ================= modelo ================= */
  async rehacer(forzar) {
    const seq = ++this.seq, viejo = () => seq !== this.seq || !this.on || !this.c, h = this.host;
    const cs = h.cols().map((c) => ({ ...c, B: h.aWgs(c.meta, "base"), T: h.aWgs(c.meta, "techo"), H: Geo3D.espesorTotal(c.units) }));
    const ub = cs.filter((c) => c.B);
    if (!ub.length) {
      this.cols = cs; this.panel();
      this.msg("Ninguna columna tiene coordenadas de base. Cierra el 3D y carga al menos una en «⌖ Ubicación» (UTM o GPS); las demás se pueden ubicar tocando el relieve.", true);
      return;
    }
    // recuadro alrededor de la columna activa y de las que están a menos de 40 km
    const a = ub.find((c) => c.id === h.activa()) || ub[0], m0 = Geo3D.marco(a.B.lat, a.B.lon);
    const cerca = ub.filter((c) => Math.hypot(...Geo3D.aXY(m0, c.B.lat, c.B.lon)) < 40000);
    this.lejos = ub.length - cerca.length;
    const pts = cerca.flatMap((c) => [c.B, c.T].filter((p) => p && Math.hypot(...Geo3D.aXY(m0, p.lat, p.lon)) < 45000));
    const dentro = this.m && pts.every((p) => { const q = Geo3D.aXY(this.m.f, p.lat, p.lon); return Math.abs(q[0]) < this.m.w * 0.47 && Math.abs(q[1]) < this.m.h * 0.47; });
    if (forzar || !dentro) {
      const la = pts.map((p) => p.lat), lo = pts.map((p) => p.lon), f = Geo3D.marco((Math.min(...la) + Math.max(...la)) / 2, (Math.min(...lo) + Math.max(...lo)) / 2);
      const L = Math.max((Math.max(...lo) - Math.min(...lo)) * f.mx, (Math.max(...la) - Math.min(...la)) * f.my), pad = Math.min(9000, Math.max(700, 0.35 * L, 1.5 * Math.max(...cerca.map((c) => c.H)))) * this.op.margen;
      const w = (Math.max(...lo) - Math.min(...lo)) * f.mx + 2 * pad, hh = (Math.max(...la) - Math.min(...la)) * f.my + 2 * pad;
      const m = await this.grilla({ f, w: Math.max(w, hh * 0.6), h: Math.max(hh, w * 0.6) }, viejo);
      if (viejo()) return;
      const antes = this.m; this.m = m; this.relieve(); this.nuevo = !antes || forzar || this.nuevo;
    }
    await this.colocar(cs, viejo);
    if (viejo()) return;
    this.dibPlanos(); this.dibFallas(); this.dibCols(); this.dibCorr(); this.dibHerr();
    this.c.mundo.scale.z = this.op.ve;
    this.panel(); this.msg("");
    if (this.nuevo) { this.nuevo = false; this.vista("obl"); }
    this.dibujar();
    await this.pintar(viejo);
    if (!viejo()) { this.pie(); this.dibujar(); }
  },

  async grilla(m, viejo) {
    const lado = this.movil() ? 420 : 700;
    m.ext = Math.max(m.w, m.h);
    m.cell = Math.max(m.ext / lado, Dem3D.propio ? Math.max(0.5, Math.min(12, Dem3D.propio.res)) : 12);
    m.nx = Math.max(8, Math.round(m.w / m.cell) + 1); m.ny = Math.max(8, Math.round(m.h / m.cell) + 1);
    const a = Geo3D.aLL(m.f, -m.w / 2, -m.h / 2), b = Geo3D.aLL(m.f, m.w / 2, m.h / 2);
    m.b = { s: a[0], w: a[1], n: b[0], e: b[1] };
    m.zt = Dem3D.Z; while (m.zt > 9 && Dem3D.cuenta(m.b, m.zt) > 150) m.zt--;
    this.msg("Leyendo el relieve…");
    m.faltan = await Dem3D.preparar(m.b, m.zt);
    if (viejo()) return null;
    const z = m.z = new Float32Array(m.nx * m.ny), dif = [];
    let lo = Infinity, hi = -Infinity, np = 0;
    for (let j = 0; j < m.ny; j++) for (let i = 0; i < m.nx; i++) {
      const la = m.b.n + (m.b.s - m.b.n) * j / (m.ny - 1), ln = m.b.w + (m.b.e - m.b.w) * i / (m.nx - 1);
      const p = Dem3D.enPropio(la, ln), v = p ?? Dem3D.global(la, ln, m.zt);
      if (p != null) { np++; if (np % 37 === 0) { const g = Dem3D.global(la, ln, m.zt); if (g != null) dif.push(p - g); } }
      z[j * m.nx + i] = v ?? NaN;
      if (v != null) { if (v < lo) lo = v; if (v > hi) hi = v; }
    }
    if (hi === -Infinity) throw new Error("no hay relieve para esta zona. ¿Sin conexión? Descarga antes la zona con señal");
    m.lo = lo; m.hi = hi; m.propio = np / z.length;
    dif.sort((x, y) => x - y); m.dif = dif.length > 5 ? dif[dif.length >> 1] : null;
    m.hs = Geo3D.sombra(z, m.nx, m.ny, m.cell);
    return m;
  },
  /** cota (m) en coordenadas locales; null fuera o sin dato */
  zEn(x, y) {
    const m = this.m, fx = (x / m.w + 0.5) * (m.nx - 1), fy = (0.5 - y / m.h) * (m.ny - 1);
    if (!(fx >= 0 && fy >= 0 && fx <= m.nx - 1 && fy <= m.ny - 1)) return null;
    const i = Math.min(m.nx - 2, Math.floor(fx)), j = Math.min(m.ny - 2, Math.floor(fy)), u = fx - i, v = fy - j, k = j * m.nx + i;
    const r = (m.z[k] * (1 - u) + m.z[k + 1] * u) * (1 - v) + (m.z[k + m.nx] * (1 - u) + m.z[k + m.nx + 1] * u) * v;
    return isFinite(r) ? r : null;
  },

  relieve() {
    const T = this.T, m = this.m, c = this.c, st = Math.max(1, Math.ceil(Math.max(m.nx, m.ny) / (this.movil() ? 260 : 450)));
    this.vaciar(c.g.relieve);
    const eje = (n) => { const a = []; for (let i = 0; i < n - 1; i += st) a.push(i); a.push(n - 1); return a; }, ax = eje(m.nx), ay = eje(m.ny), A = ax.length, B = ay.length;
    const pos = new Float32Array(A * B * 3), uv = new Float32Array(A * B * 2), idx = [], ok = (i, j) => isFinite(m.z[ay[j] * m.nx + ax[i]]);
    for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) {
      const n = j * A + i, u = ax[i] / (m.nx - 1), v = ay[j] / (m.ny - 1), z = m.z[ay[j] * m.nx + ax[i]];
      pos.set([(u - 0.5) * m.w / 1000, (0.5 - v) * m.h / 1000, (isFinite(z) ? z : m.lo) / 1000], 3 * n); uv.set([u, 1 - v], 2 * n);
      if (i < A - 1 && j < B - 1 && ok(i, j) && ok(i + 1, j) && ok(i, j + 1) && ok(i + 1, j + 1)) idx.push(n, n + A, n + 1, n + 1, n + A, n + A + 1);
    }
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.BufferAttribute(pos, 3)); g.setAttribute("uv", new T.BufferAttribute(uv, 2)); g.setIndex(idx);
    m.malla = new T.Mesh(g, new T.MeshBasicMaterial({ color: 0x8a8f96, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }));
    c.g.relieve.add(m.malla); this.alfa();
    const e = m.ext / 1000; c.cam.near = e * 0.004; c.cam.far = e * 40; c.cam.updateProjectionMatrix(); c.controls.minDistance = Math.min(e * 0.02, 0.02); this.recorte(); c.controls.maxDistance = e * 8;
  },
  opac() { return this.enterrados ? this.op.alfaS ?? 0.35 : this.op.alfa; },
  alfa() { const q = this.m && this.m.malla; if (!q) return; const a = this.opac(); q.renderOrder = this.enterrados ? 1 : 0; q.material.transparent = a < 1; q.material.opacity = a; q.material.depthWrite = a >= 1; q.material.needsUpdate = true; },

  async pintar(viejo) {
    const m = this.m, k = this.op.tex, marca = k + (this.enterrados ? "-s" : "");
    if (m.pintado === marca) return;
    let cv = null;
    if (k === "sat") {
      cv = await this.satelite(viejo); if (viejo()) return;
      if (!cv) { this.host.toast("⚠ Sin imagen satelital: se muestra el relieve por cotas"); this.op.tex = "cota"; this.panel(); return this.pintar(viejo); }
    } else cv = this.cotas();
    const q = m.malla.material; if (q.map) q.map.dispose();
    q.map = this.tex(cv); q.color.set(0xffffff); q.needsUpdate = true; m.pintado = marca; this.msg("");
  },
  cotas() {
    const m = this.m, cv = document.createElement("canvas"); cv.width = m.nx; cv.height = m.ny;
    const c = cv.getContext("2d"), im = c.createImageData(m.nx, m.ny), d = im.data, R = m.hi - m.lo, st = R > 2500 ? 100 : R > 600 ? 50 : R > 150 ? 20 : 5, z0 = Math.floor(m.lo / st) * st, nb = Math.max(1, Math.ceil((m.hi - z0) / st));
    const pal = Array.from({ length: nb }, (_, i) => Geo3D.turbo(nb < 2 ? 0.5 : i / (nb - 1)));
    for (let k = 0; k < m.z.length; k++) {
      if (!isFinite(m.z[k])) continue;
      const f = 0.55 + 0.45 * (Math.max(0, Math.min(1, (m.hs[k] - 0.25) / 0.7)) || 0), q = this.enterrados ? [214, 208, 194] : pal[Math.max(0, Math.min(nb - 1, Math.floor((m.z[k] - z0) / st)))];   // con sondajes, relieve neutro: los colores son de las columnas
      d[4 * k] = q[0] * f; d[4 * k + 1] = q[1] * f; d[4 * k + 2] = q[2] * f; d[4 * k + 3] = 255;
    }
    c.putImageData(im, 0, 0); m.equid = st; return cv;
  },
  async satelite(viejo) {
    const b = this.m.b, tope = this.movil() ? 2048 : 4096, asp = this.m.h / this.m.w, anc = (z) => (b.e - b.w) / 360 * 256 * 2 ** z;
    const armar = async (url, zmax) => {
      let z = zmax; while (z > 9 && (Dem3D.cuenta(b, z) > 200 || anc(z) > tope * 1.4)) z--;
      const W = Math.max(256, Math.round(Math.min(anc(z), tope, tope / asp))), H = Math.round(W * asp), n = 2 ** z, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
      const c = cv.getContext("2d"); c.fillStyle = "#4a5058"; c.fillRect(0, 0, W, H);
      const lat = (t) => Math.atan(Math.sinh(Math.PI * (1 - 2 * t / n))) * 180 / Math.PI, X = (t) => (t / n * 360 - 180 - b.w) / (b.e - b.w) * W, Y = (t) => (b.n - lat(t)) / (b.n - b.s) * H;
      const r = Dem3D.rango(b, z), cola = []; for (let x = r.x0; x <= r.x1; x++) for (let y = r.y0; y <= r.y1; y++) cola.push([x, y]);
      const total = cola.length; let hechas = 0, bien = 0;
      await Promise.all(Array.from({ length: 6 }, async () => {
        while (cola.length && !viejo()) {
          const [x, y] = cola.shift(), bl = await Dem3D.blob(url(z, x, y));
          if (bl) try { const q = await createImageBitmap(bl); c.drawImage(q, X(x), Y(y), X(x + 1) - X(x) + 0.5, Y(y + 1) - Y(y) + 0.5); q.close(); bien++; } catch { /* tesela dañada */ }
          hechas++; if (!viejo()) this.msg(`Imagen satelital: ${hechas}/${total}`);
        }
      }));
      return bien > total * 0.3 ? cv : null;
    };
    let cv = null;
    if (navigator.onLine) { cv = await armar(Dem3D.URLS.esri, 18); this.credSat = "Imagen © Esri, Maxar, Earthstar Geographics"; }
    if (!cv && !viejo()) { cv = await armar(Dem3D.URLS.s2, 14); this.credSat = "Sentinel-2 cloudless © EOX (CC BY-NC-SA 4.0)"; }
    return cv;
  },

  /* ================= columnas ================= */
  /** calcula posición, ladera y textura de cada columna */
  async colocar(cs, viejo) {
    const m = this.m;
    for (const c of cs) {
      c.avisos = [];
      const b = c.B && Geo3D.aXY(m.f, c.B.lat, c.B.lon), zb = b && this.zEn(b[0], b[1]);
      c.ok = zb != null; if (!c.ok) continue;
      c.b = [b[0], b[1], zb]; c.cont = Geo3D.contactos(c.units); c.dz = 0; c.sondaje = c.meta.modo === "sondaje"; c.zt = zb;
      const cota = parseFloat(c.sondaje ? c.meta.cotaBoca : c.meta.elevation);
      if (isFinite(cota) && Math.abs(cota - zb) > 30) c.avisos.push(`La cota de la ficha (${this.n(cota)} m) difiere en ${this.n(Math.abs(cota - zb))} m de la del relieve (${this.n(zb)} m).`);
      const t = c.T && Geo3D.aXY(m.f, c.T.lat, c.T.lon);
      c.lad = c.sondaje ? null : Geo3D.ladera(c.units, { base: b, techo: t, zEn: (x, y) => this.zEn(x, y), rumboDe: this.host.rumbo, paso: Math.max(3, m.cell) });
      if (c.lad) c.avisos.push(...c.lad.avisos);
      const k = c.id, g = this.texs.get(k);
      if (c.H > 0 && (!g || g.u !== c.units || g.s !== c.sondaje)) {
        const cv = await this.host.textura(c.units, c.sondaje); if (viejo()) return;
        if (g) g.t.dispose();
        const tx = this.tex(cv, true); this.texs.set(k, { u: c.units, s: c.sondaje, t: tx, asp: cv.width / cv.height });
      }
    }
    // ampliación automática: la primera que hace visible la columna más corta
    const H = Math.min(...cs.filter((c) => c.ok && c.H > 0).map((c) => c.H));
    this.amp = this.op.amp || (isFinite(H) ? [1, 2, 5, 10, 20].find((k) => H * k >= m.ext * 0.09) || 20 : 1);
    // sondajes: bajo el relieve, con la boca en la superficie; el terreno se hace translúcido para verlos
    const so = cs.filter((c) => c.ok && c.sondaje && c.H > 0);
    if (so.length) {
      for (const c of so) { const k = parseFloat(c.meta.cotaBoca); c.boca = isFinite(k) ? k : c.zt; }
      for (const c of so) { c.b[2] = c.boca - c.H; c.dz = c.zt - c.b[2] - c.H * this.amp; }
    }
    this.enterrados = so.length > 0; this.alfa();
    this.cols = cs;
  },
  enLadera(c) { return this.op.modo === "ladera" && !!c.lad; },
  /** punto de la columna a la altura h, en metros locales (como está dibujada) */
  punto(c, h) {
    if (!this.enLadera(c)) return [c.b[0], c.b[1], c.b[2] + c.dz + h * this.kamp(c)];
    return this.enTraza(c, h);
  },
  kamp(c) { return this.op.modo === "ladera" && !c.sondaje ? 1 : this.amp; },
  enTraza(c, h) {
    const l = c.lad.linea; let i = 1; while (i < l.length - 1 && l[i].h < h) i++;
    const a = l[i - 1], b = l[i], t = b.h > a.h ? Math.max(0, Math.min(1, (h - a.h) / (b.h - a.h))) : 0;
    return [a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t];
  },

  dibCols() {
    const T = this.T, c3 = this.c, G = c3.g.cols, m = this.m, act = this.host.activa();
    this.vaciar(G); c3.postes = [];
    for (const c of this.cols) {
      if (!c.ok) continue;
      const tx = this.texs.get(c.id), nom = c.id === act ? "#ffd166" : "#fff";
      if (!(c.H > 0) || !tx) { G.add(this.rotulo("⚑ " + c.nombre, c.b, { color: nom, arriba: true })); continue; }
      const mat = () => new T.MeshBasicMaterial({ map: tx.t, side: T.DoubleSide, transparent: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const g = new T.BufferGeometry(); let me;
      if (this.enLadera(c)) {
        // cinta sobre el terreno, perpendicular al recorrido
        const l = c.lad.linea, A = l[0], Z = l[l.length - 1], w = Math.max(m.ext * 0.011, 1.5), dir = Math.atan2(Z.y - A.y, Z.x - A.x), nx = -Math.sin(dir) * w, ny = Math.cos(dir) * w, up = m.ext * 0.0012;
        const pos = [], uv = [], idx = [];
        l.forEach((p, i) => {
          // de lado a lado en 5 puntos, para seguir la forma de la ladera
          for (let k = 0; k <= 4; k++) { const s = k / 2 - 1, x = p.x + nx * s, y = p.y + ny * s; pos.push(x / 1000, y / 1000, ((this.zEn(x, y) ?? p.z) + up) / 1000); uv.push(1 - k / 4, p.h / c.H); }
          if (i) for (let k = 0; k < 4; k++) { const q = 5 * i + k; idx.push(q - 5, q, q - 4, q - 4, q, q + 1); }
        });
        g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
        me = new T.Mesh(g, mat()); G.add(me);
        G.add(this.linea(l.slice(1).map((p, i) => [[l[i].x, l[i].y, l[i].z + up], [p.x, p.y, p.z + up]]), "#fff4d8", 1.2, { alfa: 0.6 }));
        G.add(this.rotulo(c.nombre, [Z.x, Z.y, Z.z + m.ext * 0.012 / this.op.ve], { color: nom, arriba: true }));
        // manteo de cada unidad medida
        const seg = [], r = m.ext * 0.011, mt = Geo3D.manteos(c.units, this.host.rumbo);
        c.units.forEach((u, i) => {
          if (!mt || this.host.rumbo(u.rumbo) == null || !isFinite(parseFloat(u.manteo))) return;
          const a = c.lad.contactos[i], q = Geo3D.tableta([a.x, a.y, a.z + r * (0.7 * Math.sin(mt[i].dip * Geo3D.R) + 0.3)], mt[i].dip, mt[i].dir, r);
          q.esquinas.forEach((e, k) => seg.push([e, q.esquinas[(k + 1) % 4]])); seg.push(q.tic);
        });
        if (seg.length <= 5 * 80) { const x = this.linea(seg, "#eafff7", 1.3); if (x) G.add(x); }
      } else {
        const h = c.H * this.kamp(c), w = (c.sondaje ? m.ext * 0.0042 : Math.max(h * tx.asp, m.ext * 0.012)) / 2000;   // sondaje: mismo ancho máximo para todos; la textura deja ver el perfil según el grano
        g.setAttribute("position", new T.Float32BufferAttribute([-w, 0, 0, w, 0, 0, w, 0, h / 1000, -w, 0, h / 1000], 3));
        g.setAttribute("uv", new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
        me = new T.Mesh(g, mat()); if (c.sondaje) me.material.alphaTest = 0.05; me.position.set(...this.K([c.b[0], c.b[1], c.b[2] + c.dz])); G.add(me); c3.postes.push(me);
        if (c.sondaje) me.add(this.regla(c.H, h, w));
        G.add(this.rotulo(c.nombre, [c.b[0], c.b[1], c.b[2] + c.dz + h], { color: nom, arriba: true }));
      }
      me.userData.col = c;
    }
  },

  /* ================= planos ================= */
  /** plano vigente en metros locales; el de una unidad sigue a la unidad si cambia */
  plano(p) {
    const q = Geo3D.aXY(this.m.f, p.lat, p.lon), r = { p: [q[0], q[1], p.z], dip: p.dip, dir: p.dir };
    if (p.origen !== "unidad") return r;
    const c = (this.cols || []).find((k) => k.id === p.colId), i = c && c.ok ? c.units.findIndex((u) => u.uid === p.uid) : -1;
    return i < 0 ? r : this.planoUnidad(c, i) || r;
  },
  /** plano de la base de la unidad i: pasa por su contacto en la ladera o, sin ladera, a su altura estratigráfica sobre la base */
  planoUnidad(c, i) {
    const u = c.units[i], rb = this.host.rumbo(u.rumbo), d = parseFloat(u.manteo);
    if (rb == null || !isFinite(d) || !c.ok) return null;
    const dir = (rb + (u.dirBuz === "izquierda" ? 270 : 90)) % 360, k = c.lad && c.lad.metodo !== "proporcional" ? c.lad.contactos[i] : null;
    const n = Geo3D.normal(d, dir), h = c.cont[i].h;
    return { p: k ? [k.x, k.y, k.z] : [0, 1, 2].map((j) => c.b[j] + n[j] * h), dip: d, dir };
  },
  dibPlanos() {
    const G = this.c.g.planos, m = this.m, R = m.ext * 0.17, alza = m.ext * 0.0014;
    this.vaciar(G);
    const ed = this.herr && this.herr.t === "orientar" ? this.herr.pl : null, pl = this.host.ext().planos;
    const cf = this.cortan();
    for (const p of ed ? [...pl.filter((k) => k.id !== ed.id), ed] : pl) {
      if (p.visible === false && p !== ed) continue;
      const q = this.plano(p), fs = p.clase === "falla" ? [] : cf, sel = p === ed || this.plSel === p.id;
      const me = this.triangulos(this.planoCortado(q, R, fs), p.color, sel ? 0.4 : 0.25);
      me.userData.plano = p; G.add(me);
      // traza sobre el relieve: continua cerca del punto medido y segmentada donde ya es extrapolación
      const c = [], f = [];
      for (const s of Geo3D.traza(q, m)) { if (fs.length && !this.mismoBloque(s[0], q, fs)) continue; const v = s.map((a) => [a[0], a[1], a[2] + alza]); (Math.hypot(s[0][0] - q.p[0], s[0][1] - q.p[1]) < R ? c : f).push(v); }
      for (const x of [this.linea(c, p.color, sel ? 4 : 2.8), this.linea(this.salteado(f), p.color, sel ? 2.8 : 1.9, { alfa: 0.9 })]) if (x) G.add(x);
      if (p.origen === "manual" || p === ed) G.add(this.rotulo("◆", q.p, { px: sel ? 19 : 14, color: p.color, encima: true }));
      if (this.op.rotulos || p === ed) G.add(this.rotulo(`${p.nombre} · ${this.n(q.dip)}°→${String(Math.round(q.dir) % 360).padStart(3, "0")}°`, q.p, { px: 12, color: p.color, arriba: true, encima: true }));
    }
  },
  /** los segmentos de la traza vienen desordenados: el guion se hace por posición y no por longitud acumulada */
  salteado(s) { const k = this.m.ext * 0.012; return s.filter(([a]) => (Math.floor(a[0] / k) + Math.floor(a[1] / k)) % 2 === 0); },
  /** a qué altura de cada columna pasa un plano, y el contacto más cercano */
  guia(p) {
    const q = this.plano(p);
    return this.cols.filter((c) => c.ok && c.H > 0).map((c) => {
      const h = Geo3D.alturaDelPlano(q, c.b), k = c.cont.reduce((a, b) => Math.abs(b.h - h) < Math.abs(a.h - h) ? b : a);
      const f = this.entre(q.p, c.b);
      if (f.length) return { c, h, txt: `al otro lado de ${f.map((k) => `«${this.esc(k.f.nombre)}»`).join(", ")}: no es comparable sin conocer el desplazamiento` };
      return { c, h, txt: h < 0 ? `pasa ${this.n(-h, 1)} m bajo la base` : h > c.H ? `pasa ${this.n(h - c.H, 1)} m sobre el techo` : `a ${this.n(h, 1)} m · el contacto más cercano está a ${this.n(k.h, 1)} m de la base` };
    });
  },
  agregarPlano(o) {
    const pl = this.host.ext().planos, p = { id: "p" + this.id(), color: this.COLORES[(pl.length + 3) % this.COLORES.length], visible: true, ...o, nombre: o.nombre || `Plano ${pl.length + 1}` };
    this.plSel = p.id; this.fuerza = ["pl"]; this.host.setExt((e) => ({ planos: [...e.planos, p] }));
  },

  /* --- plano desde un punto del relieve: se toca el punto y se orienta en vivo --- */
  /** parte con el rumbo y manteo medidos en la columna más cercana; si no hay, horizontal */
  orientar(lat, lon, z, clase) {
    if (clase === "falla") {
      // sin dato previo que copiar: parte con 60° para que se vea, y se avisa
      this.usar({ t: "orientar", nuevo: true, pl: { id: "f" + this.id(), clase, nombre: `Falla ${this.host.ext().fallas.length + 1}`, color: "#ff3b30", visible: true, origen: "punto", lat, lon, z, dip: 60, dir: 90 } }); return;
    }
    const [x, y] = Geo3D.aXY(this.m.f, lat, lon), pl = this.host.ext().planos; let q = null, de = "";
    for (const c of this.cols.filter((k) => k.ok).sort((a, b) => Math.hypot(a.b[0] - x, a.b[1] - y) - Math.hypot(b.b[0] - x, b.b[1] - y))) {
      const i = c.units.findIndex((u, j) => this.planoUnidad(c, j));
      if (i >= 0) { q = this.planoUnidad(c, i); de = c.nombre; break; }
    }
    this.usar({ t: "orientar", nuevo: true, de, pl: { id: "p" + this.id(), nombre: `Plano ${pl.length + 1}`, color: this.COLORES[(pl.length + 3) % this.COLORES.length], visible: true, origen: "manual", lat, lon, z, dip: q ? q.dip : 0, dir: q ? q.dir : 90 } });
  },
  /** cambia el plano que se está orientando y refresca lo justo, sin guardar todavía */
  girarPlano(c) {
    const h = this.herr; if (!h || h.t !== "orientar") return;
    h.pl = { ...h.pl, ...c }; this.datosOri();
    if (!this.rafPl) this.rafPl = requestAnimationFrame(() => { this.rafPl = 0; if (this.on && this.m) { this.dibPlanos(); this.dibujar(); } });
  },
  datosOri() {
    const p = this.herr.pl, r = (p.dir + 270) % 360, u = this.host.aUtm(p.lat, p.lon, null, p.lat < 0, "WGS84"), pon = (i, v) => { const e = this.$(i); if (e && e !== document.activeElement) e.value = v; };
    pon("orR", Math.round(r) % 360); pon("orD", Math.round(p.dip)); pon("orRt", Math.round(r * 10) / 10); pon("orDt", Math.round(p.dip * 10) / 10);
    this.$("orP").textContent = `◆ ${this.n(u.E)} E ${this.n(u.N)} N (UTM ${u.zone}, WGS84) · cota ${this.n(p.z)} m`;
    if (p.clase === "falla") { const S = this.sup(p); this.$("orG").innerHTML = `<b>Mantea ${this.n(p.dip)}° hacia ${this.az(p.dir)}</b><br>${this.bloques(S, p.dip > 89)}`; return; }
    this.$("orG").innerHTML = `<b>${p.dip ? `Mantea ${this.n(p.dip)}° hacia ${String(Math.round(p.dir) % 360).padStart(3, "0")}°` : "Plano horizontal"}</b>` + this.guia(p).map((g) => `<br>${this.esc(g.c.nombre)}: ${g.txt}`).join("");
  },
  guardarOri() {
    const { pl, nuevo } = this.herr; this.herr = null; this.barra();
    if (pl.clase === "falla") {
      const { clase, ...f } = pl; f.dip = Math.max(1, f.dip); this.dibPlanos();
      if (nuevo) this.nuevaFalla(f);
      else this.host.setExt((e) => ({ fallas: e.fallas.map((q) => (q.id === f.id ? { ...q, lat: f.lat, lon: f.lon, z: f.z, dip: f.dip, dir: f.dir } : q)) }));
    } else if (nuevo) this.agregarPlano(pl);
    else this.host.setExt((e) => ({ planos: e.planos.map((q) => (q.id === pl.id ? { ...q, lat: pl.lat, lon: pl.lon, z: pl.z, dip: pl.dip, dir: pl.dir } : q)) }));
  },

  /* ================= fallas ================= */
  FTIPOS: { indef: "Sin definir", normal: "Normal", inversa: "Inversa", dextral: "De rumbo dextral", sinestral: "De rumbo sinestral",
    "normal-dextral": "Normal dextral", "normal-sinestral": "Normal sinestral", "inversa-dextral": "Inversa dextral", "inversa-sinestral": "Inversa sinestral" },
  FCERT: { observada: "Observada", inferida: "Inferida", cubierta: "Cubierta" },
  tieneManteo: (f) => f.dip != null && f.dip !== "" && isFinite(f.dip),
  az: (v) => String(Math.round((v % 360 + 360) % 360) % 360).padStart(3, "0") + "°",
  /** superficie de la falla; la traza se densifica sobre el relieve para que el lado de cada punto salga bien */
  sup(f) {
    const S = Geo3D.superficie(f, this.m.f);
    if (S && !S.plano) S.q = this.trazaFalla({ S })[0].map((p) => [p[0] * S.u[0] + p[1] * S.u[1], p[0] * S.v[0] + p[1] * S.v[1], p[2]]);
    return S;
  },
  /** fallas visibles con su superficie: [{f, S}] */
  fallas() { return this.host.ext().fallas.filter((f) => f.visible !== false).map((f) => ({ f, S: this.sup(f) })).filter((q) => q.S); },
  /** las que cortan planos y correlaciones */
  cortan() { return this.op.cortar === false ? [] : this.fallas(); },
  /** fallas que separan a de b */
  entre(a, b, fs = this.cortan()) { return fs.filter((q) => Geo3D.separados(q.S, a, b)); },
  /** traza sobre el relieve: [[p…]…]. Entre los puntos tocados se sigue el terreno en línea recta */
  trazaFalla({ f, S }) {
    if (S.plano) return this.unir(Geo3D.traza(S, this.m));
    const l = [], paso = Math.max(this.m.cell, this.m.ext / 400);
    S.pts.slice(1).forEach((b, i) => {
      const a = S.pts[i], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / paso));
      for (let k = i ? 1 : 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, y = a[1] + (b[1] - a[1]) * k / n; l.push([x, y, this.zEn(x, y) ?? a[2] + (b[2] - a[2]) * k / n]); }
    });
    return [l];
  },
  triangulos(t, color, alfa) {
    const T = this.T, g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(t.flatMap((p) => this.K(p)), 3));
    return new T.Mesh(g, new T.MeshBasicMaterial({ color: new T.Color(color), side: T.DoubleSide, transparent: alfa < 1, opacity: alfa, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
  },
  dibFallas() {
    const G = this.c.g.fallas, m = this.m, R = m.ext * 0.2, alza = m.ext * 0.0018, ed = this.herr && this.herr.t === "orientar" ? this.herr.pl.id : null;
    this.vaciar(G); this.trz = [];
    for (const q of this.fallas()) {
      const { f, S } = q; if (f.id === ed) continue;
      const sel = this.faSel === f.id, w = sel ? 4.5 : 3.2, ls = this.trazaFalla(q), v = [Math.sin(S.dir * Geo3D.R), Math.cos(S.dir * Geo3D.R)];
      const lejos = (p) => S.plano && Math.hypot(p[0] - S.p[0], p[1] - S.p[1]) > R, sube = (p) => [p[0], p[1], p[2] + alza];
      const c = [], x = [];
      for (const l of ls) for (let i = 1; i < l.length; i++) (lejos(l[i]) ? x : c).push([sube(l[i - 1]), sube(l[i])]);
      const g = f.certeza === "inferida" ? { guion: true } : f.certeza === "cubierta" ? { guion: true, punto: true } : {};
      for (const o of [this.linea(c, "#120c06", w + 2.6, g), this.linea(c, f.color, w, g), this.linea(this.salteado(x), f.color, w * 0.6, { alfa: 0.9 })]) if (o) { G.add(o); }
      this.trz.push({ f, l: ls.map((l) => l.filter((p) => !lejos(p))) });
      // superficie: un poco sobre el terreno y hacia abajo según el manteo; sin manteo no se dibuja
      if (this.tieneManteo(f)) {
        const e = Geo3D.ejes(S.dip, S.dir).manteo, t = []; let borde = [];
        if (S.plano) { const k = Geo3D.tableta(S.p, S.dip, S.dir, R).esquinas; t.push(k[0], k[1], k[2], k[0], k[2], k[3]); borde = k.map((p, i) => [p, k[(i + 1) % 4]]); }
        else {
          const D = m.ext * 0.2, a = (p, s) => p.map((z, i) => z + e[i] * s), l = ls[0], st = Math.max(1, Math.floor(l.length / 160)), k = l.filter((_, i) => i % st === 0 || i === l.length - 1);
          for (let i = 1; i < k.length; i++) { const A = a(k[i - 1], -D * 0.25), B = a(k[i], -D * 0.25), C = a(k[i], D), E = a(k[i - 1], D); t.push(A, B, C, A, C, E); borde.push([A, B], [E, C]); }
          borde.push([a(k[0], -D * 0.25), a(k[0], D)], [a(k[k.length - 1], -D * 0.25), a(k[k.length - 1], D)]);
        }
        const me = this.triangulos(t, f.color, sel ? 0.42 : 0.28); me.userData.falla = f; G.add(me);
        const b = this.linea(borde, f.color, 1.2, { alfa: 0.8 }); if (b) G.add(b);
      }
      this.simbolos(G, q, this.trz[this.trz.length - 1].l, v, alza);
      const l = ls.map((k) => k.filter((p) => !lejos(p))).sort((a, b) => b.length - a.length)[0] || [];
      if (l.length && this.op.rotulos) G.add(this.rotulo(f.nombre + (this.tieneManteo(f) ? ` · ${this.n(S.dip)}°→${this.az(S.dir)}` : ""), S.plano ? S.p : l[Math.floor(l.length * 0.15)], { px: 12, color: f.color, arriba: true, encima: true }));
      if (f.origen === "punto") G.add(this.rotulo("◆", S.p, { px: sel ? 19 : 14, color: f.color, encima: true }));
    }
  },
  /** tics al bloque hundido (normal), triángulos en el colgante (inversa) y flechas (de rumbo) */
  simbolos(G, { f, S }, ls, v, alza) {
    const m = this.m, sz = m.ext * 0.009, cada = m.ext * 0.045, t = f.tipo || "indef", tri = [], seg = [], en = (x, y) => [x, y, (this.zEn(x, y) ?? m.lo) + alza * 1.3];
    for (const l of ls) {
      let s = 0, sig = cada / 2; const L = l.slice(1).reduce((a, p, i) => a + Math.hypot(p[0] - l[i][0], p[1] - l[i][1]), 0); let flecha = false;
      for (let i = 1; i < l.length; i++) {
        const a = l[i - 1], b = l[i], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < 1e-6) continue;
        const u = [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; let n = [-u[1], u[0]]; if (n[0] * v[0] + n[1] * v[1] < 0) n = [-n[0], -n[1]];
        while (sig <= s + d) {
          const k = sig - s, x = a[0] + u[0] * k, y = a[1] + u[1] * k; sig += cada;
          // el colgante aflora ladera abajo o arriba según la pendiente: se decide con el terreno a cada lado
          const qx = x + n[0] * sz, qy = y + n[1] * sz, qz = this.zEn(qx, qy);
          if (qz != null && Geo3D.ladoFalla(S, [qx, qy, qz]).s < 0) n = [-n[0], -n[1]];
          if (t.startsWith("normal")) seg.push([en(x, y), en(x + n[0] * sz * 1.3, y + n[1] * sz * 1.3)]);
          if (t.startsWith("inversa")) tri.push(en(x - u[0] * sz * 0.8, y - u[1] * sz * 0.8), en(x + u[0] * sz * 0.8, y + u[1] * sz * 0.8), en(x + n[0] * sz * 1.5, y + n[1] * sz * 1.5));
        }
        if (/dextral|sinestral/.test(t) && !flecha && s + d >= L * 0.42) {
          flecha = true;
          // z = izquierda del avance; dextral: el bloque izquierdo se mueve hacia adelante
          const z = [-u[1], u[0]], sg = /dextral/.test(t) ? 1 : -1;
          for (const lado of [1, -1]) {
            const o = [b[0] + z[0] * lado * sz * 2.6, b[1] + z[1] * lado * sz * 2.6], w = [u[0] * sg * lado, u[1] * sg * lado], p = (k, j) => en(o[0] + w[0] * sz * k + z[0] * lado * sz * j, o[1] + w[1] * sz * k + z[1] * lado * sz * j);
            seg.push([p(-2.4, 0), p(2.4, 0)], [p(2.4, 0), p(1.2, 0.9)]);
          }
        }
        s += d;
      }
    }
    if (tri.length) G.add(this.triangulos(tri, f.color, 1));
    const o = this.linea(seg, f.color, 3); if (o) G.add(o);
  },
  /** superficie de un plano recortada en las fallas: [vértices de triángulos] */
  planoCortado(q, R, fs) {
    const e = Geo3D.tableta(q.p, q.dip, q.dir, R).esquinas;
    if (!fs.length) return [e[0], e[1], e[2], e[0], e[2], e[3]];
    const N = 18, out = [], P = (i, j) => [0, 1, 2].map((k) => e[0][k] + (e[1][k] - e[0][k]) * i / N + (e[3][k] - e[0][k]) * j / N);
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      let p = [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)];
      for (const { S } of fs) if (p.length) p = Geo3D.recortar(p, S, q.p);
      for (let k = 2; k < p.length; k++) out.push(p[0], p[k - 1], p[k]);
    }
    return out;
  },
  /** ¿el punto sigue en el bloque del plano? */
  mismoBloque(p, q, fs) { return fs.every(({ S }) => { const a = Geo3D.ladoFalla(S, p); return !a.dentro || a.s * Geo3D.ladoFalla(S, q.p).s >= 0; }); },
  /** posición real de un contacto (no la dibujada) y el manteo de su unidad; null sin manteos */
  real(c, h) {
    const mt = Geo3D.manteos(c.units, this.host.rumbo); if (!mt) return null;
    let i = 0; while (i < c.units.length - 1 && c.cont[i + 1].h <= h + 1e-9) i++;
    if (c.lad && c.lad.metodo !== "proporcional") return { p: this.enTraza(c, h), m: mt[i] };
    const p = c.b.slice(); let s = 0;
    c.units.forEach((u, j) => { const e = Math.max(0, Math.min(u.thickness, h - s)), n = Geo3D.normal(mt[j].dip, mt[j].dir); for (let k = 0; k < 3; k++) p[k] += n[k] * e; s += u.thickness; });
    return { p, m: mt[i] };
  },
  /** separación que indican las correlaciones entre columnas vecinas a ambos lados de la falla */
  separaciones(f, S) {
    const or = this.orden(), out = [];
    for (const k of this.host.ext().correlaciones) {
      const v = or.map((c) => { const h = k.refs[c.id] ? Geo3D.altura(c.units, k.refs[c.id]) : null; return h == null ? null : { c, r: this.real(c, h) }; }).filter(Boolean);
      for (let i = 1; i < v.length; i++) {
        const a = v[i - 1], b = v[i];
        const pa = a.r ? a.r.p : a.c.b, pb = b.r ? b.r.p : b.c.b; if (!Geo3D.separados(S, pa, pb)) continue;
        const otras = this.host.ext().fallas.filter((q) => q.id !== f.id).map((q) => ({ f: q, S: this.sup(q) })).filter((q) => q.S && Geo3D.separados(q.S, pa, pb));
        const propio = [pa, pb].every((p) => Dem3D.enPropio(...Geo3D.aLL(this.m.f, p[0], p[1])) != null);
        out.push({ k, a: a.c, b: b.c, otras, propio, r: a.r && b.r ? Geo3D.separacion(S, a.r.p, a.r.m, b.r.p, b.r.m) : null });
      }
    }
    return out;
  },
  /** texto de una separación, con lo que se puede y no se puede afirmar */
  txtSep(f, q) {
    const e = this.esc, r = q.r, t = f.tipo || "indef"; let s = `<b>${e(q.k.nombre)}</b>, ${e(q.a.nombre)} – ${e(q.b.nombre)}: `;
    if (!r) return s + "sin rumbo y manteo de las capas no se puede calcular la separación.";
    // relieve (en dos puntos), diferencia entre manteos y 5° de error supuesto al prolongar las capas
    const err = Math.hypot(q.propio ? 2 : 15, r.dif / 2, r.brazo * 5 * Geo3D.R);
    s += `separación estratigráfica ≈ ${this.n(r.estrat)} m (± ${this.n(err)} m)`;
    if (q.otras.length) return s + `, acumulada con ${e(q.otras.map((o) => o.f.nombre).join(", "))}.`;
    if (r.estrat <= err) return s + ". No se distingue de cero; no descarta movimiento paralelo a las capas.";
    if (t === "dextral" || t === "sinestral") return s + ". En una falla de rumbo puede deberse solo al movimiento horizontal de capas inclinadas: no indica sentido normal ni inverso.";
    if (r.buz == null) return s + ". No se convierte a desplazamiento: falla sin manteo, casi vertical o casi paralela a las capas.";
    const nor = r.buz > 0; s += `. Si no hubo movimiento en el rumbo, equivale a ≈ ${this.n(Math.abs(r.buz))} m (± ${this.n(err / Math.abs(r.k))} m) según el manteo de la falla, en sentido ${nor ? "normal" : "inverso"}.`;
    const mal = (t.startsWith("normal") && !nor) || (t.startsWith("inversa") && nor);
    if (mal && t.includes("-")) s += " Es de sentido contrario al tipo elegido: puede deberse a la componente de rumbo.";
    else if (mal) s += ` <span class="av">⚠ No calza con el tipo «${this.FTIPOS[t].toLowerCase()}»: revisa la correlación, el manteo o el tipo.</span>`;
    return s;
  },
  bloques(S, vertical) {
    const A = { 1: [], [-1]: [] }, fuera = [];
    for (const c of this.cols.filter((q) => q.ok)) { const r = Geo3D.ladoFalla(S, c.b); r.dentro ? A[r.s > 0 ? 1 : -1].push(c.nombre) : fuera.push(c.nombre); }
    const l = (a) => this.esc(a.join(", ")) || "ninguna";
    return (vertical ? `Lado ${this.az(S.dir)}: ${l(A[1])}<br>Lado ${this.az(S.dir + 180)}: ${l(A[-1])}` : `Bloque colgante: ${l(A[1])}<br>Bloque yacente: ${l(A[-1])}`) + (fuera.length ? `<br>Más allá de los extremos de la traza: ${l(fuera)}` : "");
  },
  infoFalla(f) {
    const S = this.sup(f); if (!S) return "";
    const cor = this.cols.filter((c) => c.ok && c.T).filter((c) => { const t = Geo3D.aXY(this.m.f, c.T.lat, c.T.lon), z = this.zEn(t[0], t[1]); return z != null && Geo3D.cortesFalla(S, c.b, [t[0], t[1], z]).length; });
    const se = this.separaciones(f, S);
    return this.bloques(S, S.supuesta || S.dip > 89) + cor.map((c) => `<br><span class="av">⚠ La falla corta la columna «${this.esc(c.nombre)}» entre base y techo: puede tener capas repetidas u omitidas, y eso cambia la altura de sus contactos.</span>`).join("")
      + (se.length ? se.map((q) => `<br>${this.txtSep(f, q)}`).join("") : "<br>Ninguna correlación la cruza todavía.");
  },
  panelFallas(fa) {
    const e = this.esc, m = this.m, s = fa.find((f) => f.id === this.faSel), S = s && m && this.sup(s);
    return `<button class="ancho pri" data-a="fadib">✎ Dibujar la traza sobre el relieve</button><button class="ancho" data-a="fapunto">◆ Poner un punto y orientar la falla</button>
      ${fa.map((f) => `<div class="it ${f.id === this.faSel ? "sel" : ""}"><div class="r"><input type="checkbox" data-a="faver" data-id="${f.id}" ${f.visible === false ? "" : "checked"} aria-label="Mostrar"><input type="color" data-a="facolor" data-id="${f.id}" value="${e(f.color)}" aria-label="Color"><input data-a="fanom" data-id="${f.id}" value="${e(f.nombre)}" aria-label="Nombre">${f.origen === "punto" ? `<button data-a="faori" data-id="${f.id}" title="Mover el punto o cambiar rumbo y manteo">✎</button>` : ""}<button data-a="fasel" data-id="${f.id}" title="Tipo, manteo y separación">ⓘ</button><button data-a="faborrar" data-id="${f.id}" title="Borrar">🗑</button></div></div>`).join("")}
      ${S ? `<div class="guia"><b>«${e(s.nombre)}»</b>
        <div class="r"><select data-a="fatipo" data-id="${s.id}" aria-label="Tipo de falla">${Object.entries(this.FTIPOS).map(([k, t]) => `<option value="${k}" ${k === (s.tipo || "indef") ? "selected" : ""}>${t}</option>`).join("")}</select><select data-a="facert" data-id="${s.id}" aria-label="Certeza">${Object.entries(this.FCERT).map(([k, t]) => `<option value="${k}" ${k === s.certeza ? "selected" : ""}>${t}</option>`).join("")}</select></div>
        <div class="r"><span>Manteo</span><input data-a="fadip" data-id="${s.id}" inputmode="decimal" value="${this.tieneManteo(s) ? this.n(s.dip) : ""}" placeholder="sin dato" aria-label="Manteo de la falla en grados"><button data-a="fainv" data-id="${s.id}" title="Cambiar al lado opuesto">⇄ hacia ${this.az(S.dir)}</button></div>
        ${s.origen === "traza" && s.pts.length > 2 ? `<button class="ancho" data-a="fafit" data-id="${s.id}">Calcular el manteo con la traza y el relieve</button>` : ""}
        <small>Rumbo ${this.az(S.dir + 270)}${this.tieneManteo(s) ? ` · mantea ${this.n(s.dip)}° hacia ${this.az(S.dir)}${s.inc != null ? ` · calculado con ${s.pts.length} puntos, orientación ± ${this.n(Math.max(1, s.inc))}°` : ""}` : `. Sin manteo se dibuja solo la traza, y corta como si fuera vertical. Los símbolos apuntan hacia ${this.az(S.dir)}: cámbialo con ⇄ si corresponde`}.</small>${(s.avisos || []).map((a) => `<small class="av">⚠ ${e(a)}</small>`).join("")}
        <small>${this.infoFalla(s)}</small></div>` : fa.length ? "" : "<small>Dibuja la traza con dos o más toques, o pon un punto y dale rumbo y manteo.</small>"}
      <label><input type="checkbox" data-a="cortar" ${this.op.cortar === false ? "" : "checked"}> Cortar planos y correlaciones en las fallas</label><small>El manteo de la falla se supone constante en profundidad. La separación supone que la correlación une el mismo nivel (un límite litológico puede ser diacrónico), capas planas hasta la falla y no invertidas, y 5° de error en su manteo. No es el salto real: para eso se necesitan estrías u otro indicador del movimiento.</small>`;
  },
  nuevaFalla(o) {
    const fa = this.host.ext().fallas, f = { id: "f" + this.id(), color: "#ff3b30", visible: true, tipo: "indef", certeza: "inferida", dip: null, dir: null, lado: "derecha", ...o, nombre: o.nombre || `Falla ${fa.length + 1}` };
    this.faSel = f.id; this.fuerza = ["fa"]; this.host.setExt((e) => ({ fallas: [...e.fallas, f] }));
    if (this.movil()) { this.$("v3panel").classList.remove("shut"); this.medida(); }
  },

  /* ================= correlaciones ================= */
  /** columnas ubicadas, en orden a lo largo de su eje principal */
  orden() { const by = new Map(this.cols.filter((c) => c.ok && c.H > 0).map((c) => [c.id, c])); return Geo3D.ordenar([...by.values()].map((c) => ({ id: c.id, x: c.b[0], y: c.b[1] }))).map((q) => by.get(q.id)); },
  /** posición para decidir cortes: la real si hay manteos; si no, sobre la vertical de la base */
  paraCorte(q) { const r = this.real(q.c, q.h); return r ? r.p : [q.c.b[0], q.c.b[1], q.c.b[2] + q.c.dz + q.h]; },
  /** tramo recto entre dos contactos, interrumpido donde lo corta una falla */
  partir(a, b) {
    const t = this.cortan().flatMap(({ S }) => Geo3D.cortesFalla(S, this.paraCorte(a), this.paraCorte(b))).sort((x, y) => x - y);
    if (!t.length) return [[a.p, b.p]];
    const L = Math.hypot(...a.p.map((x, i) => b.p[i] - x)) || 1, g = Math.min(0.06, this.m.ext * 0.012 / L), en = (k) => a.p.map((x, i) => x + (b.p[i] - x) * k), out = []; let s = 0;
    for (const k of t) { if (k - g > s) out.push([en(s), en(k - g)]); s = Math.max(s, k + g); }
    if (s < 1) out.push([en(s), b.p]);
    return out;
  },
  dibCorr() {
    const T = this.T, G = this.c.g.corr, sel = this.host.corrSel(), or = this.orden(), cs = this.host.ext().correlaciones;
    this.vaciar(G);
    const P = cs.map((k) => or.map((c) => { const h = k.refs[c.id] ? Geo3D.altura(c.units, k.refs[c.id]) : null; return h == null ? null : { c, h, p: this.punto(c, h) }; }));
    cs.forEach((k, i) => {
      const v = P[i].filter(Boolean), s = v.slice(1).flatMap((q, j) => this.partir(v[j], q)), a = k.id === sel;
      const l = this.linea(s, k.color, a ? 4.5 : 3, { guion: k.certeza === "inferida", encima: true }); if (l) G.add(l);
      for (const q of v) G.add(this.rotulo(a ? "◉" : "●", q.p, { px: a ? 19 : 13, color: k.color, encima: true }));
      if (v.length && this.op.rotulos) { const q = v.length > 1 ? v[0].p.map((x, j) => (x + v[1].p[j]) / 2) : v[0].p; G.add(this.rotulo(k.nombre, q, { px: 13, color: k.color, arriba: true, encima: true })); }
    });
    if (!this.op.relleno) return;
    // relleno entre correlaciones consecutivas que unen el mismo par de columnas vecinas
    for (let j = 0; j < or.length - 1; j++) {
      const v = cs.map((k, i) => [k, P[i][j], P[i][j + 1]]).filter((q) => q[1] && q[2]).sort((a, b) => a[1].h - b[1].h);
      for (let i = 0; i < v.length - 1; i++) {
        const [k, a, b] = v[i], [, d, e] = v[i + 1]; if (this.partir(a, b).length > 1 || this.partir(d, e).length > 1) continue;
        const q = [a.p, b.p, e.p, d.p].map(this.K), g = new T.BufferGeometry();
        g.setAttribute("position", new T.Float32BufferAttribute([...q[0], ...q[1], ...q[2], ...q[0], ...q[2], ...q[3]], 3));
        G.add(new T.Mesh(g, new T.MeshBasicMaterial({ color: new T.Color(k.color), side: T.DoubleSide, transparent: true, opacity: 0.3, depthWrite: false })));
      }
    }
  },

  /* ================= toques y herramientas ================= */
  usar(h) {
    const ori = [this.herr, h].some((q) => q && q.t === "orientar");
    this.herr = h; if (ori && this.m) { this.dibPlanos(); this.dibFallas(); }
    this.dibHerr(); this.barra(); this.panel(); this.dibujar();
    if (h && this.movil()) { this.$("v3panel").classList.add("shut"); this.medida(); }
    if (h) this.$("v3info").hidden = true;
  },
  barra() {
    const e = this.$("v3herr"), h = this.herr; if (!e) return;
    this.$("v3cv").classList.toggle("mira", !!h);
    e.hidden = !h; e.classList.toggle("ori", !!h && h.t === "orientar"); if (!h) return;
    if (h.t === "orientar") {
      e.innerHTML = `<b>«${this.esc(h.pl.nombre)}» desde el punto</b><small id="orP"></small>
        <div class="f"><label for="orR">Rumbo</label><input type="range" id="orR" data-r="rumbo" min="0" max="359" step="1"><input id="orRt" data-a="orrumbo" aria-label="Rumbo en grados o cuadrante" title="350 o N10O"></div>
        <div class="f"><label for="orD">Manteo</label><input type="range" id="orD" data-r="manteo" min="0" max="90" step="1"><input id="orDt" data-a="ormanteo" inputmode="decimal" aria-label="Manteo en grados"></div>
        <small id="orG"></small><small>${h.nuevo && h.pl.clase === "falla" ? "Parte con 60° hacia el este solo como referencia: escribe lo que mediste. " : ""}${h.de ? `Parte con el rumbo y manteo de «${this.esc(h.de)}»: ajústalos. ` : ""}Toca otra parte del relieve para mover el punto.</small>
        <div class="f"><button data-a="orinv">⇄ Manteo al otro lado</button><button data-a="orlisto" class="pri">✓ Listo</button><button data-a="fin">Cancelar</button></div>`;
      this.datosOri(); return;
    }
    const k = h.t === "corr" && this.host.ext().correlaciones.find((q) => q.id === this.host.corrSel());
    const t = { base: `Toca el relieve donde está la base de «${this.esc(h.nombre)}»`, techo: `Toca el relieve donde está el techo de «${this.esc(h.nombre)}»`,
      punto: "Toca el relieve donde quieres poner el punto", ftraza: `Toca puntos a lo largo de la falla, en orden: ${h.pts ? h.pts.length : 0} (mínimo 2)`, plano: "Toca el relieve por donde pasa el plano", puntos: `Toca puntos del mismo contacto sobre el relieve: ${h.pts ? h.pts.length : 0} (mínimo 3, bien repartidos)`,
      corr: k ? `«${this.esc(k.nombre)}»: toca su contacto en cada columna. Toca de nuevo para quitarlo` : "Toca un contacto en una columna para empezar una correlación" }[h.t];
    e.innerHTML = `<span>${t}</span>${h.t === "puntos" ? `<button data-a="ptlisto" ${h.pts.length < 3 ? "disabled" : ""}>Ajustar plano</button><button data-a="ptmenos" ${h.pts.length ? "" : "disabled"}>Quitar último</button>` : ""}${h.t === "ftraza" ? `<button data-a="falisto" ${h.pts.length < 2 ? "disabled" : ""}>Terminar traza</button><button data-a="ptmenos" ${h.pts.length ? "" : "disabled"}>Quitar último</button>` : ""}${h.t === "corr" ? '<button data-a="corrnueva">＋ Otra</button>' : ""}<button data-a="fin">${h.t === "corr" ? "Terminar" : "Cancelar"}</button>`;
  },
  dibHerr() {
    if (!this.m) return;
    const G = this.c.g.herr; this.vaciar(G);
    if (this.herr && this.herr.t === "ftraza") {
      const p = this.herr.pts, al = this.m.ext * 0.002;
      if (p.length > 1) for (const l of this.trazaFalla({ S: { pts: p } })) { const o = this.linea(l.slice(1).map((b, i) => [[l[i][0], l[i][1], l[i][2] + al], [b[0], b[1], b[2] + al]]), "#ff3b30", 3.5); if (o) G.add(o); }
      p.forEach((q) => G.add(this.rotulo("●", q, { px: 13, color: "#ffe27a", encima: true })));
    }
    if (this.herr && this.herr.t === "puntos") this.herr.pts.forEach((p, i) => G.add(this.rotulo("✚ " + (i + 1), p, { px: 15, color: "#ffe27a", encima: true })));
  },
  rayo(e, objs) {
    const T = this.T, r = this.$("v3cv").getBoundingClientRect(), rc = new T.Raycaster();
    rc.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), this.c.cam);
    this.girar(); this.c.mundo.updateMatrixWorld(true);
    return rc.intersectObjects(objs, false).map((h) => { const p = this.c.mundo.worldToLocal(h.point.clone()); h.l = [p.x * 1000, p.y * 1000, p.z * 1000]; return h; });
  },
  /** columna y altura tocadas: sobre la columna o, si es muy angosta, el contacto a menos de 26 px */
  tocada(e) {
    const mal = this.m.malla, hs = this.rayo(e, [...this.c.g.cols.children.filter((o) => o.userData.col), ...(this.opac() > 0.05 && !this.enterrados ? [mal] : [])]);
    const h = hs[0] && hs[0].object !== mal ? hs[0] : hs[1] && hs[1].object !== mal && hs[1].distance < hs[0].distance * 1.01 ? hs[1] : null;
    if (h) return { c: h.object.userData.col, h: h.uv.y * h.object.userData.col.H };
    const T = this.T, r = this.$("v3cv").getBoundingClientRect(); let mejor = null;
    for (const c of this.cols) if (c.ok && c.H > 0) for (const k of c.cont) {
      const p = this.punto(c, k.h), v = new T.Vector3(p[0] / 1000, p[1] / 1000, p[2] / 1000 * this.op.ve).project(this.c.cam);
      const d = Math.hypot((v.x + 1) / 2 * r.width + r.left - e.clientX, (1 - v.y) / 2 * r.height + r.top - e.clientY);
      if (v.z < 1 && d < 26 && (!mejor || d < mejor.d)) mejor = { c, h: k.h, d };
    }
    return mejor;
  },
  toque(e) {
    const h = this.herr, m = this.m;
    if (h && h.t !== "corr") {
      const q = this.rayo(e, [m.malla])[0];
      if (!q) { this.host.toast("Toca sobre el relieve"); return; }
      const [x, y] = q.l, z = this.zEn(x, y), [lat, lon] = Geo3D.aLL(m.f, x, y);
      if (z == null) return;
      if (h.t === "puntos" || h.t === "ftraza") { h.pts.push([x, y, z]); this.dibHerr(); this.barra(); this.dibujar(); return; }
      if (h.t === "punto") { this.orientar(lat, lon, z, h.clase); return; }
      if (h.t === "orientar") { this.girarPlano({ lat, lon, z }); return; }
      this.herr = null; this.barra();
      if (h.t === "plano") this.agregarPlano({ origen: "manual", lat, lon, z, dip: h.dip, dir: h.dir, nombre: h.nombre });
      else this.host.ubicar(h.col, h.t, lat, lon, z);
      return;
    }
    const t = this.tocada(e);
    if (h) {
      if (!t) { this.host.toast("Toca más cerca de un contacto de la columna"); return; }
      const k = t.c.cont.reduce((a, b) => Math.abs(b.h - t.h) < Math.abs(a.h - t.h) ? b : a);
      this.host.tocar(t.c.id, { uid: k.uid, lado: k.lado });
      setTimeout(() => this.barra(), 80);
      return;
    }
    let s = "";
    if (t) {
      let a = 0; const u = t.c.units.find((q) => (a += q.thickness) >= t.h - 1e-9) || t.c.units[t.c.units.length - 1];
      s = `<b>${this.esc(t.c.nombre)}</b><br>${this.esc(this.host.litologia(u))}${u.formation ? " · " + this.esc(u.formation) : ""}<br>${this.n(a - u.thickness, 2)}–${this.n(a, 2)} m sobre la base (${this.n(u.thickness, 2)} m)${this.host.granulo && this.host.granulo(u) ? `<br>${this.esc(this.host.granulo(u))}` : ""}${u.notes ? `<br><i>${this.esc(u.notes)}</i>` : ""}`;
    } else {
      const q = this.rayo(e, [m.malla, ...this.c.g.planos.children.filter((o) => o.userData.plano), ...this.c.g.fallas.children.filter((o) => o.userData.falla)])[0];
      if (!q) { this.$("v3info").hidden = true; return; }
      const p = q.object.userData.plano, f = q.object.userData.falla || (!p && this.fallaCerca(q.l));
      if (f) {
        this.faSel = f.id; this.fuerza = ["fa"]; this.panel(); this.dibFallas(); this.dibujar();
        const S = this.sup(f); s = `<b>${this.esc(f.nombre)}</b><br>${this.FTIPOS[f.tipo || "indef"]}, ${(this.FCERT[f.certeza] || "").toLowerCase()}<br>${this.infoFalla(f)}`;
      } else
      if (p) { this.plSel = p.id; this.fuerza = ["pl"]; this.panel(); this.dibPlanos(); this.dibujar(); s = `<b>${this.esc(p.nombre)}</b><br>` + this.guia(p).map((g) => `${this.esc(g.c.nombre)}: ${g.txt}`).join("<br>"); }
      else { const [la, lo] = Geo3D.aLL(m.f, q.l[0], q.l[1]), u = this.host.aUtm(la, lo, null, true, "WGS84"); s = `<b>Terreno</b> · cota ${this.n(this.zEn(q.l[0], q.l[1]))} m<br>${this.n(u.E)} E ${this.n(u.N)} N (UTM ${u.zone}S, WGS84)`; }
    }
    const i = this.$("v3info"); i.innerHTML = `<button data-a="xinfo" aria-label="Cerrar ficha">✕</button>${s}`; i.hidden = false;
  },
  /** falla cuya traza pasa junto al punto tocado */
  fallaCerca(l) {
    let r = null, d = this.m.ext * 0.012;
    for (const { f, l: ls } of this.trz) for (const k of ls) for (const p of k) { const q = Math.hypot(p[0] - l[0], p[1] - l[1]); if (q < d) { d = q; r = f; } }
    return r;
  },
  /** plano por puntos tocados, con su incertidumbre y avisos; null (y mensaje) si no quedan bien repartidos */
  ajustado(pts) {
    const r = Geo3D.ajustar(pts), m = this.m;
    // error vertical supuesto: 10 m en el relieve global, 1 m en el propio
    const prop = pts.every((p) => Dem3D.enPropio(...Geo3D.aLL(m.f, p[0], p[1])) != null), sz = prop ? 1 : 10, inc = Geo3D.errorAjuste(r, sz);
    if (r.alineados || inc > 20) { this.host.toast("⚠ Los puntos están casi en línea recta o muy juntos: agrega uno lejos de esa línea"); return null; }
    // plano medio del terreno en el recuadro de los puntos: si es casi igual, el ajuste solo copia la ladera
    const X = pts.map((p) => p[0]), Y = pts.map((p) => p[1]), x0 = Math.min(...X), x1 = Math.max(...X), y0 = Math.min(...Y), y1 = Math.max(...Y), t = [];
    for (let i = 0; i <= 12; i++) for (let j = 0; j <= 12; j++) { const x = x0 + (x1 - x0) * i / 12, y = y0 + (y1 - y0) * j / 12, z = this.zEn(x, y); if (z != null) t.push([x, y, z]); }
    const g = Geo3D.ajustar(t), av = [];
    if (g && !g.alineados && Geo3D.angulo(g, r) < 15) av.push("El plano es casi paralelo a la ladera: puede reflejar el terreno y no la superficie medida. Busca puntos a ambos lados de una quebrada o filo.");
    if (inc >= r.dip) av.push("Dirección de manteo no determinada: el error posible supera al manteo.");
    else if (inc > 5) av.push("Orientación poco segura: agrega puntos más separados de la línea que forman.");
    return { r, inc, sz, av };
  },
  ajustarPuntos() {
    const pts = this.herr.pts, a = this.ajustado(pts); if (!a) return;
    const { r, inc, sz, av } = a, [lat, lon] = Geo3D.aLL(this.m.f, r.p[0], r.p[1]);
    this.herr = null; this.barra(); this.dibHerr();
    this.agregarPlano({ origen: "puntos", lat, lon, z: r.p[2], dip: r.dip, dir: r.dir, npts: pts.length, rms: r.rms, inc, sz, avisos: av });
  },

  /* ================= vistas ================= */
  vista(k) {
    const c = this.c, m = this.m, ub = this.cols.filter((q) => q.ok), n = ub.length || 1, ve = this.op.ve;
    const s = ub.reduce((a, q) => { const p = this.punto(q, q.H / 2); return a.map((v, i) => v + p[i] / n); }, [0, 0, 0]);
    const ext = m.ext / 1000 * 0.66; let az = -Math.PI / 2 - 0.5;
    const o = this.orden();
    if (o.length > 1) { const a = o[0].b, b = o[o.length - 1].b; az = Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.PI / 2 - (k === "obl" ? 0.35 : 0); }
    else if (o[0] && o[0].lad) { const l = o[0].lad.contactos, z = l[l.length - 1]; az = Math.atan2(l[0].y - z.y, l[0].x - z.x); }   // desde la base hacia el techo
    const el = k === "pla" ? 1.5697 : k === "obl" ? 0.5 : 0.12, t = this.K(s); t[2] *= ve;
    const d = 1.05 * ext / 2 / Math.tan(c.cam.fov * Math.PI / 360) / Math.min(1, c.libre);
    c.controls.target.set(...t); c.cam.position.set(t[0] + d * Math.cos(el) * Math.cos(az), t[1] + d * Math.cos(el) * Math.sin(az), t[2] + d * Math.sin(el));
    // la cámara no puede quedar bajo el cerro de enfrente
    const zt = this.zEn(c.cam.position.x * 1000, c.cam.position.y * 1000);
    if (zt != null) c.cam.position.z = Math.max(c.cam.position.z, (zt / 1000 + ext * 0.03) * ve);
    c.controls.update(); this.dibujar();
  },
  volar(id) {
    this.c.anim = 0;
    const c = this.c, q = this.cols.find((k) => k.id === id); if (!q || !q.ok) return;
    const p = this.K(this.punto(q, q.H / 2)); p[2] *= this.op.ve;
    const L = Math.max(q.H * this.kamp(q) * this.op.ve, this.enLadera(q) ? Math.hypot(q.lad.contactos.at(-1).x - q.b[0], q.lad.contactos.at(-1).y - q.b[1]) : 0, this.m.ext * 0.06) / 1000;
    const v = c.cam.position.clone().sub(c.controls.target).normalize().multiplyScalar(L * 2.6);
    c.controls.target.set(...p); c.cam.position.set(p[0] + v.x, p[1] + v.y, p[2] + v.z); c.controls.update(); this.dibujar();
  },

  /* ================= panel ================= */
  sec(k, t, h) { return `<details data-k="${k}" ${this.abierto.has(k) ? "open" : ""}><summary>${t}</summary>${h}</details>`; },
  seg(a, v, l) { return `<div class="seg">${l.map(([k, t, tip]) => `<button data-a="${a}" data-v="${k}" class="${String(k) === String(v) ? "on" : ""}" ${tip ? `title="${tip}"` : ""}>${t}</button>`).join("")}</div>`; },
  panel() {
    const b = this.$("v3b"); if (!b) return;
    const o = this.op, x = this.host.ext(), e = this.esc, m = this.m, cs = this.cols || [], y = b.scrollTop, pl = x.planos, sel = this.host.corrSel(), k = x.correlaciones.find((q) => q.id === sel);
    b.querySelectorAll("details").forEach((d) => (d.open ? this.abierto.add(d.dataset.k) : this.abierto.delete(d.dataset.k)));
    if (this.fuerza) { this.fuerza.forEach((q) => this.abierto.add(q)); this.fuerza = null; }
    const MET = { medidas: "con las medidas de terreno de cada unidad", manteo: "calculados sobre el perfil recto base–techo con el manteo de las capas (sin dato: el de la unidad más cercana); el error de cierre se reparte", proporcional: "aproximado: reparto proporcional entre base y techo" };
    const cols = cs.map((c) => {
      const L = c.lad, z = L && L.cierre;
      const est = !c.B ? "<i>Sin ubicar</i>" : !c.ok ? "<i>Fuera del relieve mostrado</i>" : c.sondaje ? `Boca a ${this.n(c.b[2] + c.H)} m · profundidad ${this.n(c.H, 1)} m` : `Base a ${this.n(c.b[2])} m · espesor ${this.n(c.H, 1)} m`;
      const lad = c.ok && c.H > 0 ? (L ? `<br>Contactos en ladera: ${MET[L.metodo]}` + (z.dif != null ? `<br>Error de cierre: con coordenadas, relieve y manteos resultan ${this.n(z.calculado, 1)} m (${Math.abs(z.dif) < 0.05 ? "±" : z.dif > 0 ? "+" : "−"}${this.n(Math.abs(z.dif), 1)} m, ${this.n(Math.abs(z.dif) / c.H * 100)} %)` + (Math.abs(z.dif) > 0.2 * c.H ? "</small><small class=\"av\">⚠ El cierre supera el 20 %: revisa coordenadas, manteos, espesores o posibles fallas.</small><small>" : "") : "") + (z.descalce != null ? `<br>Descalce de las medidas en el techo: ${this.n(z.descalce, 1)} m` : "") : o.modo === "ladera" ? "<br>Se muestra como poste a 1×: falta ubicar el techo (o medir todas las unidades), o el recorrido sale del relieve" : "") : "";
      return `<div class="it"><div class="r"><b>${e(c.nombre)}</b>${c.ok ? `<button data-a="volar" data-id="${c.id}" title="Acercarse a la columna">Ver</button>` : ""}${m ? `<button data-a="ubicar" data-l="base" data-n="${e(c.nombre)}" data-id="${c.id}" title="Ubicar la base tocando el relieve">Base</button><button data-a="ubicar" data-l="techo" data-n="${e(c.nombre)}" data-id="${c.id}" title="Ubicar el techo tocando el relieve">Techo</button>` : ""}</div><small>${est}${lad}</small>${(c.avisos || []).map((a) => `<small class="av">⚠ ${e(a)}</small>`).join("")}</div>`;
    }).join("");
    const conM = cs.filter((c) => c.ok).flatMap((c) => c.units.map((u, i) => ({ c, u, i })).filter((q) => this.planoUnidad(q.c, q.i)));
    const psel = pl.find((p) => p.id === this.plSel);
    const planos = `<button class="ancho pri" data-a="plpunto">◆ Poner un punto y trazar el plano</button><div class="sub">Con rumbo y manteo ya medidos</div><div class="r"><input id="plR" placeholder="Rumbo: 350 o N10O" aria-label="Rumbo"><input id="plM" type="number" min="0" max="90" placeholder="Manteo" aria-label="Manteo en grados"></div>
      <div class="r"><select id="plL" aria-label="Lado del manteo"><option value="derecha">Mantea a la derecha del rumbo</option><option value="izquierda">Mantea a la izquierda del rumbo</option></select><button data-a="plmanual">Ubicar</button></div>
      ${conM.length ? `<div class="sub">Con el manteo de una unidad (pasa por su base)</div><div class="r"><select id="plU" aria-label="Unidad">${conM.map((q) => `<option value="${q.c.id}|${q.u.uid}">${e(q.c.nombre)} · ${this.n(q.c.cont[q.i].h, 1)} m · ${e(this.host.litologia(q.u))}</option>`).join("")}</select><button data-a="plunidad">Agregar</button></div>` : ""}
      <button class="ancho" data-a="plpuntos">✚ Con 3 o más puntos sobre el relieve</button>
      ${pl.map((p) => { const q = m ? this.plano(p) : p; return `<div class="it ${p.id === this.plSel ? "sel" : ""}"><div class="r"><input type="checkbox" data-a="plver" data-id="${p.id}" ${p.visible === false ? "" : "checked"} aria-label="Mostrar"><input type="color" data-a="plcolor" data-id="${p.id}" value="${e(p.color)}" aria-label="Color"><input data-a="plnom" data-id="${p.id}" value="${e(p.nombre)}" aria-label="Nombre">${p.origen === "manual" ? `<button data-a="plori" data-id="${p.id}" title="Mover el punto o cambiar rumbo y manteo">✎</button>` : ""}<button data-a="plsel" data-id="${p.id}" title="A qué altura corta cada columna">ⓘ</button><button data-a="plborrar" data-id="${p.id}" title="Borrar">🗑</button></div>
        <small>Rumbo ${this.n((q.dir + 270) % 360)}° · manteo ${this.n(q.dip)}° hacia ${this.n(q.dir)}°${p.rms != null ? ` · ${p.npts} puntos, ${p.npts > 3 ? `desajuste RMS ${this.n(p.rms, 1)} m, ` : ""}orientación ± ${this.n(Math.max(1, p.inc))}° (supone ${p.sz} m de error vertical del relieve)` : ""}</small>${(p.avisos || []).map((a) => `<small class="av">⚠ ${e(a)}</small>`).join("")}</div>`; }).join("")}
      ${psel && m ? `<div class="guia"><b>«${e(psel.nombre)}» en cada columna</b>${this.guia(psel).map((g) => `<div>${e(g.c.nombre)}: ${g.txt}</div>`).join("")}<small>Altura estratigráfica sobre la base, si el rumbo y el manteo no cambian, no hay fallas entre medio y las capas no están invertidas. Lejos del punto medido es solo una guía.</small></div>` : ""}`;
    const huerf = k ? Object.entries(k.refs).filter(([i, r]) => { const c = cs.find((q) => q.id === i); return c && Geo3D.altura(c.units, r) == null; }).map(([i]) => cs.find((q) => q.id === i).nombre) : [];
    const cru = Geo3D.cruces(x.correlaciones, cs);
    const corr = `<div class="r"><button class="ancho pri" data-a="corr">${this.herr && this.herr.t === "corr" ? "Terminar" : "Tocar contactos"}</button><button data-a="corrnueva">＋ Nueva</button></div>
      ${x.correlaciones.length ? `<select class="ancho" data-a="corrsel" aria-label="Correlación en edición"><option value="">— elegir correlación —</option>${x.correlaciones.map((q) => `<option value="${q.id}" ${q.id === sel ? "selected" : ""}>${e(q.nombre)} (${Object.keys(q.refs).length} columnas)</option>`).join("")}</select>` : "<small>Aún no hay correlaciones.</small>"}
      ${k ? `<div class="r"><input type="color" data-a="ccolor" value="${e(k.color)}" aria-label="Color"><input data-a="cnom" value="${e(k.nombre)}" aria-label="Nombre"><button data-a="cborrar" title="Borrar correlación">🗑</button></div>
      <div class="r"><select data-a="ctipo" aria-label="Tipo">${Object.entries(this.TIPOS).map(([q, t]) => `<option value="${q}" ${q === k.tipo ? "selected" : ""}>${t}</option>`).join("")}</select><select data-a="ccert" aria-label="Certeza"><option value="segura">Segura</option><option value="inferida" ${k.certeza === "inferida" ? "selected" : ""}>Inferida</option></select></div>` : ""}
      ${huerf.length ? `<small class="av">⚠ Sin contacto en ${e(huerf.join(", "))}: su unidad fue borrada. Toca otro contacto para repararla.</small>` : ""}
      ${cru.map((q) => `<small class="av">⚠ «${e(q.a.nombre)}» y «${e(q.b.nombre)}» se cruzan entre ${e(q.cols.map((i) => cs.find((c) => c.id === i).nombre).join(" y "))}: revisa los contactos. Entre correlaciones de distinto tipo puede ser válido (límites diacrónicos).</small>`).join("")}
      <label><input type="checkbox" data-a="relleno" ${o.relleno ? "checked" : ""}> Rellenar entre correlaciones</label><button class="ancho" data-a="panel2d">⇌ Ver en panel 2D</button>`;
    const p = Dem3D.propio;
    const rel = `<div class="r"><span>Exageración vertical</span><b id="rve">${this.n(o.ve, 1)}×</b></div><input type="range" data-r="ve" min="1" max="5" step="0.1" value="${o.ve}" aria-label="Exageración vertical">
      <div class="r"><span>Opacidad</span><b id="ralfa">${this.n(this.opac() * 100)} %</b></div><input type="range" data-r="alfa" min="0" max="1" step="0.05" value="${this.opac()}" aria-label="Opacidad del relieve">
      <div class="r"><span>Terreno alrededor</span></div>${this.seg("margen", o.margen, [[1, "Justo"], [2, "Amplio"], [4, "Muy amplio"]])}
      <div class="sub">Relieve propio (GeoTIFF de dron o LiDAR)</div>
      ${p ? `<div class="r"><small>${e(p.nombre)} · ${this.n(p.res, 1)} m/píxel · cubre ${this.n((m ? m.propio : 0) * 100)} % de la vista</small><button data-a="demquitar">Quitar</button></div>${m && !m.propio ? '<small class="av">⚠ No cubre la zona de las columnas.</small>' : ""}${m && Math.abs(m.dif || 0) > 12 ? `<small class="av">⚠ Está ${this.n(Math.abs(m.dif))} m ${m.dif > 0 ? "más alto" : "más bajo"} que el relieve global: ${m.dif > 0 ? "revisa si sus cotas son elipsoidales y no sobre el nivel del mar" : "revisa la referencia vertical y las unidades del archivo"}.</small>` : ""}` : `<button class="ancho" data-a="demcargar">Cargar GeoTIFF…</button><small>El relieve global tiene unos 30 m por píxel: en columnas de pocas decenas de metros no ubica bien los contactos.</small>`}
      <div class="sub">Usar sin señal</div><div class="r"><button data-a="zona" ${m ? "" : "disabled"}>⬇ Descargar esta zona</button><button data-a="zonaborrar">Borrar lo guardado</button></div>`;
    b.innerHTML = `${this.seg("vista", "", [["obl", "Oblicua"], ["fre", "Frente"], ["pla", "Planta"]])}
      ${this.seg("tex", o.tex, [["cota", cs.some((c) => c.sondaje) ? "Relieve gris" : "Relieve por cotas"], ["sat", "Imagen satelital"]])}
      ${this.seg("modo", o.modo, [["poste", "Poste vertical"], ["ladera", "Sobre la ladera"]])}
      ${o.modo === "poste" ? `<div class="r"><span>Ampliación de la columna</span></div>${this.seg("amp", o.amp, [[0, "Auto"], [1, "1×"], [2, "2×"], [5, "5×"], [10, "10×"]])}<small>${cs.some((c) => c.sondaje) ? "Los sondajes van bajo el relieve, con la boca en la superficie; la opacidad del terreno se ajusta en «Relieve». La profundidad se amplía." : "El poste muestra espesor estratigráfico: los contactos solo quedan a su cota real a 1× y con capas horizontales."}</small>` : ""}
      ${this.sec("col", `Columnas (${cs.length})`, cols + (this.lejos ? `<small class="av">⚠ ${this.lejos} columna(s) a más de 40 km no se muestran.</small>` : ""))}
      ${this.sec("corr", `Correlaciones (${x.correlaciones.length})`, corr)}${this.sec("pl", `Planos (${pl.length})`, planos)}${this.sec("fa", `Fallas (${x.fallas.length})`, this.panelFallas(x.fallas))}${this.sec("rel", "Relieve", rel)}${this.sec("nav", "Cómo moverse", `<small><b>Mouse</b><br>Arrastrar: desplazarse<br>Rueda, doble clic o botón derecho: acercar y alejar<br>Mayús + arrastrar, o arrastrar con la rueda apretada: girar e inclinar</small><small><b>Dedos</b><br>Uno: desplazarse<br>Dos: pellizcar para acercar, rotarlos para girar, subirlos o bajarlos juntos para inclinar</small><small><b>Teclado</b> (tras tocar el modelo)<br>Flechas: desplazarse · Mayús + flechas: girar e inclinar<br>+ y −: zoom · N: norte arriba · U: desde arriba · R: vista inicial</small>`)}
      <label><input type="checkbox" data-a="rotulos" ${o.rotulos ? "checked" : ""}> Rótulos de planos, fallas y correlaciones</label>
      <div class="r"><button data-a="png">Imagen PNG</button><button data-a="kmz">⊕ KMZ del proyecto</button></div>`;
    b.scrollTop = y; this.pie();
  },
  pie() {
    const e = this.$("v3pie"), m = this.m; if (!e || !m) return;
    e.innerHTML = `<b>${this.op.modo === "poste" ? `Columnas ampliadas ${this.amp}×` : "Contactos sobre la ladera: el largo de la cinta es recorrido en el terreno, no espesor"}</b> · exageración vertical ${this.n(this.op.ve, 1)}× · ${this.credito()}${m.faltan ? ` · faltan ${m.faltan} teselas` : ""}`;
  },
  credito() { const m = this.m; return `relieve ${m.propio ? Dem3D.propio.nombre + (m.propio < 0.999 ? " + global" : "") : "global ~30 m (Terrain Tiles, AWS)"}${this.op.tex === "sat" && this.credSat ? " · " + this.credSat : ""}`; },

  rango(b) {
    const k = b.dataset.r, v = Number(b.value); if (!k) return;
    if (k === "rumbo") { this.girarPlano({ dir: (v + 90) % 360 }); return; }
    if (k === "manteo") { this.girarPlano({ dip: v }); return; }
    if (k === "ve" && this.c) { const c = this.c, d = c.controls.target.z * (v / this.op.ve - 1); this.op.ve = v; c.mundo.scale.z = v; c.controls.target.z += d; c.cam.position.z += d; c.controls.update(); this.$("rve").textContent = this.n(v, 1) + "×"; }
    if (k === "alfa") { this.op[this.enterrados ? "alfaS" : "alfa"] = v; this.alfa(); this.$("ralfa").textContent = this.n(v * 100) + " %"; }
    this.pie(); this.guardarOp(); this.dibujar();
  },
  accion(d, el) {
    const h = this.host, o = this.op, pon = (k, v) => { o[k] = v; this.guardarOp(); }, sel = h.corrSel();
    const eF = (p) => h.setExt((e) => ({ fallas: e.fallas.map((q) => (q.id === d.id ? { ...q, ...p } : q)) }));
    const ePl = (p) => h.setExt((e) => ({ planos: e.planos.map((q) => (q.id === d.id ? { ...q, ...p } : q)) })), eC = (p) => h.setExt((e) => ({ correlaciones: e.correlaciones.map((q) => (q.id === sel ? { ...q, ...p } : q)) }));
    const A = {
      cerrar: () => this.cerrar(), panel: () => { this.$("v3panel").classList.toggle("shut"); this.medida(); }, xinfo: () => { this.$("v3info").hidden = true; }, fin: () => this.usar(null), norte: () => { if (this.c && !this.c.arrastre) this.ir({ az: 0 }); if (this.c) this.c.arrastre = false; }, inclinar: () => this.c && this.ir({ phi: this.c.controls.getPolarAngle() < 0.05 ? Math.PI / 2 - 0.5 : 0.001 }), zoom: () => this.ir({ zoom: Number(d.v) }),
      vista: () => { if (this.m) { this.c.anim = 0; this.vista(d.v); } }, modo: () => { pon("modo", d.v); this.cambio(); }, amp: () => { pon("amp", Number(d.v)); this.cambio(); },
      tex: () => { pon("tex", d.v); this.cambio(); }, margen: () => { pon("margen", Number(d.v)); this.rehacer(true).catch((e) => this.falla(e)); },
      rotulos: () => { pon("rotulos", el.checked); this.cambio(); }, relleno: () => { pon("relleno", el.checked); this.cambio(); },
      volar: () => this.volar(d.id), ubicar: () => this.usar({ t: d.l, col: d.id, nombre: d.n }),
      plmanual: () => {
        const r = h.rumbo(this.$("plR").value), m = parseFloat(this.$("plM").value);
        if (r == null || !(m >= 0 && m <= 90)) { h.toast("⚠ Escribe el rumbo (0–360 o N10O) y el manteo (0–90°)"); return; }
        this.usar({ t: "plano", dip: m, dir: (r + (this.$("plL").value === "izquierda" ? 270 : 90)) % 360 });
      },
      fadib: () => this.usar({ t: "ftraza", pts: [] }), fapunto: () => this.usar({ t: "punto", clase: "falla" }),
      falisto: () => { const p = this.herr.pts.map((q) => [...Geo3D.aLL(this.m.f, q[0], q[1]), q[2]]); this.herr = null; this.barra(); this.dibHerr(); this.nuevaFalla({ origen: "traza", pts: p }); },
      faver: () => eF({ visible: el.checked }), facolor: () => eF({ color: el.value }), fanom: () => eF({ nombre: el.value.trim() || "Falla" }), fatipo: () => eF({ tipo: el.value }), facert: () => eF({ certeza: el.value }),
      fasel: () => { this.faSel = this.faSel === d.id ? null : d.id; this.panel(); this.dibFallas(); this.dibujar(); }, faborrar: () => h.setExt((e) => ({ fallas: e.fallas.filter((q) => q.id !== d.id) })),
      faori: () => { const f = h.ext().fallas.find((q) => q.id === d.id); if (f && this.m) this.usar({ t: "orientar", pl: { ...f, clase: "falla" } }); },
      fadip: () => {
        const s = el.value.trim(), v = parseFloat(s.replace(",", ".")), f = h.ext().fallas.find((q) => q.id === d.id);
        if (s === "" && f.origen === "traza") { eF({ dip: null, dir: null, inc: null, avisos: [] }); return; }
        if (!(v >= 1 && v <= 90)) { h.toast("⚠ Manteo de la falla: 1–90°"); this.panel(); return; }
        eF({ dip: v, inc: null, avisos: [] });
      },
      fainv: () => { const f = h.ext().fallas.find((q) => q.id === d.id), v = (k) => k != null ? (k + 180) % 360 : null; eF({ dir: v(f.dir), lado: f.lado === "izquierda" ? "derecha" : "izquierda", inc: null, avisos: [] }); },
      fafit: () => {
        const f = h.ext().fallas.find((q) => q.id === d.id), a = this.ajustado(f.pts.map((p) => [...Geo3D.aXY(this.m.f, p[0], p[1]), p[2]])); if (!a) return;
        // el lado queda coherente con la dirección calculada, por si después se borra el manteo
        const S = Geo3D.superficie({ ...f, dir: null, lado: "derecha" }, this.m.f), der = Math.cos((a.r.dir - S.dir) * Geo3D.R) > 0;
        if (a.r.dip + a.inc > 90) a.av.push("Casi vertical: el error no permite saber hacia qué lado mantea. El bloque colgante y el sentido no son seguros.");
        eF({ dip: Math.max(1, a.r.dip), dir: a.r.dir, lado: der ? "derecha" : "izquierda", inc: a.inc, avisos: a.av });
      },
      cortar: () => { pon("cortar", el.checked); this.cambio(); },
      plpunto: () => this.usar({ t: "punto" }),
      plori: () => { const p = h.ext().planos.find((q) => q.id === d.id); if (p && this.m) this.usar({ t: "orientar", pl: p }); },
      orrumbo: () => { const r = h.rumbo(el.value); el.blur(); if (r == null) h.toast("⚠ Rumbo: 0–360 o cuadrante (N10O)"); this.girarPlano(r == null ? {} : { dir: (r + 90) % 360 }); },
      ormanteo: () => { const v = parseFloat(el.value.replace(",", ".")), ok = v >= 0 && v <= 90; el.blur(); if (!ok) h.toast("⚠ Manteo: 0–90°"); this.girarPlano(ok ? { dip: v } : {}); },
      orinv: () => this.girarPlano({ dir: (this.herr.pl.dir + 180) % 360 }), orlisto: () => this.guardarOri(),
      plunidad: () => {
        const [ci, uid] = this.$("plU").value.split("|"), c = this.cols.find((q) => q.id === ci), i = c.units.findIndex((u) => u.uid === uid), q = this.planoUnidad(c, i), [lat, lon] = Geo3D.aLL(this.m.f, q.p[0], q.p[1]);
        this.agregarPlano({ origen: "unidad", colId: ci, uid, lat, lon, z: q.p[2], dip: q.dip, dir: q.dir, nombre: `${c.nombre} ${this.n(c.cont[i].h, 1)} m` });
      },
      plpuntos: () => this.usar({ t: "puntos", pts: [] }), ptlisto: () => this.ajustarPuntos(), ptmenos: () => { this.herr.pts.pop(); this.dibHerr(); this.barra(); this.dibujar(); },
      plver: () => ePl({ visible: el.checked }), plcolor: () => ePl({ color: el.value }), plnom: () => ePl({ nombre: el.value.trim() || "Plano" }),
      plsel: () => { this.plSel = this.plSel === d.id ? null : d.id; this.panel(); this.dibPlanos(); this.dibujar(); }, plborrar: () => h.setExt((e) => ({ planos: e.planos.filter((q) => q.id !== d.id) })),
      corr: () => this.usar(this.herr && this.herr.t === "corr" ? null : { t: "corr" }), corrnueva: () => { h.setCorrSel(null); this.fuerza = ["corr"]; setTimeout(() => this.usar({ t: "corr" }), 80); },
      corrsel: () => { h.setCorrSel(el.value || null); setTimeout(() => this.barra(), 80); }, ccolor: () => eC({ color: el.value }), cnom: () => eC({ nombre: el.value.trim() || "Correlación" }), ctipo: () => eC({ tipo: el.value }), ccert: () => eC({ certeza: el.value }),
      cborrar: () => { h.setExt((e) => ({ correlaciones: e.correlaciones.filter((q) => q.id !== sel) })); h.setCorrSel(null); },
      panel2d: () => { this.cerrar(); h.panel2d(); },
      demcargar: () => this.$("v3file").click(), demquitar: () => { Dem3D.propio = null; h.idbTx([], ["demPropio"]).catch(() => {}); this.rehacer(true).catch((e) => this.falla(e)); },
      zona: () => this.zona(), zonaborrar: async () => { h.toast((await Dem3D.borrarZona()) ? "✓ Zona guardada borrada" : "No había zonas guardadas"); },
      png: () => this.png().catch((e) => this.falla(e)), kmz: () => this.kmz(),
    };
    if (A[d.a]) A[d.a]();
  },

  /* ================= archivos ================= */
  async cargarDem(f) {
    this.$("v3file").value = ""; if (!f) return;
    this.msg("Leyendo " + f.name + "…"); await new Promise((k) => setTimeout(k, 30));
    try {
      const buf = await f.arrayBuffer(); this.libreria("lib-geotiff", "GeoTIFF");
      await Dem3D.cargar(buf.slice(0), f.name, this.host.aUtm);
      this.host.idbTx([["demPropio", { nombre: f.name, buf }]], []).catch(() => this.host.toast("⚠ El DEM no cupo en el almacenamiento: habrá que cargarlo de nuevo la próxima vez"));
      await this.rehacer(true);
    } catch (e) { console.error(e); this.msg(""); this.host.toast("⚠ No se pudo leer el DEM: " + e.message); }
  },
  async zona() {
    const m = this.m, n = Dem3D.plan(m.b, m.zt).length;
    if (!navigator.onLine) { this.host.toast("⚠ Se necesita conexión para descargar la zona"); return; }
    try {
      const r = await Dem3D.guardarZona(m.b, m.zt, (a, t) => this.on && this.msg(`Guardando la zona: ${a}/${t}`));
      this.msg(""); this.host.toast(r.malas ? `⚠ Faltaron ${r.malas} de ${r.total} teselas: repite la descarga` : `✓ Zona guardada para usar sin señal (${n} teselas)`);
    } catch (e) { this.msg(""); this.host.toast("⚠ " + e.message); }
  },
  async png() {
    const c = this.c; if (!this.m) return;
    this.girar(); this.despejar(); c.r.render(c.scene, c.cam);
    const s = c.r.domElement, k = c.r.getPixelRatio(), cv = document.createElement("canvas"); cv.width = s.width; cv.height = s.height + Math.round(24 * k);
    const x = cv.getContext("2d"); x.fillStyle = "#1b150e"; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(s, 0, 0); x.fillStyle = "#f5e8cc"; x.font = `${Math.round(11 * k)}px "Segoe UI", sans-serif`;
    x.fillText(this.$("v3pie").textContent, 10 * k, s.height + 16 * k, cv.width - 20 * k);
    const b = await new Promise((r) => cv.toBlob(r, "image/png")); if (b) this.host.descargar("columnas_3d.png", b);
  },
  /** segmentos sueltos → polilíneas, para no escribir miles de tramos */
  unir(segs) {
    const K = (p) => p[0].toFixed(2) + "," + p[1].toFixed(2), en = new Map(), us = new Set(), out = [];
    segs.forEach((s, i) => s.forEach((p, j) => { const k = K(p); (en.get(k) || en.set(k, []).get(k)).push([i, j]); }));
    const seguir = (l) => { for (;;) { const q = (en.get(K(l[l.length - 1])) || []).find(([i]) => !us.has(i)); if (!q) return l; us.add(q[0]); l.push(segs[q[0]][1 - q[1]]); } };
    segs.forEach((s, i) => { if (us.has(i)) return; us.add(i); const a = seguir([s[0], s[1]]).reverse(); out.push(seguir(a)); });
    return out;
  },
  async kmz() {
    if (!this.m) return;
    const e = this.esc, m = this.m, x = this.host.ext(), archivos = [], co = (p, z) => { const q = Geo3D.aLL(m.f, p[0], p[1]); return `${q[1].toFixed(7)},${q[0].toFixed(7)},${z ? p[2].toFixed(1) : 0}`; };
    const col = (c, a = "ff") => a + c.slice(5, 7) + c.slice(3, 5) + c.slice(1, 3), est = (c, w) => `<Style><LineStyle><color>${col(c)}</color><width>${w}</width></LineStyle></Style>`;
    const lin = (l, z) => `<LineString><tessellate>1</tessellate><altitudeMode>${z ? "absolute" : "clampToGround"}</altitudeMode><coordinates>${l.map((p) => co(p, z)).join(" ")}</coordinates></LineString>`;
    let a = "", b = "", d = "", fk = "";
    for (const c of this.cols.filter((q) => q.ok)) {
      let img = "";
      if (c.H > 0) { const n = `files/col_${archivos.length + 1}.png`; archivos.push({ name: n, data: new Uint8Array(await (await new Promise((r) => this.texs.get(c.id).t.image.toBlob(r))).arrayBuffer()) }); img = `<img src="${n}" height="520"/>`; }
      let h = 0; const fil = c.units.map((u) => { const r = `<tr><td>${h.toFixed(2)}–${(h + u.thickness).toFixed(2)}</td><td>${e(this.host.litologia(u))}</td></tr>`; h += u.thickness; return r; }).reverse().join("");
      a += `<Folder><name>${e(c.nombre)}</name><Placemark><name>${e(c.nombre)}</name><description><![CDATA[<b>Espesor ${c.H.toFixed(1)} m</b><table><tr><td valign="top">${img}</td><td valign="top"><table border="1" cellpadding="3">${fil}</table></td></tr></table>]]></description><Point><coordinates>${co(c.b)}</coordinates></Point></Placemark>${c.lad ? `<Placemark><name>Recorrido de la columna</name>${est("#ffd166", 4)}${lin(c.lad.linea.map((p) => [p.x, p.y, p.z]))}</Placemark>` : ""}</Folder>`;
    }
    for (const p of x.planos.filter((q) => q.visible !== false)) { const q = this.plano(p); b += `<Placemark><name>${e(p.nombre)}</name><description>Rumbo ${Math.round((q.dir + 270) % 360)}°, manteo ${Math.round(q.dip)}° hacia ${Math.round(q.dir)}°. Traza calculada con orientación constante sobre: ${e(this.credito())}</description>${est(p.color, 3)}<MultiGeometry>${this.unir(Geo3D.traza(q, m)).map((l) => lin(l)).join("")}</MultiGeometry></Placemark>`; }
    for (const q of this.fallas()) { const { f, S } = q; fk += `<Placemark><name>${e(f.nombre)}</name><description>${this.FTIPOS[f.tipo || "indef"]}, ${(this.FCERT[f.certeza] || "").toLowerCase()}. Rumbo ${this.az(S.dir + 270)}, ${this.tieneManteo(f) ? `mantea ${Math.round(S.dip)}° hacia ${this.az(S.dir)}` : "manteo sin dato"}${f.inc != null ? ` (calculado con la traza, ± ${Math.round(Math.max(1, f.inc))}°)` : ""}. ${S.plano ? "Traza calculada con orientación constante desde un punto: lejos de él es extrapolación" : "Traza dibujada sobre el relieve"}</description>${est(f.color, 4)}<MultiGeometry>${this.trazaFalla(q).filter((l) => l.length > 1).map((l) => lin(l)).join("")}</MultiGeometry></Placemark>`; }
    const or = this.orden();
    for (const k of x.correlaciones) {
      const v = or.map((c) => { const h = k.refs[c.id] ? Geo3D.altura(c.units, k.refs[c.id]) : null; return h == null ? null : { c, h, p: c.lad ? this.enTraza(c, h) : [c.b[0], c.b[1], c.b[2] + h] }; }).filter(Boolean);
      if (v.length > 1) d += `<Placemark><name>${e(k.nombre)}</name><description>${this.TIPOS[k.tipo] || ""}, ${k.certeza || "inferida"}. Línea recta entre contactos: no representa la geometría en el subsuelo</description>${est(k.color, k.certeza === "inferida" ? 2 : 4)}<MultiGeometry>${v.slice(1).flatMap((q, i) => this.partir(v[i], q)).map((l) => lin(l, true)).join("")}</MultiGeometry></Placemark>`;
    }
    const kml = `<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>Columnas estratigráficas</name><Folder><name>Columnas</name>${a}</Folder><Folder><name>Planos: trazas sobre el relieve</name>${b}</Folder><Folder><name>Fallas</name>${fk}</Folder><Folder><name>Correlaciones</name>${d}</Folder></Document></kml>`;
    this.host.kmz("columnas_proyecto.kmz", [{ name: "doc.kml", data: new TextEncoder().encode(kml) }, ...archivos]);
    this.host.toast("✓ KMZ del proyecto exportado");
  },
};
