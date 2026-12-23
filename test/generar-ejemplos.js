// Genera columnas SINTÉTICAS para probar (no son datos de terreno). node test/generar-ejemplos.js
const fs = require("fs"), path = require("path");
const u = (o) => ({ thicknessMode: "manual", contactBottom: "sharp", grainSize: "ms", lithoId: "sandstone", rumbo: "0", manteo: "30", dirBuz: "derecha", ...o });
const meta = (o) => ({ project: "PRUEBA SINTÉTICA", locality: "", author: "", date: "", datum: "WGS84", utmZone: "19", utmHemi: "S", ...o });
const completa = {
  app: "columna-estratigrafica", version: 3, meta: meta({ locality: "Prueba dibujo", utmE: "402000", utmN: "6280000", utmE2: "402500", utmN2: "6280050", elevation: "1800" }),
  units: [
    u({ thickness: 12, lithoId: "conglomerate", grainSize: "cobble", age: "Mioceno", formation: "Fm. A" }),
    u({ thickness: 8, lithoId: "sandstone", lithoId2: "siltstone", lithoRatio: 0.6, contactBottom: "erosive", structSymbols: ["graded_normal", "hcs"], age: "Mioceno", formation: "Fm. A" }),
    u({ thickness: 5, lithoId: "covered", contactBottom: "gradational" }),
    u({ thickness: 9, lithoId: "sandstone", lithoId2: "siltstone", interpLi1MinCm: "20", interpLi1MaxCm: "60", interpLi2MinCm: "5", interpLi2MaxCm: "10", beddingTrend: "thinning", formation: "Fm. B" }),
    u({ thickness: 4, lithoId: "siltstone", grainSize: "silt", modTecho: { type: "paleosuelo", cm: 40, notes: "" }, modMuro: { type: "nodulos", cm: 30, notes: "" }, bioturbIndex: 4, traceIchnos: ["skolithos"], structures: "Laminación", notes: "nota" }),
    u({ thickness: 1.5, lithoId: "coal", contactBottom: "unconformity", environment: "Deltaico" }),
    u({ thickness: 20, lithoId: "andesite", grainSize: "coherent", contactBottom: "erosive", structSymbols: ["graded_reverse"] }),
  ],
  samples: [{ height: 3, code: "M-1", type: "geoquimica" }, { height: 30, code: "M-2", type: "otra" }],
};
fs.writeFileSync(path.join(__dirname, "datos/dibujo.col.json"), JSON.stringify(completa, null, 1));
