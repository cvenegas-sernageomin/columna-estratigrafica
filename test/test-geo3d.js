// node test/test-geo3d.js — casos resueltos a mano
const G = require("../src/3d/geo3d.js"), A = require("assert");
let n = 0; const t = (name, f) => { f(); n++; console.log("ok ", name); };
const cerca = (a, b, e = 1e-6, m) => A.ok(Math.abs(a - b) <= e, `${m || ""} ${a} ≠ ${b} (±${e})`);
const rum = (r) => { const v = parseFloat(r); return isFinite(v) ? v : null; };
const U = (thickness, o = {}) => ({ uid: "u" + Math.random(), thickness, ...o });
const E30 = { rumbo: "0", manteo: "30", dirBuz: "derecha" };          // mantea 30° al este

t("marco: 1° de latitud y longitud a 33°S", () => {
  // GRS80: 1° lat ≈ 110 909 m; 1° lon ≈ 93 455 m a 33°
  const m = G.marco(-33, -70); cerca(m.my, 110904, 15); cerca(m.mx, 93453, 15);
});
t("altura y contactos por uid", () => {
  const u = [U(2), U(3), U(5)];
  A.deepStrictEqual(G.contactos(u).map((c) => c.h), [0, 2, 5, 10]);
  cerca(G.altura(u, { uid: u[1].uid, lado: "techo" }), 5);
  A.strictEqual(G.altura(u, { uid: "borrada", lado: "base" }), null);
  A.strictEqual(G.altura([u[1], u[0], u[2]], { uid: u[1].uid, lado: "base" }), 0);   // reordenada: sigue a su unidad
});
t("cruces", () => {
  const a = { id: "a", units: [U(1), U(1), U(1)] }, b = { id: "b", units: [U(1), U(1), U(1)] };
  const r = (k, i) => ({ uid: k.units[i].uid, lado: "base" });
  const c1 = { refs: { a: r(a, 1), b: r(b, 2) } }, c2 = { refs: { a: r(a, 2), b: r(b, 1) } }, c3 = { refs: { a: r(a, 2), b: r(b, 2) } };
  A.strictEqual(G.cruces([c1, c2], [a, b]).length, 1); A.strictEqual(G.cruces([c1, c3], [a, b]).length, 0);
});
t("orden de O a E sobre el eje principal", () => {
  const r = G.ordenar([{ id: "e", x: 300, y: 10 }, { id: "o", x: 0, y: 0 }, { id: "m", x: 100, y: 0 }]);
  A.deepStrictEqual(r.map((q) => q.id), ["o", "m", "e"]); cerca(r[2].s, 300, 1);
  A.deepStrictEqual(G.ordenar([{ id: "n", x: 0, y: 50 }, { id: "s", x: 0, y: 0 }]).map((q) => q.id), ["s", "n"]);
});
t("altura del plano: 100 m al este, 30° al este, misma cota → 50 m", () => {
  // e = dh·sen(30°) = 50 m: el plano que aflora 100 m manteo abajo pasa 50 m sobre la base
  cerca(G.alturaDelPlano({ p: [100, 0, 0], dip: 30, dir: 90 }, [0, 0, 0]), 50);
  cerca(G.alturaDelPlano({ p: [0, 0, 20], dip: 0, dir: 0 }, [500, 9, 0]), 20);
  cerca(G.alturaDelPlano({ p: [0, 100, 0], dip: 30, dir: 90 }, [0, 0, 0]), 0);      // por rumbo
});
t("ajuste por tres puntos y puntos alineados", () => {
  // z = −x·tan(30°)
  const k = Math.tan(Math.PI / 6), r = G.ajustar([[0, 0, 0], [100, 0, -100 * k], [0, 100, 0]]);
  cerca(r.dip, 30, 1e-6); cerca(r.dir, 90, 1e-6); cerca(r.rms, 0, 1e-6); A.ok(!r.alineados);
  A.ok(G.ajustar([[0, 0, 0], [100, 1, 0], [200, 0, 0]]).alineados);
  // 4 puntos con dispersión de 100 m y error de 10 m: atan(10 / (2·100)) = 2,86°
  cerca(G.errorAjuste({ n: 4, disp: 100, rms: 1 }, 10), 2.862, 1e-3);
  cerca(G.angulo({ dip: 30, dir: 90 }, { dip: 10, dir: 270 }), 40, 1e-6);
});
const grilla = (f, w = 1000, k = 101) => { const z = []; for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) z.push(f((i / (k - 1) - 0.5) * w, (0.5 - j / (k - 1)) * w)); return { z, nx: k, ny: k, w, h: w }; };
t("traza: capa horizontal = curva de nivel; vertical = recta", () => {
  const g = grilla((x, y) => 0.4 * x + 0.1 * y);
  for (const s of G.traza({ p: [0, 0, 33], dip: 0, dir: 0 }, g)) for (const p of s) cerca(p[2], 33, 1e-3);
  const v = G.traza({ p: [12, 0, 0], dip: 90, dir: 90 }, g);
  A.ok(v.length >= 100); for (const s of v) for (const p of s) cerca(p[0], 12, 1e-3);
});
t("traza: regla de las V en un valle que baja al este", () => {
  // valle con eje E-O (y = 0), fondo z = −0,1x y laderas 0,5|y|
  const g = grilla((x, y) => -0.1 * x + 0.5 * Math.abs(y));
  const x0 = (pl) => { const p = G.traza(pl, g).flat(); const c = p.filter((q) => Math.abs(q[1]) < 1e-6)[0][0], l = p.filter((q) => Math.abs(Math.abs(q[1]) - 100) < 1e-6)[0][0]; return c - l; };
  // manteo 30° aguas abajo: −0,1x + 0,5|y| = −0,5774x → x = −1,0475|y| → en el fondo la traza está más al este: V aguas abajo
  cerca(x0({ p: [0, 0, 0], dip: 30, dir: 90 }), 104.75, 0.6);
  // manteo 30° aguas arriba: x = 0,7381|y| → V aguas arriba
  cerca(x0({ p: [0, 0, 0], dip: 30, dir: 270 }), -73.81, 0.6);
});
const lad = (units, f, techo, extra) => G.ladera(units, { base: [0, 0], techo, zEn: (x, y) => f(x, y), rumboDe: rum, paso: 5, ...extra });
t("ladera: capas horizontales en pendiente de 45°", () => {
  const h = { rumbo: "0", manteo: "0" }, r = lad([U(20, h), U(30, h), U(50, h)], (x) => x, [100, 0]);
  A.strictEqual(r.metodo, "manteo"); cerca(r.cierre.dif, 0, 1e-6);
  [0, 20, 50, 100].forEach((x, i) => cerca(r.contactos[i].x, x, 1e-4));
});
t("ladera: terreno plano, manteo 30° E → x = h / sen 30°", () => {
  const r = lad([U(10, E30), U(40, E30)], () => 0, [100, 0]);
  A.strictEqual(r.metodo, "manteo"); cerca(r.contactos[1].x, 20, 1e-3); cerca(r.cierre.calculado, 50, 1e-6);
});
t("ladera a favor del manteo (10° E) y en contra (sube 10° E)", () => {
  const k = Math.tan(10 * G.R), L = 100;
  // e = L·(sen30 − tan10·cos30) y e = L·(sen30 + tan10·cos30)
  const e1 = L * (0.5 - k * Math.cos(Math.PI / 6)), e2 = L * (0.5 + k * Math.cos(Math.PI / 6));
  const a = lad([U(e1 / 4, E30), U(3 * e1 / 4, E30)], (x) => -k * x, [L, 0]), b = lad([U(e2 / 2, E30), U(e2 / 2, E30)], (x) => k * x, [L, 0]);
  cerca(a.contactos[1].x, 25, 1e-3); cerca(a.cierre.dif, 0, 1e-6); cerca(b.contactos[1].x, 50, 1e-3); cerca(b.cierre.dif, 0, 1e-6);
});
t("ladera: error de cierre se informa y se reparte", () => {
  const r = lad([U(20, E30), U(20, E30)], () => 0, [100, 0]);            // la columna mide 40; el terreno da 50
  cerca(r.cierre.dif, 10, 1e-6); cerca(r.contactos[1].x, 50, 0.01); cerca(r.contactos[2].x, 100);
});
t("ladera: manteo que cambia entre unidades", () => {
  // 100 m planos a 30° (50 m) y luego 100 m a 90° (100 m)
  const r = lad([U(50, E30), U(100, { ...E30, manteo: "90" })], () => 0, [200, 0]);
  cerca(r.contactos[1].x, 100, 0.05); cerca(r.cierre.dif, 0, 0.05);
});
t("ladera: sentido de manteo incompatible → proporcional con aviso", () => {
  const r = lad([U(10, { ...E30, dirBuz: "izquierda" }), U(30, E30.x)], () => 0, [100, 0]);
  A.strictEqual(r.metodo, "proporcional"); cerca(r.contactos[1].x, 25); A.strictEqual(r.avisos.length, 1);
});
t("ladera: sin manteos → proporcional sin aviso; sin techo → null", () => {
  const r = lad([U(10), U(30)], () => 0, [100, 0]);
  A.strictEqual(r.metodo, "proporcional"); A.strictEqual(r.avisos.length, 0); A.strictEqual(r.cierre.dif, undefined);
  A.strictEqual(lad([U(10)], () => 0, null), null);
});
t("ladera: medidas de terreno, con descalce repartido", () => {
  const m = (thickness, dh, az) => U(thickness, { ...E30, dh, azTraza: az, deltaH: "0" });
  const r = lad([m(10, "20", "90"), m(40, "80", "90")], () => 0, [105, 0]);
  A.strictEqual(r.metodo, "medidas"); cerca(r.cierre.descalce, 5, 1e-9); cerca(r.contactos[1].x, 21, 1e-9); cerca(r.contactos[2].x, 105, 1e-9);
  cerca(lad([m(10, "20", "90")], () => 0, null).contactos[1].x, 20, 1e-9);
  cerca(lad([m(10, "20", "270")], () => 0, null).contactos[1].x, 20, 1e-9);   // anotado de techo a base: se invierte
  A.notStrictEqual(lad([m(10, "20", "90")], () => 0, [100, 0]).metodo, "medidas");
});
t("avance: ladera más empinada que las capas (cae al mismo lado) → el techo está cuesta arriba", () => {
  // 30° E, terreno cae 45° E: subiendo hacia el oeste se gana espesor: 10·cos30 − 10·sen30 = 3,66 m
  const v = G.avance({ dh: "10", azTraza: "270", deltaH: "10", signChoice: "neg" }, { dip: 30, dir: 90 });
  cerca(v[0], -10, 1e-9);
});
console.log(n + " pruebas correctas");
