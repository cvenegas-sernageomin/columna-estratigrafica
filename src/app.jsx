// Browser build: React llega como global (vendor/react.*). Sin bundler.
const { useState, useMemo, useRef, useEffect } = React;

// ═══════════════════════════════════════════════════════════════
// THEME — Warm geological field-notebook palette
// ═══════════════════════════════════════════════════════════════
const T = {
  pageBg:    "#E5D8BD",
  panel:     "#F4ECD8",
  panelAlt:  "#EBE0C2",
  card:      "#FCF7E8",
  cardEdge:  "#C9B894",
  border:    "#B8A480",
  borderDk:  "#8B6B40",
  hdrBg:     "#3A2818",
  hdrFg:     "#F5E8CC",
  text:      "#2A1F12",
  text2:     "#5C4A33",
  text3:     "#6F5A3E",
  ink:       "#1F1610",
  green:     "#2D5F4E",
  rust:      "#A8553C",
  rustDk:    "#8F4230",
  indigo:    "#2C5577",
  gold:      "#A87C2A",
  danger:    "#8B2818",
  inputBg:   "#FFFCF2",
  inputBd:   "#B8A480",
};

const SERIF = '"Iowan Old Style", "Palatino Linotype", Georgia, serif';
const MONO  = '"SF Mono", "Roboto Mono", Menlo, Consolas, monospace';
const SANS  = "system-ui, -apple-system, sans-serif";

// ═══════════════════════════════════════════════════════════════
// LAYOUT
// ═══════════════════════════════════════════════════════════════
const MT = 150;              // alto del encabezado, sobre el techo de la columna
// Escala vertical dinámica (px por metro). FIT_TARGET = alto útil aprox. de la
// columna para que entre en una hoja Carta; se clampa entre MIN y MAX.
const SPX_MIN = 2.5, SPX_MAX = 80, FIT_TARGET = 780;
const AGW = 34, FMW = 34;     // pistas Edad y Formación / Miembro
const SAW = 58;               // pista de muestras
const CX  = 200, CW  = 140;   // columna litológica (posición fija; ver pistas())
const NAPW = 70;               // sondaje: espacio para el rótulo del nivel de agua
const GRW = 64;               // barra de granulometría: 100 % = todo el ancho
const STW = 40, BTW = 20, ITW = 34;   // estructuras, bioturbación (BI 0–6), icnofósiles
const TXW = 440;              // ancho del texto (y las fotos) al costado
const PHW = 80, PHH = 60;

// ═══════════════════════════════════════════════════════════════
// LITHOLOGY CATALOGUE  [id, name, pattern, defaultGrain, group]
// ═══════════════════════════════════════════════════════════════
const LITH = [
  // ── Sedimentarias clásticas ──
  ["conglomerate", "Conglomerado",            "p-congl",   "cobble", "Sedimentarias clásticas"],
  ["breccia",      "Brecha sedimentaria",     "p-brecc",   "cobble", "Sedimentarias clásticas"],
  ["sandstone",    "Arenisca masiva",         "p-sand",    "ms",     "Sedimentarias clásticas"],
  ["calc_sandstone","Arenisca calcárea",       "p-calcsand","ms",     "Sedimentarias clásticas"],
  ["greywacke",    "Grauvaca",                "p-greyw",   "cs",     "Sedimentarias clásticas"],
  ["siltstone",    "Limolita",                "p-silt",    "silt",   "Sedimentarias clásticas"],
  ["shale",        "Pelita / Lutita",         "p-shale",   "clay",   "Sedimentarias clásticas"],
  // ── Carbonatos y químicas ──
  ["limestone",    "Caliza",                  "p-lime",    "ms",     "Carbonatos y químicas"],
  ["nodular_lime", "Caliza nodular",          "p-nlime",   "silt",   "Carbonatos y químicas"],
  ["dolostone",    "Dolomita",                "p-dolo",    "ms",     "Carbonatos y químicas"],
  ["chert",        "Chert / Ftanita",         "p-chert",   "clay",   "Carbonatos y químicas"],
  ["gypsum",       "Yeso / Evaporita",        "p-gyps",    "clay",   "Carbonatos y químicas"],
  ["coal",         "Carbón",                  "p-coal",    "clay",   "Carbonatos y químicas"],
  ["sandy_lime",   "Caliza arenosa",          "p-sandylm", "ms",     "Carbonatos y químicas"],
  ["oolitic_lime", "Caliza oolítica",       "p-oolitlm", "ms",     "Carbonatos y químicas"],
  ["chalk",        "Creta / Chalk",           "p-chalk",   "clay",   "Carbonatos y químicas"],
  ["marl",         "Marga",                   "p-marl",    "silt",   "Carbonatos y químicas"],
  // ── Volcánicas — lavas y coladas ──
  ["basalt",       "Lava basáltica",          "p-bslt",    "coherent", "Volcánicas — lavas y coladas"],
  ["andesite",     "Lava andesítica",         "p-andes",   "coherent", "Volcánicas — lavas y coladas"],
  ["dacite",       "Lava dacítica",           "p-dacit",   "coherent", "Volcánicas — lavas y coladas"],
  ["rhyolite",     "Lava riolítica",          "p-rhyo",    "coherent", "Volcánicas — lavas y coladas"],
  ["pillow_lava",  "Lava almohadillada",      "p-pillow",  "coherent", "Volcánicas — lavas y coladas"],
  ["autobreccia",  "Autobrecha de lava",      "p-autobr",  "cobble",   "Volcánicas — lavas y coladas"],
  // ── Tefras — depósitos piroclásticos no litificados ──
  ["tefra_bloques",         "Tefra de bloques",              "p-tefblk",  "cobble",  "Tefras (piroclásticos no litificados)"],
  ["tefra_bombas",          "Tefra de bombas",               "p-tefbmb",  "cobble",  "Tefras (piroclásticos no litificados)"],
  ["tefra_bloques_lapilli", "Tefra de bloques y lapilli",    "p-tefblk",  "cobble",  "Tefras (piroclásticos no litificados)"],
  ["tefra_bombas_lapilli",  "Tefra de bombas y lapilli",     "p-tefbmb",  "cobble",  "Tefras (piroclásticos no litificados)"],
  ["tefra_bloques_ceniza",  "Tefra de bloques y ceniza",     "p-tefblk",  "cobble",  "Tefras (piroclásticos no litificados)"],
  ["tefra_bombas_ceniza",   "Tefra de bombas y ceniza",      "p-tefbmb",  "cobble",  "Tefras (piroclásticos no litificados)"],
  ["tefra_lapilli_bloques", "Tefra de lapilli y bloques",    "p-teflap",  "granule", "Tefras (piroclásticos no litificados)"],
  ["tefra_lapilli_bombas",  "Tefra de lapilli y bombas",     "p-teflap",  "granule", "Tefras (piroclásticos no litificados)"],
  ["tefra_ceniza_bloques",  "Tefra de ceniza y bloques",     "p-tefcen",  "silt",    "Tefras (piroclásticos no litificados)"],
  ["tefra_ceniza_bombas",   "Tefra de ceniza y bombas",      "p-tefcen",  "silt",    "Tefras (piroclásticos no litificados)"],
  ["lapilli_tefra",         "Lapilli",                       "p-teflap",  "granule", "Tefras (piroclásticos no litificados)"],
  ["tefra_lapilli_ceniza",  "Tefra de lapilli y ceniza",     "p-teflap",  "granule", "Tefras (piroclásticos no litificados)"],
  ["tefra_ceniza_lapilli",  "Tefra de ceniza y lapilli",     "p-tefcen",  "silt",    "Tefras (piroclásticos no litificados)"],
  ["ceniza_tefra",          "Ceniza",                        "p-tefcen",  "silt",    "Tefras (piroclásticos no litificados)"],
  ["tefra_indif",           "Tefra indiferenciada",          "p-teflap",  "granule", "Tefras (piroclásticos no litificados)"],
  // ── Rocas volcánicas piroclásticas — litificados ──
  ["brecha_pirocl",     "Brecha piroclástica",                       "p-vbrecc",   "cobble",  "Rocas volcánicas piroclásticas (litificados)"],
  ["aglomerado",        "Aglomerado",                                "p-agglom",   "cobble",  "Rocas volcánicas piroclásticas (litificados)"],
  ["br_tob_blk_lap",    "Brecha tobácea de bloques y lapilli",       "p-vbrecc",   "cobble",  "Rocas volcánicas piroclásticas (litificados)"],
  ["agl_tob_bmb_lap",   "Aglomerado tobáceo de bombas y lapilli",    "p-agglom",   "cobble",  "Rocas volcánicas piroclásticas (litificados)"],
  ["br_tob_blk_cen",    "Brecha tobácea de bloques y ceniza",        "p-vbrecc",   "cobble",  "Rocas volcánicas piroclásticas (litificados)"],
  ["agl_tob_bmb_cen",   "Aglomerado tobáceo de bombas y ceniza",     "p-agglom",   "cobble",  "Rocas volcánicas piroclásticas (litificados)"],
  ["toba_br_lap_blk",   "Toba brechosa de lapilli y bloques",        "p-lapilli",  "granule", "Rocas volcánicas piroclásticas (litificados)"],
  ["toba_agl_lap_bmb",  "Toba aglomerádica de lapilli y bombas",     "p-lapilli",  "granule", "Rocas volcánicas piroclásticas (litificados)"],
  ["toba_br_cen_blk",   "Toba brechosa de ceniza y bloques",         "p-blocktuff","silt",    "Rocas volcánicas piroclásticas (litificados)"],
  ["toba_agl_cen_bmb",  "Toba aglomerádica de ceniza y bombas",      "p-ashtuff",  "silt",    "Rocas volcánicas piroclásticas (litificados)"],
  ["toba_lapilli",       "Toba de lapilli",                           "p-lapilli",  "granule", "Rocas volcánicas piroclásticas (litificados)"],
  ["toba_lap_cen",       "Toba de lapilli y ceniza",                  "p-lapilli",  "granule", "Rocas volcánicas piroclásticas (litificados)"],
  ["toba_cen_lap",       "Toba de ceniza y lapilli",                  "p-ashtuff",  "silt",    "Rocas volcánicas piroclásticas (litificados)"],
  ["toba_ceniza",        "Toba de ceniza",                            "p-ashtuff",  "silt",    "Rocas volcánicas piroclásticas (litificados)"],
  ["roca_pirocl_indif",  "Roca piroclástica indiferenciada",          "p-lapilli",  "granule", "Rocas volcánicas piroclásticas (litificados)"],
  // ── Tufitas / Volcanosedimentarios (25–75% piroclastos) ──
  ["tuffite",          "Tufita",                  "p-tuffite",  "fs",     "Tufitas / Volcanosedimentarios"],
  ["lapillite",        "Lapillita",               "p-lapillite","granule","Tufitas / Volcanosedimentarios"],
  // ── Depósitos epiclásticos (<25% piroclastos) ──
  ["epiclastic",       "Roca epiclástica (retrabajada)","p-epiclas","ms", "Depósitos epiclásticos"],
  ["epiclastic_breccia","Brecha epiclástica",     "p-epibrecc","cobble","Depósitos epiclásticos"],
  // ── Intrusivas plutónicas (serie QAP Streckeisen, félsica → máfica) ──
  ["afs_granite",  "Álcali-feldespato granito","p-afgran", "coherent", "Intrusivas plutónicas"],
  ["granite",      "Granito",                 "p-gran",    "coherent", "Intrusivas plutónicas"],
  ["granodiorite", "Granodiorita",            "p-grdior",  "coherent", "Intrusivas plutónicas"],
  ["tonalite",     "Tonalita",                "p-tonal",   "coherent", "Intrusivas plutónicas"],
  ["qz_syenite",   "Cuarzosienita",           "p-qsyen",   "coherent", "Intrusivas plutónicas"],
  ["syenite",      "Sienita",                 "p-syen",    "coherent", "Intrusivas plutónicas"],
  ["qz_monzonite", "Cuarzomonzonita",         "p-qmonz",   "coherent", "Intrusivas plutónicas"],
  ["monzonite",    "Monzonita",               "p-monz",    "coherent", "Intrusivas plutónicas"],
  ["monzodiorite", "Monzodiorita",            "p-monzdi",  "coherent", "Intrusivas plutónicas"],
  ["diorite",      "Diorita",                 "p-dior",    "coherent", "Intrusivas plutónicas"],
  ["monzogabbro",  "Monzogabro",              "p-monzgb",  "coherent", "Intrusivas plutónicas"],
  ["gabbro",       "Gabro",                   "p-gabbro",  "coherent", "Intrusivas plutónicas"],
  // ── Intrusivas hipabisales / subvolcánicas (cuerpos menores) ──
  ["porphyry",     "Pórfido",                 "p-porph",   "coherent", "Intrusivas hipabisales / subvolcánicas"],
  ["subvolc_dike", "Dique subvolcánico (and./dac.)","p-svdike","coherent","Intrusivas hipabisales / subvolcánicas"],
  // ── Metamórficas (clasificadas por textura, protolito indefinido) ──
  ["slate",        "Pizarra",                 "p-slate",   "coherent", "Metamórficas (por textura)"],
  ["phyllite",     "Filita",                  "p-phyll",   "coherent", "Metamórficas (por textura)"],
  ["schist",       "Esquisto",                "p-schist",  "coherent", "Metamórficas (por textura)"],
  ["gneiss",       "Gneis",                   "p-gneiss",  "coherent", "Metamórficas (por textura)"],
  ["amphibolite",  "Anfibolita",              "p-amphib",  "coherent", "Metamórficas (por textura)"],
  ["quartzite",    "Cuarcita",                "p-quartzite","coherent","Metamórficas (por textura)"],
  ["marble",       "Mármol",                  "p-marble",  "coherent", "Metamórficas (por textura)"],
  ["hornfels",     "Cornubianita / Hornfels", "p-hornfels","coherent", "Metamórficas (por textura)"],
  ["serpentinite", "Serpentinita",            "p-serpent", "coherent", "Metamórficas (por textura)"],
  // ── Sedimentos siliciclásticos (CDC) ──
  ["clay", "Arcilla", "p-lclay", "clay", "Sedimentos siliciclásticos (CDC)"],
  ["sand", "Arena", "p-lsand", "ms", "Sedimentos siliciclásticos (CDC)"],
  ["mud", "Fango", "p-lmud", "silt", "Sedimentos siliciclásticos (CDC)"],
  ["gravel", "Grava", "p-gravel", "cobble", "Sedimentos siliciclásticos (CDC)"],
  ["silt", "Limo", "p-lsilt", "silt", "Sedimentos siliciclásticos (CDC)"],
  ["boulders", "Sedimento megaclástico", "p-boulders", "cobble", "Sedimentos siliciclásticos (CDC)"],
  ["gb_sed_det_54", "Sedimento siliciclástico indiferenciado", "p-lindif", "ms", "Sedimentos siliciclásticos (CDC)"],
  // ── Volcanosedimentos (CDC) ──
  ["gb_sed_vsed_01", "Arcilla volcanosedimentaria", "p-nc-v-c", "clay", "Volcanosedimentos (CDC)"],
  ["gb_sed_vsed_11", "Arena volcanosedimentaria", "p-nc-v-a", "ms", "Volcanosedimentos (CDC)"],
  ["gb_sed_vsed_23", "Fango volcanosedimentario", "p-nc-v-f", "silt", "Volcanosedimentos (CDC)"],
  ["gb_sed_vsed_28", "Grava volcanosedimentaria", "p-nc-v-g", "cobble", "Volcanosedimentos (CDC)"],
  ["gb_sed_vsed_36", "Limo volcanosedimentario", "p-nc-v-l", "silt", "Volcanosedimentos (CDC)"],
  ["gb_sed_vsed_46", "Volcanosedimento megaclástico", "p-nc-v-b", "cobble", "Volcanosedimentos (CDC)"],
  ["gb_sed_vsed_54", "Depósito volcanosedimentario indiferenciado", "p-nc-v-i", "ms", "Volcanosedimentos (CDC)"],
  // ── Sedimentos de carbonato (CDC) ──
  ["gb_sed_carb_01", "Calcarena", "p-nc-c-a", "ms", "Sedimentos de carbonato (CDC)"],
  ["gb_sed_carb_02", "Calcifango", "p-nc-c-f", "silt", "Sedimentos de carbonato (CDC)"],
  ["gb_sed_carb_03", "Calcigrava", "p-nc-c-g", "cobble", "Sedimentos de carbonato (CDC)"],
  ["gb_sed_carb_04", "Calcilimo", "p-nc-c-l", "silt", "Sedimentos de carbonato (CDC)"],
  ["gb_sed_carb_11", "Sedimento de carbonato indiferenciado", "p-nc-c-i", "ms", "Sedimentos de carbonato (CDC)"],
  // ── Sedimentos salinos no carbonatados (CDC) ──
  ["gb_sed_sal_01", "Arena de anhidrita", "p-nc-s-a", "ms", "Sedimentos salinos no carbonatados (CDC)"],
  ["gb_sed_sal_02", "Arena de halita", "p-nc-s-a", "ms", "Sedimentos salinos no carbonatados (CDC)"],
  ["gb_sed_sal_03", "Arena de sulfato", "p-nc-s-a", "ms", "Sedimentos salinos no carbonatados (CDC)"],
  ["gb_sed_sal_04", "Arena de yeso", "p-nc-s-a", "ms", "Sedimentos salinos no carbonatados (CDC)"],
  ["gb_sed_sal_07", "Grava de halita", "p-nc-s-g", "cobble", "Sedimentos salinos no carbonatados (CDC)"],
  ["gb_sed_sal_08", "Grava de sulfato", "p-nc-s-g", "cobble", "Sedimentos salinos no carbonatados (CDC)"],
  ["gb_sed_sal_09", "Grava de yeso", "p-nc-s-g", "cobble", "Sedimentos salinos no carbonatados (CDC)"],
  ["gb_sed_sal_10", "Limo de sulfato", "p-nc-s-l", "silt", "Sedimentos salinos no carbonatados (CDC)"],
  ["gb_sed_sal_11", "Sedimento salino indiferenciado", "p-nc-s-i", "ms", "Sedimentos salinos no carbonatados (CDC)"],
  // ── Sedimentos de fosfato (CDC) ──
  ["gb_sed_fosf_01", "Arena de fosfato", "p-nc-p-a", "ms", "Sedimentos de fosfato (CDC)"],
  ["gb_sed_fosf_02", "Fango de fosfato", "p-nc-p-f", "silt", "Sedimentos de fosfato (CDC)"],
  ["gb_sed_fosf_03", "Grava de fosfato", "p-nc-p-g", "cobble", "Sedimentos de fosfato (CDC)"],
  ["gb_sed_fosf_04", "Guano blanco", "p-nc-p-a", "ms", "Sedimentos de fosfato (CDC)"],
  ["gb_sed_fosf_05", "Guano indiferenciado", "p-nc-p-i", "ms", "Sedimentos de fosfato (CDC)"],
  ["gb_sed_fosf_06", "Guano rojo", "p-nc-p-a", "ms", "Sedimentos de fosfato (CDC)"],
  ["gb_sed_fosf_07", "Limo de fosfato", "p-nc-p-l", "silt", "Sedimentos de fosfato (CDC)"],
  ["gb_sed_fosf_14", "Sedimento de fosfato indiferenciado", "p-nc-p-i", "ms", "Sedimentos de fosfato (CDC)"],
  // ── Sedimentos ricos en materia orgánica (CDC) ──
  ["gb_sed_org_01", "Coorongita", "p-nc-o-o", "clay", "Sedimentos ricos en materia orgánica (CDC)"],
  ["gb_sed_org_02", "Sapropel", "p-nc-o-o", "clay", "Sedimentos ricos en materia orgánica (CDC)"],
  ["gb_sed_org_03", "Turba", "p-nc-o-o", "clay", "Sedimentos ricos en materia orgánica (CDC)"],
  ["gb_sed_org_05", "Turba negra", "p-nc-o-o", "clay", "Sedimentos ricos en materia orgánica (CDC)"],
  ["gb_sed_org_07", "Turba rubia", "p-nc-o-o", "clay", "Sedimentos ricos en materia orgánica (CDC)"],
  ["gb_sed_org_09", "Sedimento orgánico indiferenciado", "p-nc-o-i", "ms", "Sedimentos ricos en materia orgánica (CDC)"],
  // ── Sedimentos silíceos no clásticos (CDC) ──
  ["gb_sed_sil_01", "Fango de diatomeas", "p-nc-x-f", "silt", "Sedimentos silíceos no clásticos (CDC)"],
  ["gb_sed_sil_02", "Fango de espículas", "p-nc-x-f", "silt", "Sedimentos silíceos no clásticos (CDC)"],
  ["gb_sed_sil_03", "Fango de radiolarios", "p-nc-x-f", "silt", "Sedimentos silíceos no clásticos (CDC)"],
  ["gb_sed_sil_04", "Sedimento silíceo indiferenciado", "p-nc-x-i", "ms", "Sedimentos silíceos no clásticos (CDC)"],
  // ── Sedimentos mixtos (CDC) ──
  ["gb_sed_mix_01", "Sedimento margoso", "p-nc-m-i", "ms", "Sedimentos mixtos (CDC)"],
  ["gb_sed_mix_02", "Sedimento mixto indiferenciado", "p-nc-m-i", "ms", "Sedimentos mixtos (CDC)"],
  // ── Sedimentos de composición indeterminada (CDC) ──
  ["gb_sed_ind_01", "Sedimento clástico de composición indeterminada", "p-nc-i-i", "ms", "Sedimentos de composición indeterminada (CDC)"],
  ["gb_sed_ind_02", "Sedimento de composición indeterminada", "p-nc-i-i", "ms", "Sedimentos de composición indeterminada (CDC)"],
  // ── Fuera de la norma CDC ──
  ["fill", "Relleno antrópico", "p-fill", "cs", "Depósitos antrópicos"],
  // ── Roca reconocida, sin tipo determinado (v5.11) ──
  ["rock_undiff", "Roca sin diferenciar", "p-rockund", "coherent", "Roca sin diferenciar"],
  // ── Cubierto / sin afloramiento ──
  ["covered",      "Tapado / cubierto (sin afloramiento)", "p-covered", "coherent", "Cubierto / sin afloramiento"],
];

const LITH_GROUPS = [...new Set(LITH.map(l => l[4]))];
// Precomputado: litologías por grupo (LITH es constante; evita filtrar en cada render)
const LITH_BY_GROUP = new Map(LITH_GROUPS.map(g => [g, LITH.filter(l => l[4] === g)]));

// Catálogo de modificadores de zona (techo / muro de una unidad)
// [id, nombre, patternId]
const MOD_TYPES = [
  ["paleosuelo",     "Paleosuelo",               "mod-paleosuelo"],
  ["trazas",         "Trazas fósiles",            "mod-trazas"],
  ["bioturbacion",   "Bioturbación",              "mod-bioturbacion"],
  ["oxidacion",      "Oxidación / hematita",      "mod-oxidacion"],
  ["cemento_calc",   "Cemento calcáreo",          "mod-cemento-calc"],
  ["silicificacion", "Silicificación",            "mod-silice"],
  ["nodulos",        "Nódulos / concreciones",    "mod-nodulos"],
  ["materia_org",    "Materia orgánica / carbón", "mod-carbon"],
];

// Backward-compat aliases for older CSV files
const LITHO_ALIAS = {
  tuff: "toba_ceniza", ash_tuff: "toba_ceniza", lapilli_tuff: "toba_lapilli",
  block_tuff: "brecha_pirocl", ignimbrite: "toba_ceniza",
  agglomerate: "aglomerado", volc_breccia: "brecha_pirocl",
  volcanic_breccia: "brecha_pirocl",
  // retirados en v4.3: la estructura se registra en el campo structSymbols
  xbedded_sand: "sandstone", ripple_sand: "sandstone",
};

// ═══════════════════════════════════════════════════════════════
// GRAIN SIZE  [id, label, widthRatio]
// ═══════════════════════════════════════════════════════════════
const GRAIN = [
  ["clay",     "Arcilla / ceniza muy fina",         0.10],
  ["silt",     "Limo / ceniza fina",                0.22],
  ["vfs",      "Arena muy fina",                    0.34],
  ["fs",       "Arena fina / ceniza gruesa",        0.46],
  ["ms",       "Arena media",                       0.57],
  ["cs",       "Arena gruesa",                      0.68],
  ["vcs",      "Arena muy gruesa",                  0.79],
  ["granule",  "Gránulo / lapilli (2–64 mm)",       0.87],
  ["cobble",   "Grava / bloque / bomba (>64 mm)",   1.00],
  ["coherent", "Roca coherente (lava / intrusivo)", 0.90],
];

// Rótulos del eje granulométrico (escala de Wentworth)
const GRAIN_EJE = {
  clay: "arcilla", silt: "limo", vfs: "muy fina", fs: "fina", ms: "media",
  cs: "gruesa", vcs: "muy gruesa", granule: "gránulo", cobble: "grava",
};

// Paleta Munsell — chips comunes en rocas/sedimentos  [notación, nombre, hex aprox.]
const MUNSELL = [
  ["N8",      "gris muy claro",        "#D2D2D0"],
  ["N7",      "gris claro",            "#B7B7B4"],
  ["N6",      "gris medio",            "#969693"],
  ["N5",      "gris",                  "#787875"],
  ["N4",      "gris oscuro",           "#5C5C59"],
  ["N3",      "gris muy oscuro",       "#403F3D"],
  ["N2",      "negro grisáceo",        "#2A2927"],
  ["5Y 8/1",  "gris amarillento cl.",  "#DCD8C2"],
  ["5Y 6/1",  "gris claro oliva",      "#A8A593"],
  ["5Y 4/1",  "gris oliva oscuro",     "#6E6C5C"],
  ["5Y 6/4",  "oliva pálido",          "#9C9460"],
  ["5GY 4/1", "gris verdoso oscuro",   "#5E665C"],
  ["10Y 5/2", "gris verdoso",          "#7C8478"],
  ["5GY 6/1", "gris verde claro",      "#9CA298"],
  ["10YR 8/2","marrón muy pálido",     "#E0D2B4"],
  ["10YR 6/4","marrón amarillento",    "#B89A66"],
  ["10YR 5/3","marrón",                "#9A7C54"],
  ["10YR 4/2","marrón grisáceo osc.",  "#6E6048"],
  ["7.5YR 5/4","marrón fuerte",        "#9A6E4A"],
  ["5YR 5/3", "marrón rojizo",         "#9C6E58"],
  ["5YR 4/4", "marrón rojizo osc.",    "#824E38"],
  ["2.5YR 4/6","rojo",                 "#8E3F2E"],
  ["10R 4/6", "rojo oscuro",           "#8A3528"],
  ["10R 3/4", "rojo muy oscuro",       "#5E2E26"],
  ["5YR 6/6", "amarillo rojizo",       "#C8884E"],
  ["10YR 7/6","amarillo parduzco",     "#D6A24E"],
  ["2.5Y 8/4","amarillo pálido",       "#E2CE96"],
  ["5R 4/2",  "rojo grisáceo",         "#7E5450"],
  ["5P 4/2",  "púrpura grisáceo",      "#6A5E6E"],
  ["5B 6/2",  "azul grisáceo",         "#8C9AA0"],
];

const CONTACTS = [
  ["sharp",       "Neto concordante"],
  ["gradational", "Gradacional"     ],
  ["erosive",     "Erosivo"         ],
];
// Retrocompat: mapea valores viejos de contactBottom a IDs actuales
const CONTACT_ALIAS = { "unconformity": "erosive", "angular_unconformity": "erosive" };

const ENV_GROUPS = [
  { label: "Fluvial / continental", envs: [
    "Fluvial – canal braided",
    "Fluvial – canal meandroso",
    "Fluvial – planicie inundación",
    "Fluvial – planicie mareal",
    "Abanico aluvial",
    "Lacustre",
    "Eólico",
    "Glacial / periglacial",
    "Pedogénico / paleosuelo",
  ]},
  { label: "Transicional", envs: [
    "Deltaico – canal distributario",
    "Deltaico – prodelta / plataforma deltaica",
    "Estuarino",
    "Laguna costera",
    "Litoral / shoreface",
  ]},
  { label: "Marino siliciclástico", envs: [
    "Marino somero (plataforma)",
    "Turbidítico",
    "Abanico submarino",
    "Marino profundo / pelágico",
  ]},
  { label: "Carbonático", envs: [
    "Carbonático – lagoon / planicie mareal",
    "Carbonático arrecifal",
    "Carbonático – plataforma",
  ]},
  { label: "Especial", envs: [
    "Evaporítico",
    "Volcánico subaéreo",
    "Volcánico submarino",
  ]},
];
const ENVS = ENV_GROUPS.flatMap(g => g.envs);
const LEGACY_ENV_ALIAS = {
  "Deltaico":                        "Deltaico – canal distributario",
  "Marino profundo":                 "Marino profundo / pelágico",
  "Marino somero":                   "Marino somero (plataforma)",
  "Carbonático arrecifal":           "Carbonático arrecifal",
};

const WEATH = [
  "fresco","ligeramente alterado","moderadamente alterado",
  "muy alterado","completamente alterado",
];

// Normaliza un lithoId aplicando aliases de versiones anteriores.
// Usar en TODA ruta de entrada de datos (CSV y .col.json).
const normalizeLithoId = id => {
  const k = String(id || "").trim();
  return LITHO_ALIAS[k] || k;
};
const findL = id => LITH.find(l => l[0] === id) ?? LITH[2];
const findG = id => GRAIN.find(g => g[0] === id) ?? GRAIN[4];

// Tabs del panel de edición (orden = orden visual, izquierda a derecha)
const PANEL_TABS = [
  ["meta", "⌖ Ubicación"], ["units", "✚ Unidades"],
  ["thickness", "📐 Espesor"], ["samples", "🧪 Muestras"],
];

// Calcula espesor real Badgley/Ragan a partir de los campos de una unidad.
// Devuelve null si faltan datos.
function unitGeometry(u) {
  const rumboAz = parseRumbo(u.rumbo);
  if (rumboAz == null) return null;
  return realThicknessBadgley({
    rumboAz, dirBuz: u.dirBuz || "derecha", manteo: u.manteo,
    azTraza: u.azTraza, dh: u.dh, deltaH: u.deltaH,
    signChoice: u.signChoice || "neg",
  });
}

// ═══════════════════════════════════════════════════════════════
// SEDIMENTARY STRUCTURES — librería de símbolos  [id, label, group]
// ═══════════════════════════════════════════════════════════════
const STRUCTS = [
  // ── Estratificación interna ──
  ["planar_lam",     "Laminación paralela",              "Estratificación"],
  ["parting_lin",    "Lineación de partición",            "Estratificación"],
  ["cross_bed",      "Est. cruzada planar (tabular)",     "Estratificación"],
  ["trough_xbed",    "Est. cruzada en artesa (trough)",   "Estratificación"],
  ["herringbone",    "Est. cruzada espiga (herringbone)", "Estratificación"],
  ["hcs",            "HCS – Hummocky cross-strat.",       "Estratificación"],
  ["massive",        "Capa masiva (sin estructura)",      "Estratificación"],
  // ── Ondulitas ──
  ["current_ripple", "Ondulitas de corriente",            "Ondulitas"],
  ["wave_ripple",    "Ondulitas de oleaje",               "Ondulitas"],
  ["climbing_ripple","Ripples escalantes (climbing)",     "Ondulitas"],
  // ── Heterolítica ──
  ["flaser",         "Estratificación flaser",            "Heterolítica"],
  ["wavy_bed",       "Estratificación ondulada (wavy)",   "Heterolítica"],
  ["lenticular",     "Estratificación lenticular",        "Heterolítica"],
  // ── Gradación ──
  ["graded_normal",  "Gradación normal",                  "Gradación"],
  ["graded_reverse", "Gradación inversa",                 "Gradación"],
  // ── Sole / base ──
  ["flute_cast",     "Calcos de flujo (flute)",           "Sole / base"],
  ["groove_cast",    "Calcos de surco (groove)",          "Sole / base"],
  ["load_cast",      "Calcos de carga (load)",            "Sole / base"],
  ["scour",          "Base erosiva / scour",              "Sole / base"],
  ["channel",        "Canal (geometría erosiva)",         "Sole / base"],
  // ── Deformación sinsedimentaria ──
  ["convolute",      "Laminación convoluta",              "Deformación sinsed."],
  ["slump",          "Slump / pliegue sinsed.",           "Deformación sinsed."],
  ["flame",          "Estructuras de llama (flame)",      "Deformación sinsed."],
  ["dish_pillar",    "Dish-and-pillar (dewatering)",      "Deformación sinsed."],
  // ── Exposición / diagénesis ──
  ["mudcrack",       "Grietas de desecación",             "Exposición / diagénesis"],
  ["syneresis",      "Grietas de sineresis",              "Exposición / diagénesis"],
  ["nodules",        "Nódulos / concreciones",            "Exposición / diagénesis"],
  // ── Biogénicas ──
  ["bioturbation",   "Bioturbación general",              "Biogénicas"],
  ["vert_burrow",    "Galerías verticales (Skolithos)",   "Biogénicas"],
  ["u_burrow",       "Galería en U (Diplocraterion)",     "Biogénicas"],
  ["rootlets",       "Raíces / rizolitos",                "Biogénicas"],
  ["bioclasts",      "Bioclastos / conchillas",           "Biogénicas"],
  // ── Carbonáticas ──
  ["stromatolite",   "Estromatolitos",                    "Carbonáticas"],
  ["tepee",          "Tepees (carbonático)",               "Carbonáticas"],
  ["hardground",     "Hardground / fondo endurecido",     "Carbonáticas"],
];
const STRUCT_GROUPS = [...new Set(STRUCTS.map(s => s[2]))];
const findS = id => STRUCTS.find(s => s[0] === id);

// ═══════════════════════════════════════════════════════════════
// ICHNOFOSSILS — trazas fósiles e icnofacies  [id, label, group]
// Tucker (2003) §5.6; icnofacies de Seilacher
// ═══════════════════════════════════════════════════════════════
const ICHNO_TYPES = [
  // ── Ichnofacies Skolithos (alta energía, somero-intermareale) ──
  ["skolithos",      "Skolithos",           "Skolithos"],
  ["ophiomorpha",    "Ophiomorpha",         "Skolithos"],
  ["arenicolites",   "Arenicolites",        "Skolithos"],
  ["diplocraterion", "Diplocraterion",      "Skolithos"],
  // ── Ichnofacies Cruziana (moderada, shoreface–plataforma) ──
  ["cruziana",       "Cruziana",            "Cruziana"],
  ["rusophycus",     "Rusophycus",          "Cruziana"],
  ["rhizocorallium", "Rhizocorallium",      "Cruziana"],
  ["asteriacites",   "Asteriacites",        "Cruziana"],
  // ── Ichnofacies Zoophycos (baja energía, plataforma–talud) ──
  ["zoophycos",      "Zoophycos",           "Zoophycos"],
  ["chondrites",     "Chondrites",          "Zoophycos"],
  ["planolites",     "Planolites",          "Zoophycos"],
  // ── Ichnofacies Nereites (cuenca profunda) ──
  ["nereites",       "Nereites",            "Nereites"],
  ["paleodictyon",   "Paleodictyon",        "Nereites"],
  ["cosmorhaphe",    "Cosmorhaphe",         "Nereites"],
  // ── Otros icnofósiles comunes ──
  ["thalassinoides", "Thalassinoides",      "Otros"],
  ["terebellina",    "Terebellina",         "Otros"],
];

const ICHNO_GROUPS = [...new Set(ICHNO_TYPES.map(t => t[2]))];
const findI = id => ICHNO_TYPES.find(t => t[0] === id);

function ichnoGlyphEls(id, k = "ig") {
  const S = "#2A1F12", W = 1.3;
  const ln = (x1,y1,x2,y2,w=W) => <line key={`${k}l${x1}${y1}${x2}${y2}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={S} strokeWidth={w} strokeLinecap="round"/>;
  const pa = (d,w=W) => <path key={`${k}p${d}`} d={d} stroke={S} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round"/>;
  const ci = (cx,cy,r) => <circle key={`${k}c${cx}${cy}`} cx={cx} cy={cy} r={r} fill={S}/>;
  switch (id) {
    case "skolithos":      return [ln(0,-10,0,10,2)];
    case "ophiomorpha":    return [pa("M0,-10 L0,4 Q0,10 -5,10",2),pa("M-8,2 L0,2",0.9),pa("M-8,6 L-2,6",0.9)];
    case "arenicolites":   return [pa("M-7,-8 L-7,5 Q-7,10 0,10 Q7,10 7,5 L7,-8")];
    case "diplocraterion": return [pa("M-7,-8 L-7,5 Q-7,10 0,10 Q7,10 7,5 L7,-8"),ln(-6,0,6,0,0.7),ln(-5,-3,5,-3,0.7),ln(-4,-6,4,-6,0.7)];
    case "cruziana":       return [pa("M-10,0 C-8,-6 8,-6 10,0 C8,6 -8,6 -10,0 Z"),pa("M-7,-2 L-3,0 L-7,2",0.7),pa("M0,-2 L4,0 L0,2",0.7),pa("M7,-2 L10,0 L7,2",0.7)];
    case "rusophycus":     return [pa("M-8,-4 Q0,-8 8,-4 L8,4 Q0,8 -8,4 Z"),pa("M-4,-1 L4,-1",0.7),pa("M-4,2 L4,2",0.7)];
    case "rhizocorallium": return [pa("M-11,-3 L11,-3"),pa("M-11,4 L11,4"),pa("M-11,-3 Q-11,0.5 -11,4"),pa("M11,-3 Q11,0.5 11,4"),ln(-7,-1,7,-1,0.6),ln(-6,1,6,1,0.6)];
    case "asteriacites":   return [pa("M0,-10 L0,0"),pa("M0,0 L9.5,3"),pa("M0,0 L5.9,8"),pa("M0,0 L-5.9,8"),pa("M0,0 L-9.5,3")];
    case "zoophycos":      return [pa("M0,0 C3,-6 9,-4 9,0 C9,6 3,9 0,5 C-4,1 -3,-9 3,-9 C9,-9 11,-2 8,4")];
    case "chondrites":     return [pa("M0,9 L0,2"),pa("M0,2 L-5,-3"),pa("M0,2 L5,-3"),pa("M-5,-3 L-8,-8",0.9),pa("M-5,-3 L-2,-8",0.9),pa("M5,-3 L2,-8",0.9),pa("M5,-3 L8,-8",0.9)];
    case "planolites":     return [pa("M-10,0 Q-5,6 0,0 Q5,-6 10,0")];
    case "nereites":       return [pa("M-10,4 Q-7,-3 -4,4 Q-1,-3 2,4 Q5,-3 8,4"),ci(-7,0.5,1.4),ci(-1,0.5,1.4),ci(5,0.5,1.4)];
    case "paleodictyon":   return [pa("M-9,-5 L0,-10 L9,-5 L9,5 L0,10 L-9,5 Z"),pa("M-9,-5 L9,5"),pa("M9,-5 L-9,5"),pa("M0,-10 L0,10")];
    case "cosmorhaphe":    return [pa("M-10,0 C-8,-7 -2,-7 0,0 C2,7 8,7 10,0 C8,-7 2,-7 0,0 C-2,7 -8,7 -10,0")];
    case "thalassinoides": return [pa("M0,-9 L0,0"),pa("M0,0 L-7,7"),pa("M0,0 L7,7"),ci(0,-9,1.5),ci(-7,7,1.5),ci(7,7,1.5)];
    case "terebellina":    return [pa("M0,-10 C6,-10 10,-5 10,0 C10,6 5,10 0,10 C-5,10 -10,6 -10,0 C-10,-5 -6,-10 0,-10"),ln(-10,0,10,0,0.6)];
    default:               return [ci(0,0,2)];
  }
}

function IchnoIcon({ id, size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="-14 -14 28 28" style={{ display: "block" }}>
      {ichnoGlyphEls(id, id)}
    </svg>
  );
}

// Glifo dibujado en una caja [-12,12]. Devuelve un array de elementos SVG.
function glyphEls(id, k = "g") {
  const S = "#2A1F12", W = 1.3;
  const ln = (x1,y1,x2,y2,w=W) => <line key={`${k}l${x1}${y1}${x2}${y2}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={S} strokeWidth={w} strokeLinecap="round"/>;
  const pa = (d,w=W) => <path key={`${k}p${d}`} d={d} stroke={S} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round"/>;
  const el = (cx,cy,rx,ry) => <ellipse key={`${k}e${cx}${cy}`} cx={cx} cy={cy} rx={rx} ry={ry} fill={S}/>;
  const ci = (cx,cy,r)   => <circle key={`${k}c${cx}${cy}`} cx={cx} cy={cy} r={r} fill={S}/>;
  switch (id) {
    case "planar_lam":     return [ln(-9,-6,9,-6),ln(-9,-2,9,-2),ln(-9,2,9,2),ln(-9,6,9,6)];
    case "cross_bed":      return [pa("M-10,8 L10,8 L10,-8 L-10,-8 Z",1),ln(-10,8,2,-8),ln(-4,8,8,-8),ln(2,8,10,-3)];
    case "trough_xbed":    return [pa("M-11,-6 Q-5,4 1,-6"),pa("M-3,-1 Q3,9 9,-1"),pa("M-7,4 Q0,12 7,4")];
    case "convolute":      return [pa("M-10,0 C-7,-9 -3,9 0,0 C3,-9 7,9 10,0")];
    case "current_ripple": return [pa("M-11,4 L-5,-5 L-1,4 L5,-5 L9,4"),ln(-11,7,9,7,1)];
    case "wave_ripple":    return [pa("M-11,3 Q-7,-6 -3,3 Q1,-6 5,3 Q9,-6 11,3")];
    case "climbing_ripple":return [pa("M-10,7 l4,-7 l4,7"),pa("M-2,3 l4,-7 l4,7"),pa("M6,-1 l4,-7")];
    case "graded_normal":  return [pa("M-8,8 L8,8 L0,-8 Z")];   // base gruesa abajo, vértice arriba
    case "graded_reverse": return [pa("M0,8 L8,-8 L-8,-8 Z")]; // base gruesa arriba, vértice abajo
    case "load_cast":      return [ln(-10,-4,10,-4),pa("M-9,-4 Q-9,7 -4,7 Q1,7 1,-4"),pa("M1,-4 Q1,8 6,8 Q10,8 10,-4")];
    case "flute_cast":     return [pa("M-9,-3 Q-9,6 -4,6 Q0,6 -1,-3"),pa("M2,-3 Q2,7 7,6 Q10,5 9,-3")];
    case "scour":          return [pa("M-11,-4 Q-7,4 -3,-4 Q1,4 5,-4 Q9,4 11,-4")];
    case "channel":        return [pa("M-11,-4 Q-11,8 0,8 Q11,8 11,-4",1.6),ln(-8,2,8,2,0.7)];
    case "mudcrack":       return [ln(0,-9,0,9),pa("M0,-3 l-6,5"),pa("M0,2 l6,4"),pa("M0,0 l-6,-4")];
    case "slump":          return [pa("M-9,6 C-3,6 -6,-6 0,-6 C6,-6 3,6 9,6")];
    case "flaser":         return [ln(-11,6,11,6,1),pa("M-11,6 Q-7,-1 -3,6 Q1,-1 5,6 Q9,-1 11,6"),el(-4,-1,3,1.5),el(5,0,2.5,1.5)];
    case "lenticular":     return [el(-5,-3,5,2),el(4,4,5,2)];
    case "bioturbation":   return [pa("M-6,-9 C-9,-4 -3,-2 -6,3 C-9,7 -3,8 -6,9"),pa("M5,-9 C2,-4 8,-2 5,3 C2,7 8,8 5,9")];
    case "vert_burrow":    return [pa("M-5,-9 L-5,5 Q-5,9 -2,9"),pa("M5,-9 L5,5 Q5,9 2,9")];
    case "u_burrow":       return [pa("M-6,-8 L-6,3 Q-6,9 0,9 Q6,9 6,3 L6,-8")];
    case "rootlets":       return [ln(0,-9,0,9),pa("M0,-2 l-5,4"),pa("M0,2 l5,4"),pa("M0,5 l-4,4")];
    case "bioclasts":      return [pa("M-9,2 Q-4,-9 5,-3 Q9,-1 7,3"),pa("M-9,2 Q-2,5 7,3",1)];
    case "nodules":        return [ci(-4,-2,3.4),ci(5,3,2.6)];
    case "parting_lin":   return [ln(-9,-5,9,-5,1),ln(-7,-2,7,-2,1),ln(-9,1,9,1,1),ln(-7,4,7,4,1)];
    case "herringbone":   return [pa("M-10,8 L0,-2 L10,8",1.4), pa("M-10,-2 L0,8 L10,-2",1.4)];
    case "hcs":           return [pa("M-11,4 Q-7,-5 -3,4 Q1,-5 5,4 Q9,-5 11,4"),pa("M-11,-2 Q-7,7 -3,-2 Q1,7 5,-2 Q9,7 11,-2")];
    case "massive":       return [pa("M-9,-8 L9,-8 L9,8 L-9,8 Z",1),ci(0,0,1.2)];
    case "wavy_bed":      return [pa("M-11,5 Q-7,-1 -3,5 Q1,-1 5,5 Q9,-1 11,5"),ln(-11,1,11,1,0.8),pa("M-11,-3 Q-7,3 -3,-3 Q1,3 5,-3 Q9,3 11,-3")];
    case "groove_cast":   return [ln(-10,-5,10,-5),ln(-10,-1,10,-1),ln(-10,3,10,3),ln(-10,7,10,7)];
    case "flame":         return [pa("M-5,9 C-7,2 -2,-4 0,-9 C2,-4 7,2 5,9"),pa("M-3,9 C-4,4 -1,0 0,-5"),ln(-9,9,9,9,1.2)];
    case "dish_pillar":   return [pa("M-9,2 Q-5,8 0,2 Q5,8 9,2"),ln(0,-8,0,2,1.4)];
    case "syneresis":     return [pa("M-8,-3 l3,3 l-4,5"),pa("M0,-5 l2,6 l-3,4"),pa("M6,-2 l-2,4 l3,4")];
    case "stromatolite":  return [pa("M-9,8 Q-9,-2 0,-8 Q9,-2 9,8"),pa("M-6,8 Q-6,0 0,-5 Q6,0 6,8"),ln(-9,8,9,8,1)];
    case "tepee":         return [pa("M-10,6 L0,-8 L10,6"),pa("M-6,6 L0,-3 L6,6"),ln(-10,6,10,6,1.2)];
    case "hardground":    return [ln(-9,-6,9,-6,2),ci(-6,-2,2),ci(0,-2,2),ci(6,-2,2),ln(-9,4,9,4,0.8)];
    default:               return [ci(0,0,2)];
  }
}
function StructIcon({ id, size = 22 }) {
  return (
    <svg width={size} height={size} viewBox="-14 -14 28 28" style={{ display: "block" }}>
      {glyphEls(id, id)}
    </svg>
  );
}

// ═══════════════════════════════════════════════════════════════
// SAMPLES — tipos de muestra  [id, label, color]
// ═══════════════════════════════════════════════════════════════
const SAMPLE_TYPES = [
  ["geoquimica",     "Geoquímica",            "#2C5577"],
  ["datacion",       "Datación geocron.",     "#8B2818"],
  ["paleomag",       "Paleomagnetismo",       "#6A2E7A"],
  ["petrografia",    "Petrografía / corte",   "#2D5F4E"],
  ["micropaleo",     "Micropaleo / bioestrat.","#A87C2A"],
  ["drx",            "DRX / mineralogía",     "#3A2818"],
  ["sedimentologia", "Sedimentología",        "#A8553C"],
  ["otra",           "Otra",                  "#5C4A33"],
];
const findST = id => SAMPLE_TYPES.find(t => t[0] === id) ?? SAMPLE_TYPES[7];

// Margen reservado a la derecha para que el borde sinuoso quepa incluso cuando
// la granulometría es máxima (ancho completo).
const EDGE_MARGIN = 5;

// Borde derecho "a mano alzada" (baja sinuosidad): camino cerrado de la unidad
// con la arista derecha ondulada suavemente alrededor de xr. Determinista por seed.
const ondaBorde = (y, seed, fscale = 1, ampScale = 1) =>
  1.9 * ampScale * Math.sin(y * 0.13 * fscale + seed * 1.7) + 0.9 * ampScale * Math.sin(y * 0.31 * fscale + seed * 2.21);
function bordeLibre(xr, topY, hpx, seed, fscale = 1, ampScale = 1) {
  // muestreo más denso cuando hay más sinuosidad (fscale alto) → curva suave
  const step = Math.max(2.5, Math.min(5, 9 / fscale));
  const n = Math.max(2, Math.round(hpx / step));
  let d = "";
  for (let i = 0; i <= n; i++) {
    const y = topY + hpx * i / n;
    d += `${i ? " L" : ""}${(xr + ondaBorde(y, seed, fscale, ampScale)).toFixed(1)},${y.toFixed(1)}`;
  }
  return d;
}
const freehandUnitPath = (x0, xr, topY, hpx, seed, fscale, ampScale) =>
  `M${x0},${topY.toFixed(1)} L${bordeLibre(xr, topY, hpx, seed, fscale, ampScale)} L${x0},${(topY + hpx).toFixed(1)} Z`;

// Capas de un paquete intercalado, de base a techo, alternando Li₂ (base) y Li₁.
// Con rangos min–máx cada capa toma un espesor dentro de su rango (secuencia fija,
// no aleatoria: la columna no cambia al redibujar). Si solo una litología tiene
// rango, la otra se deduce de la proporción. Devuelve null si no hay rangos.
// k > 1 = capas ampliadas, porque a la escala de la columna no se distinguirían.
const MIN_CYCLE_PX = 8;
function rangeCm(min, max) {
  const v = [parseFloat(min), parseFloat(max)].filter(x => isFinite(x) && x > 0);
  return v.length ? [Math.min(...v), Math.max(...v)] : null;
}
function interBeds(u, spx) {
  let a = rangeCm(u.interpLi1MinCm, u.interpLi1MaxCm);
  let b = rangeCm(u.interpLi2MinCm, u.interpLi2MaxCm);
  if (!a && !b) return null;
  const r = u.lithoRatio ?? 0.5;
  if (!a) a = Array(2).fill((b[0] + b[1]) / 2 * r / (1 - r));
  if (!b) b = Array(2).fill((a[0] + a[1]) / 2 * (1 - r) / r);
  const hpx = u.thickness * spx;
  const k = Math.max(1, MIN_CYCLE_PX / ((a[0] + a[1] + b[0] + b[1]) / 200 * spx));
  const beds = [];
  for (let n = 0, pos = 0; hpx - pos > 0.01; n++) {
    const isA = n % 2 === 1;
    const [lo, hi] = isA ? a : b;
    // decreciente: de máx en la base a mín en el techo
    const frac = u.beddingTrend === "thinning" ? 1 - pos / hpx : (n * 0.618034 + 0.2) % 1;
    const h = Math.min((lo + (hi - lo) * frac) / 100 * spx * k, hpx - pos);
    beds.push({ isA, bot: pos, h });
    pos += h;
  }
  return { beds, k };
}

// Fusiona unidades consecutivas con el mismo valor de `field` en bandas {val,bot,top}
function bandsOf(units, cumH, field) {
  const out = [];
  units.forEach((u, i) => {
    const val = (u[field] || "").trim();
    const bot = cumH[i], top = cumH[i] + u.thickness;
    const last = out[out.length - 1];
    if (last && last.val === val) last.top = top;
    else out.push({ val, bot, top });
  });
  return out;
}

// ═══════════════════════════════════════════════════════════════
// CONTACT GEOMETRY
// ═══════════════════════════════════════════════════════════════
// Gradacional: línea recta punteada (dasharray en render)
// Erosivo: línea irregular ondulada nítida
const ERO_DY = [-4, 5, -5, 3, -6, 4, -5, 5, -4, 6];
function cPath(type, x1, x2, y) {
  if (type === "gradational") return `M${x1},${y}L${x2},${y}`;
  if (type === "erosive") {
    const n = Math.max(2, Math.round((x2 - x1) / 13)), s = (x2 - x1) / n; let d = `M${x1},${y}`;
    for (let i = 0; i < n; i++)
      d += ` C${x1+i*s+s*.3},${y+ERO_DY[i % 10]} ${x1+i*s+s*.7},${y+ERO_DY[i % 10]} ${x1+(i+1)*s},${y}`;
    return d;
  }
  return `M${x1},${y}L${x2},${y}`;
}
const cClr = t => t==="erosive" ? T.rust : T.ink;
const cWid = t => t==="erosive" ? 2 : 1.5;
const cDash = t => t==="gradational" ? "5,4" : "none";

// ═══════════════════════════════════════════════════════════════
// GRANULOMETRÍA (v5.11): dato opcional de una unidad no litificada. Grava, arena y finos
// en % de la fracción bajo 7,6 cm; los bolones van aparte. Nada se completa ni se corrige.
// ═══════════════════════════════════════════════════════════════
const GRANULO = [["grava", "Grava", "#8A7355"], ["arena", "Arena", "#E6BE55"], ["fino", "Finos", "#6F93AE"]];
const GRAN_ORIGEN = [["ensayo", "Ensayo de laboratorio"], ["perfil", "Ensayo rotulado en un perfil"],
  ["terreno", "Estimación en terreno"], ["descripción", "Descripción de la ficha"]];
const GRAN_CSV = { bol: "granBolones", grava: "granGrava", arena: "granArena", fino: "granFinos",
  tmaxGrava: "granTmaxGrava", tmaxBolon: "granTmaxBolon", origen: "granOrigen", fuente: "granFuente" };
const numPct = v => {
  const n = parseFloat(String(v ?? "").replace(",", "."));
  return isFinite(n) && n >= 0 && n <= 100 ? n : null;
};
const txtPct = n => String(Math.round(n * 10) / 10).replace(".", ",");
// Deja solo los campos con dato; null si no hay ninguno (origen y fuente solos no cuentan)
function normGranulo(g) {
  if (!g || typeof g !== "object") return null;
  const o = {};
  ["bol", "grava", "arena", "fino"].forEach(k => { const n = numPct(g[k]); if (n != null) o[k] = n; });
  ["tmaxGrava", "tmaxBolon"].forEach(k => { const t = String(g[k] ?? "").trim(); if (t) o[k] = t.slice(0, 40); });
  if (!Object.keys(o).length) return null;
  if (GRAN_ORIGEN.some(q => q[0] === g.origen)) o.origen = g.origen;
  if (String(g.fuente ?? "").trim()) o.fuente = String(g.fuente).trim().slice(0, 200);
  return o;
}
// Sin ensayo de laboratorio la barra va en color claro
const granTenue = g => g.origen !== "ensayo" && g.origen !== "perfil";
const conBarra = u => !!u.granulo && GRANULO.some(([k]) => numPct(u.granulo[k]) != null);
const sumaGran = g => GRANULO.reduce((t, [k]) => t + (numPct(g && g[k]) || 0), 0);
// Matriz = arena + finos (bajo malla N° 4); solo en capas de grava o más gruesas y con las tres fracciones
const matrizGran = (g, lito) => /^(gravel|boulders|cobbles?|conglom|breccia)/.test(lito || "") && g && GRANULO.every(([k]) => numPct(g[k]) != null) ? numPct(g.arena) + numPct(g.fino) : null;
function textoGranulo(g) {
  if (!(g = normGranulo(g))) return "";
  const p = GRANULO.filter(([k]) => g[k] != null).map(([k, n]) => `${n} ${txtPct(g[k])}`);
  const t = p.length ? [p.join(" · ") + " %"] : [];
  if (g.bol != null) t.push(`${t.length ? "bolones" : "Bolones"} ${txtPct(g.bol)} %`);
  const m = [g.tmaxGrava && `grava ${g.tmaxGrava}`, g.tmaxBolon && `bolones ${g.tmaxBolon}`].filter(Boolean);
  if (m.length) t.push(`Tmáx ${m.join(", ")}`);
  return t.join(" · ") + (p.length && g.origen === "terreno" ? " (estimado en terreno)" : p.length && g.origen && g.origen !== "descripción" ? " (ensayo)" : "");
}

// ═══════════════════════════════════════════════════════════════
// CSV UTILITIES
// ═══════════════════════════════════════════════════════════════
const CSV_HEADERS = ["thickness","lithology","lithology2","lithoRatio","color","grainSize","structures",
  "structSymbols","fossilsDating","contactBottom","environment","paleocurrent","weathering","notes",
  "age","formation","rumbo","manteo","dirBuz","azTraza","dh","deltaH","signChoice",
  "thicknessMode","interpLi1MinCm","interpLi1MaxCm","interpLi2MinCm","interpLi2MaxCm","beddingTrend",
  "modTechoType","modTechoCm","modTechoNotes","modMuroType","modMuroCm","modMuroNotes",
  "bioturbIndex","traceIchnos",
  "granBolones","granGrava","granArena","granFinos","granTmaxGrava","granTmaxBolon","granOrigen","granFuente"];

// Bloque de referencia (líneas "#", ignoradas al importar) con todos los códigos
// de litología aceptados en "lithology" / "lithology2", agrupados como en el picker.
const LITH_REFERENCE_BLOCK = "# ── CÓDIGOS DE LITOLOGÍA VÁLIDOS para lithology / lithology2 (usar el código, no el nombre) ──\n"
  + LITH_GROUPS.map(g => `# ${g}:\n`
      + LITH_BY_GROUP.get(g).map(l => `#   ${l[0]} = ${l[1]}`).join("\n")
    ).join("\n");

const CSV_TEMPLATE = `thickness,lithology,lithology2,lithoRatio,color,grainSize,structures,fossilsDating,contactBottom,environment,paleocurrent,weathering,notes
3.50,andesite,,,"5GY 4/1 gris verdoso oscuro",coherent,"Disyunción columnar, vesículas",,sharp,Volcánico subaéreo,,ligeramente alterado,Colada de lava basal
1.80,autobreccia,,,"5YR 4/2 gris rojizo",cobble,"Fragmentos angulosos monomícticos de lava",,gradational,Volcánico subaéreo,,moderadamente alterado,Autobrecha de techo de colada
20.00,toba_lapilli,lapillite,0.6,"5YR 5/3 marrón rojizo",granule,"Intercalación rítmica, gradaciones normales por evento",,sharp,Volcánico subaéreo,,fresco,Paquete intercalado toba-lapillita (60/40)
0.90,toba_ceniza,,,"N7 gris claro",silt,"Laminación fina, masiva",,gradational,Volcánico subaéreo,,fresco,Toba de ceniza fina
4.10,toba_ceniza,,,"5YR 5/2 marrón rojizo pálido",fs,"Fiamme, soldamiento, juntas de enfriamiento",,erosive,Volcánico subaéreo,,ligeramente alterado,Ignimbrita soldada — flujo piroclástico
1.40,tuffite,,,"5Y 6/2 gris oliva",fs,"Estratificación, mezcla piroclástica-epiclástica","Restos vegetales",gradational,Lacustre,SE 120°,fresco,Retrabajo en ambiente lacustre
2.60,epiclastic,sandstone,0.7,"10YR 5/3 marrón",ms,"Est. cruzada, clastos volcánicos redondeados",,erosive,Fluvial – canal braided,NE 050°,fresco,Volcaniclástica retrabajada con interestratificación arenosa
1.20,block_tuff,,,"5YR 4/3 marrón rojizo",cobble,"Bloques y bombas, soporte matriz",,erosive,Volcánico subaéreo,,moderadamente alterado,Depósito proximal
${LITH_REFERENCE_BLOCK}
`;

const META_KEYS = ["project","locality","author","date","datum","utmZone","utmHemi",
  "utmE","utmN","utmE2","utmN2","elevation","azimuth","description"];
function parseCsvMeta(text) {
  const out = {};
  text.replace(/^﻿/, "").split(/\r?\n/).forEach(line => {
    const mt = line.match(/^\s*#\s*([A-Za-z]+)\s*=\s*(.*)$/);
    if (mt && META_KEYS.includes(mt[1])) out[mt[1]] = mt[2].trim();
  });
  return out;
}

function parseCsv(text) {
  const lines = text.replace(/^﻿/, "").split(/\r?\n/)
    .filter(l => l.trim().length > 0 && !l.trim().startsWith("#"));
  if (lines.length < 2) return [];
  const rowOf = (row) => {
    const out = []; let cur = "", q = false;
    for (let i = 0; i < row.length; i++) {
      const c = row[i];
      if (c === '"') {
        if (q && row[i + 1] === '"') { cur += '"'; i++; }
        else q = !q;
      } else if (c === "," && !q) { out.push(cur); cur = ""; }
      else cur += c;
    }
    out.push(cur);
    return out;
  };
  const headers = rowOf(lines[0]).map(h => h.trim());
  return lines.slice(1).map(line => {
    const cells = rowOf(line);
    const o = {};
    headers.forEach((h, i) => o[h] = (cells[i] ?? "").trim());
    return o;
  });
}

function generateCsv(units, meta, samples) {
  const esc = v => {
    const s = String(v ?? "");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const rows = units.map(u => CSV_HEADERS.map(h => {
    const map = {
      thickness: u.thickness, lithology: u.lithoId,
      lithology2: u.lithoId2 || "",
      lithoRatio: u.lithoId2 ? u.lithoRatio : "",
      color: u.color,
      grainSize: u.grainSize, structures: u.structures,
      structSymbols: (u.structSymbols || []).join(";"),
      fossilsDating: u.fossilsDating,
      contactBottom: u.contactBottom, environment: u.environment,
      paleocurrent: u.paleocurrent, weathering: u.weathering, notes: u.notes,
      age: u.age, formation: u.formation,
      rumbo: u.rumbo, manteo: u.manteo, dirBuz: u.dirBuz, azTraza: u.azTraza,
      dh: u.dh, deltaH: u.deltaH, signChoice: u.signChoice,
      thicknessMode: u.thicknessMode,
      interpLi1MinCm: u.interpLi1MinCm, interpLi1MaxCm: u.interpLi1MaxCm,
      interpLi2MinCm: u.interpLi2MinCm, interpLi2MaxCm: u.interpLi2MaxCm,
      beddingTrend: u.beddingTrend || "",
      modTechoType:  u.modTecho?.type  || "", modTechoCm:    u.modTecho?.cm    || "",
      modTechoNotes: u.modTecho?.notes || "", modMuroType:   u.modMuro?.type   || "",
      modMuroCm:     u.modMuro?.cm     || "", modMuroNotes:  u.modMuro?.notes  || "",
      bioturbIndex:  u.bioturbIndex != null ? u.bioturbIndex : "",
      traceIchnos:   (u.traceIchnos || []).join(";"),
    };
    Object.keys(GRAN_CSV).forEach(k => { map[GRAN_CSV[k]] = u.granulo?.[k] ?? ""; });
    return esc(map[h]);
  }).join(","));
  const body = [CSV_HEADERS.join(","), ...rows].join("\n");
  const head = [];
  if (meta) META_KEYS
    .filter(k => String(meta[k] ?? "").trim() !== "")
    .forEach(k => head.push(`#${k}=${String(meta[k]).replace(/[\r\n]+/g, " / ")}`));
  if (Array.isArray(samples)) samples
    .filter(s => s && s.code)
    .forEach(s => head.push(`#sample=${s.height}|${String(s.code).replace(/[|\r\n]/g, " ")}|${s.type || "otra"}|${s.utmE || ""}|${s.utmN || ""}`));
  return head.length ? head.join("\n") + "\n" + body : body;
}
const VALID_MOD_IDS = new Set(MOD_TYPES.map(m => m[0]));
function parseMod(type, cm, notes, unitThicknessM) {
  if (!type || !VALID_MOD_IDS.has(type)) return null;
  const maxCm = Math.floor(unitThicknessM * 100);
  const cmVal = Math.min(Math.max(1, parseFloat(cm) || 1), maxCm);
  return { type, cm: cmVal, notes: (notes || "").slice(0, 120) };
}

function parseCsvSamples(text) {
  const valid = new Set(SAMPLE_TYPES.map(t => t[0]));
  const out = [];
  text.replace(/^﻿/, "").split(/\r?\n/).forEach(line => {
    const mt = line.match(/^\s*#\s*sample\s*=\s*(.*)$/);
    if (!mt) return;
    const [h, code, type, utmE, utmN] = mt[1].split("|");
    if (code && code.trim()) {
      const s = { height: parseFloat(h) || 0, code: code.trim(),
        type: valid.has((type || "").trim()) ? type.trim() : "otra" };
      if ((utmE || "").trim() && (utmN || "").trim()) { s.utmE = utmE.trim(); s.utmN = utmN.trim(); }
      out.push(s);
    }
  });
  return out;
}

// ═══════════════════════════════════════════════════════════════
// AUTOGUARDADO — IndexedDB (aguanta fotos; localStorage se queda corto)
// ═══════════════════════════════════════════════════════════════
const IDB_NAME = "columna-estratigrafica", IDB_STORE = "estado", IDB_KEY = "actual"; // "actual": la columna única de v4.5; se migra y no se borra
let _idbP = null;
function idb() {
  if (!_idbP) _idbP = new Promise((res, rej) => {
    if (!("indexedDB" in window)) { rej(new Error("sin IndexedDB")); return; }
    const r = indexedDB.open(IDB_NAME, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(IDB_STORE);
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return _idbP;
}
function idbReq(mode, fn) {
  return idb().then(db => new Promise((res, rej) => {
    const tx = db.transaction(IDB_STORE, mode);
    const r = fn(tx.objectStore(IDB_STORE));
    tx.oncomplete = () => res(r.result);
    tx.onerror = tx.onabort = () => rej(tx.error);
  }));
}
const idbGet = key => idbReq("readonly", s => s.get(key));
// Varias escrituras y borrados en una sola transacción (o se guarda todo o nada)
const idbTx = (puts, dels) => idb().then(db => new Promise((res, rej) => {
  const tx = db.transaction(IDB_STORE, "readwrite"), st = tx.objectStore(IDB_STORE);
  puts.forEach(([k, v]) => st.put(v, k));
  dels.forEach(k => st.delete(k));
  tx.oncomplete = () => res();
  tx.onerror = tx.onabort = () => rej(tx.error);
}));

function downloadFile(filename, content, mime = "text/csv;charset=utf-8") {
  downloadBlob(filename, new Blob([content], { type: mime }));
}
function downloadBlob(filename, blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 100);
}

// ═══════════════════════════════════════════════════════════════
// GEO — UTM → lat/long (WGS84, Transverse Mercator inverso)
// ═══════════════════════════════════════════════════════════════
// Elipsoides de los datums que ofrece el formulario.
const ELL = {
  wgs84:    { a: 6378137.0, f: 1 / 298.257223563 },  // WGS84 / SIRGAS-Chile (GRS80, Δ < 1 mm)
  intl1924: { a: 6378388.0, f: 1 / 297 },            // PSAD56 (Internacional 1924)
  sa1969:   { a: 6378160.0, f: 1 / 298.25 },         // SAD69 (Sudamericano 1969)
};
// Datum → elipsoide + traslación geocéntrica a WGS84 (3 parámetros), con los
// juegos EPSG propios de Chile por franja de latitud (exactitud EPSG: PSAD56 ±17 m,
// SAD69 ±4–7 m). Al sur de 43°30'S PSAD56 no tiene juego chileno: se usa el general «PSAD56 to WGS 84 (1)», ±42 m.
//   PSAD56: «PSAD56 to WGS 84» (15) N de 26°S, (16) 26–36°S, (17) 36–43°30'S
//   SAD69 : «SAD69 to WGS 84» (17) N de 32°S, (18) 32–36°S, (19) 36–43°30'S, (20) más al sur
function datumParams(datum, latHint) {
  const d = String(datum || "").toUpperCase().replace(/[\s-]/g, "");
  const lat = isFinite(latHint) ? latHint : -33;
  const p = (ell, dx, dy, dz) => ({ ell, dx, dy, dz });
  if (d === "PSAD56") {
    if (lat > -26) return p(ELL.intl1924, -302, 272, -360);
    if (lat > -36) return p(ELL.intl1924, -328, 340, -329);
    if (lat > -43.5) return p(ELL.intl1924, -352, 403, -287);
    return p(ELL.intl1924, -288, 175, -376);
  }
  if (d === "SAD69") {
    if (lat > -32) return p(ELL.sa1969, -59, -11, -52);
    if (lat > -36) return p(ELL.sa1969, -64, 0, -32);
    if (lat > -43.5) return p(ELL.sa1969, -72, 10, -32);
    return p(ELL.sa1969, -79, 13, -14);
  }
  return null; // WGS84, SIRGAS-Chile o vacío: sin cambio
}
function geodToEcef(lat, lon, ell) {
  const e2 = ell.f * (2 - ell.f), φ = lat * Math.PI / 180, λ = lon * Math.PI / 180;
  const N = ell.a / Math.sqrt(1 - e2 * Math.sin(φ) ** 2);
  return [N * Math.cos(φ) * Math.cos(λ), N * Math.cos(φ) * Math.sin(λ), N * (1 - e2) * Math.sin(φ)];
}
function ecefToGeod(x, y, z, ell) {
  const e2 = ell.f * (2 - ell.f), p = Math.hypot(x, y);
  let φ = Math.atan2(z, p * (1 - e2));
  for (let i = 0; i < 6; i++) {
    const N = ell.a / Math.sqrt(1 - e2 * Math.sin(φ) ** 2);
    const h = p / Math.cos(φ) - N;
    φ = Math.atan2(z, p * (1 - e2 * N / (N + h)));
  }
  return { lat: φ * 180 / Math.PI, lon: Math.atan2(y, x) * 180 / Math.PI };
}
// UTM en el datum de la ficha → lat/lon WGS84 (para Google Earth)
function utmToWgs84(E, N, zone, isSouth, datum) {
  const p0 = datumParams(datum, isSouth ? -30 : 10);
  if (!p0) return utmToLatLon(E, N, zone, isSouth);
  const g0 = utmToLatLon(E, N, zone, isSouth, p0.ell);
  const p = datumParams(datum, g0.lat);
  const g = utmToLatLon(E, N, zone, isSouth, p.ell);
  const [x, y, z] = geodToEcef(g.lat, g.lon, p.ell);
  return ecefToGeod(x + p.dx, y + p.dy, z + p.dz, ELL.wgs84);
}
// lat/lon WGS84 (GPS) → UTM en el datum de la ficha
function wgs84ToUtm(lat, lon, zone, isSouth, datum) {
  const p = datumParams(datum, lat);
  if (!p) return latLonToUtm(lat, lon, zone, isSouth);
  const [x, y, z] = geodToEcef(lat, lon, ELL.wgs84);
  const g = ecefToGeod(x - p.dx, y - p.dy, z - p.dz, p.ell);
  return latLonToUtm(g.lat, g.lon, zone, isSouth, p.ell);
}

function utmToLatLon(easting, northing, zone, isSouth, ell = ELL.wgs84) {
  const a = ell.a, f = ell.f, k0 = 0.9996;
  const e2 = f * (2 - f), e1sq = e2 / (1 - e2);
  const x = easting - 500000.0;
  let y = northing; if (isSouth) y -= 10000000.0;
  const m = y / k0;
  const mu = m / (a * (1 - e2/4 - 3*e2*e2/64 - 5*e2*e2*e2/256));
  const e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2));
  const fp = mu
    + (3*e1/2 - 27*e1**3/32) * Math.sin(2*mu)
    + (21*e1**2/16 - 55*e1**4/32) * Math.sin(4*mu)
    + (151*e1**3/96) * Math.sin(6*mu)
    + (1097*e1**4/512) * Math.sin(8*mu);
  const sinFp = Math.sin(fp), cosFp = Math.cos(fp), tanFp = Math.tan(fp);
  const C1 = e1sq * cosFp*cosFp, T1 = tanFp*tanFp;
  const N1 = a / Math.sqrt(1 - e2*sinFp*sinFp);
  const R1 = a*(1 - e2) / Math.pow(1 - e2*sinFp*sinFp, 1.5);
  const D = x / (N1*k0);
  const lat = fp - (N1*tanFp/R1) * (D*D/2
    - (5 + 3*T1 + 10*C1 - 4*C1*C1 - 9*e1sq) * D**4/24
    + (61 + 90*T1 + 298*C1 + 45*T1*T1 - 252*e1sq - 3*C1*C1) * D**6/720);
  const lonOrigin = ((zone - 1)*6 - 180 + 3) * Math.PI/180;
  const lon = lonOrigin + (D
    - (1 + 2*T1 + C1) * D**3/6
    + (5 - 2*C1 + 28*T1 - 3*C1*C1 + 8*e1sq + 24*T1*T1) * D**5/120) / cosFp;
  return { lat: lat*180/Math.PI, lon: lon*180/Math.PI };
}

// Azimut (grados, 0-360 desde el N de cuadrícula) del recorrido (E1,N1) -> (E2,N2)
function utmBearing(E1, N1, E2, N2) {
  const az = Math.atan2(E2 - E1, N2 - N1) * 180 / Math.PI;
  return (az + 360) % 360;
}

// Lat/Lon (WGS84) -> UTM. Devuelve {E, N, zone, isSouth}.
function latLonToUtm(lat, lon, forceZone, forceSouth, ell = ELL.wgs84) {
  const a = ell.a, f = ell.f, k0 = 0.9996;
  const e2 = f * (2 - f), eP2 = e2 / (1 - e2);
  const zone = forceZone || Math.floor((lon + 180) / 6) + 1;
  const isSouth = (forceSouth != null) ? forceSouth : (lat < 0);
  const lonOrigin = ((zone - 1) * 6 - 180 + 3) * Math.PI / 180;
  const phi = lat * Math.PI / 180, lam = lon * Math.PI / 180;
  const N = a / Math.sqrt(1 - e2 * Math.sin(phi) ** 2);
  const T = Math.tan(phi) ** 2;
  const C = eP2 * Math.cos(phi) ** 2;
  const A = Math.cos(phi) * (lam - lonOrigin);
  const M = a * ((1 - e2/4 - 3*e2*e2/64 - 5*e2*e2*e2/256) * phi
    - (3*e2/8 + 3*e2*e2/32 + 45*e2*e2*e2/1024) * Math.sin(2*phi)
    + (15*e2*e2/256 + 45*e2*e2*e2/1024) * Math.sin(4*phi)
    - (35*e2*e2*e2/3072) * Math.sin(6*phi));
  const E = k0 * N * (A + (1-T+C)*A**3/6 + (5-18*T+T*T+72*C-58*eP2)*A**5/120) + 500000;
  let Nn = k0 * (M + N*Math.tan(phi)*(A*A/2 + (5-T+9*C+4*C*C)*A**4/24
    + (61-58*T+T*T+600*C-330*eP2)*A**6/720));
  if (isSouth) Nn += 10000000;
  return { E, N: Nn, zone, isSouth };
}

// Espesor estratigráfico real (fórmula de Badgley / Ragan, planar):
//   e = dh · sin(δ) · |cos(γ)|  ±  Δh · cos(δ)
//
// rumboAz: azimut del rumbo del estrato (0-360°)
// dirBuz : "derecha" o "izquierda" del rumbo (define dirección de buzamiento)
// manteo : dip δ del estrato (0-90°)
// azTraza: azimut de la traza/recorrido (0-360°)
// dh     : largo de la traza en planta (m, horizontal)
// deltaH : desnivel topográfico en valor absoluto (siempre positivo, en metros)
// signChoice: "neg" pendiente cae en el MISMO sentido del buzamiento (resta)
//             "pos" pendiente cae en sentido CONTRARIO al buzamiento (suma)
//
// Devuelve { espesor, azBuz, gamma, manteoAparente, termPlani, termTopo } o null.
function normAz(a) { return ((a % 360) + 360) % 360; }
function ruaToAz(str) {
  const m = String(str || "").trim().toUpperCase()
    .match(/^(N|S)\s*(\d+(?:\.\d+)?)\s*[°]?\s*(E|W|O)$/);
  if (!m) return null;
  const a = parseFloat(m[2]);
  if (a < 0 || a > 90) return null;
  if (m[1] === "N" && m[3] === "E") return a;
  if (m[1] === "N" && (m[3] === "W" || m[3] === "O")) return 360 - a;
  if (m[1] === "S" && m[3] === "E") return 180 - a;
  if (m[1] === "S" && (m[3] === "W" || m[3] === "O")) return 180 + a;
  return null;
}
// Acepta número (azimut 0-360) o cuadrantal (N30°E, S45W, etc.). Devuelve az o null.
function parseRumbo(raw) {
  const s = String(raw || "").trim();
  if (!s) return null;
  const n = parseFloat(s);
  if (!isNaN(n) && /^-?\d+(\.\d+)?$/.test(s)) {
    if (n < 0 || n > 360) return null;
    return normAz(n);
  }
  return ruaToAz(s);
}

function realThicknessBadgley({ rumboAz, dirBuz, manteo, azTraza, dh, deltaH, signChoice }) {
  const δ = parseFloat(manteo);
  const azt = parseFloat(azTraza);
  const d = parseFloat(dh);
  const Δh = parseFloat(deltaH);
  if (rumboAz == null || isNaN(δ) || δ < 0 || δ > 90 ||
      isNaN(azt) || isNaN(d) || d < 0 || isNaN(Δh)) return null;
  const azBuz = dirBuz === "izquierda" ? normAz(rumboAz - 90) : normAz(rumboAz + 90);
  let gamma = Math.abs(normAz(azt) - azBuz);
  if (gamma > 180) gamma = 360 - gamma;
  const sinδ = Math.sin(δ * Math.PI/180);
  const cosδ = Math.cos(δ * Math.PI/180);
  const cosG = Math.abs(Math.cos(gamma * Math.PI/180));
  const termPlani = d * sinδ * cosG;
  const termTopo  = Math.abs(Δh) * cosδ;
  const espesor = signChoice === "pos"
    ? termPlani + termTopo
    : termPlani - termTopo;
  const manteoAparente = Math.atan(Math.tan(δ * Math.PI/180) * cosG) * 180/Math.PI;
  return { espesor, azBuz, gamma, manteoAparente, termPlani, termTopo, cosG };
}

// ═══════════════════════════════════════════════════════════════
// KMZ — ZIP (método "store") + CRC32, sin librerías externas
// ═══════════════════════════════════════════════════════════════
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(bytes) {
  let crc = 0xFFFFFFFF;
  for (let i = 0; i < bytes.length; i++) crc = CRC_TABLE[(crc ^ bytes[i]) & 0xFF] ^ (crc >>> 8);
  return (crc ^ 0xFFFFFFFF) >>> 0;
}
function dataUrlToBytes(dataUrl) {
  const bin = atob(dataUrl.split(",")[1]);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return bytes;
}
function makeKmz(entries) {
  const fileParts = [], centralParts = [];
  let offset = 0;
  for (const e of entries) {
    const nameBytes = new TextEncoder().encode(e.name);
    const data = e.data, crc = crc32(data), size = data.length;
    const lh = new Uint8Array(30 + nameBytes.length);
    const dv = new DataView(lh.buffer);
    dv.setUint32(0,0x04034b50,true); dv.setUint16(4,20,true); dv.setUint16(6,0,true);
    dv.setUint16(8,0,true); dv.setUint16(10,0,true); dv.setUint16(12,0x21,true);
    dv.setUint32(14,crc,true); dv.setUint32(18,size,true); dv.setUint32(22,size,true);
    dv.setUint16(26,nameBytes.length,true); dv.setUint16(28,0,true);
    lh.set(nameBytes,30);
    fileParts.push(lh, data);
    const cd = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(cd.buffer);
    cv.setUint32(0,0x02014b50,true); cv.setUint16(4,20,true); cv.setUint16(6,20,true);
    cv.setUint16(8,0,true); cv.setUint16(10,0,true); cv.setUint16(12,0,true); cv.setUint16(14,0x21,true);
    cv.setUint32(16,crc,true); cv.setUint32(20,size,true); cv.setUint32(24,size,true);
    cv.setUint16(28,nameBytes.length,true); cv.setUint16(30,0,true); cv.setUint16(32,0,true);
    cv.setUint16(34,0,true); cv.setUint16(36,0,true); cv.setUint32(38,0,true); cv.setUint32(42,offset,true);
    cd.set(nameBytes,46);
    centralParts.push(cd);
    offset += lh.length + data.length;
  }
  const centralSize = centralParts.reduce((s,c)=>s+c.length,0);
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0,0x06054b50,true);
  ev.setUint16(8,entries.length,true); ev.setUint16(10,entries.length,true);
  ev.setUint32(12,centralSize,true); ev.setUint32(16,offset,true); ev.setUint16(20,0,true);
  return new Blob([...fileParts, ...centralParts, eocd], { type: "application/vnd.google-earth.kmz" });
}
function svgToPngDataUrl(svgNode, scale = 2) {
  return new Promise((resolve, reject) => {
    const xml = new XMLSerializer().serializeToString(svgNode);
    const url = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(xml);
    const img = new Image();
    img.onload = () => {
      const w = img.naturalWidth  || svgNode.width.baseVal.value;
      const h = img.naturalHeight || svgNode.height.baseVal.value;
      const canvas = document.createElement("canvas");
      canvas.width = w*scale; canvas.height = h*scale;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#FCF7E8"; ctx.fillRect(0,0,canvas.width,canvas.height);
      ctx.scale(scale, scale);
      ctx.drawImage(img, 0, 0);
      try { resolve(canvas.toDataURL("image/png")); } catch (err) { reject(err); }
    };
    img.onerror = reject;
    img.src = url;
  });
}
function buildKml(meta, units, start, end, az, hasImg) {
  const esc = s => String(s ?? "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
  const totalH = units.reduce((s,u)=>s+u.thickness,0);
  let acc = 0;
  const rows = units.map(u => {
    const bot = acc, top = acc + u.thickness; acc = top;
    const nm = findL(u.lithoId)[1] + (u.lithoId2 && u.lithoId2!==u.lithoId ? " ⇋ "+findL(u.lithoId2)[1] : "");
    return `<tr><td>${meta.modo === "sondaje" ? (totalH - top).toFixed(2) + "–" + (totalH - bot).toFixed(2) : bot.toFixed(2) + "–" + top.toFixed(2)}</td><td>${esc(nm)}</td><td>${esc(u.environment||"")}</td></tr>`;
  }).reverse().join("");
  const metaRows = [
    ["Proyecto", meta.project], ["Localidad", meta.locality], ["Autor(es)", meta.author],
    ["Fecha", meta.date], ["Datum", meta.datum],
    ["UTM base", `${meta.utmZone||""}${meta.utmHemi||""}  E ${meta.utmE||""} / N ${meta.utmN||""}`],
    end ? ["UTM techo", `E ${meta.utmE2||""} / N ${meta.utmN2||""}`] : null,
    ["Azimut sección", (az != null && isFinite(az)) ? Math.round(az) + "°" : meta.azimuth],
    meta.modo === "sondaje" ? ["Cota de boca (m s.n.m.)", meta.cotaBoca] : ["Cota base (m s.n.m.)", meta.elevation],
    meta.modo === "sondaje" && meta.napa ? ["Nivel de agua (m de profundidad)", meta.napa + (meta.napaFecha ? " · " + meta.napaFecha : "")] : null,
    [meta.modo === "sondaje" ? "Profundidad total" : "Espesor total", totalH.toFixed(2)+" m"], ["Nº unidades", String(units.length)],
  ].filter(r => r && r[1] && String(r[1]).trim())
   .map(r => `<tr><td><b>${esc(r[0])}</b></td><td>${esc(r[1])}</td></tr>`).join("");
  const desc = `<![CDATA[
<div style="font-family:sans-serif;font-size:12px;max-width:560px">
<h3 style="margin:0 0 6px">${esc(meta.locality || meta.project || "Columna estratigráfica")}</h3>
<table cellpadding="3" style="border-collapse:collapse">${metaRows}</table>
${meta.description ? `<p style="margin:8px 0">${esc(meta.description)}</p>` : ""}
${hasImg ? `<p style="margin:8px 0"><img src="files/column.png" width="300"/></p>` : ""}
<h4 style="margin:8px 0 2px">Unidades (techo → base)</h4>
<table border="1" cellpadding="3" style="border-collapse:collapse;font-size:11px">
<tr><th>Tramo (m)</th><th>Litología</th><th>Ambiente</th></tr>${rows}</table>
</div>]]>`;
  const elev = parseFloat(meta.elevation); const ele = isFinite(elev) ? elev : 0;
  const name = esc(meta.locality || meta.project || "Columna estratigráfica");
  const heading = (az != null && isFinite(az)) ? az
    : (isFinite(parseFloat(meta.azimuth)) ? parseFloat(meta.azimuth) : 0);
  // Cámara en la base mirando hacia el techo: heading = azimut del recorrido,
  // tilt alto (casi horizontal) para "mirar hacia el techo" en vez de picado.
  const lookAt = `<LookAt><longitude>${start.lon.toFixed(8)}</longitude>`
    + `<latitude>${start.lat.toFixed(8)}</latitude><altitude>${ele}</altitude>`
    + `<heading>${heading.toFixed(1)}</heading><tilt>78</tilt><range>550</range>`
    + `<altitudeMode>relativeToGround</altitudeMode></LookAt>`;
  const azTxt = (az != null && isFinite(az)) ? Math.round(az) + "°" : (meta.azimuth || "");
  let extra = "";
  if (end) {
    extra = `\n<Placemark><name>${name} (techo)</name>`
      + `<Style><IconStyle><color>ff00aaff</color></IconStyle></Style>`
      + `<Point><coordinates>${end.lon.toFixed(8)},${end.lat.toFixed(8)},0</coordinates></Point></Placemark>`
      + `\n<Placemark><name>Traza de sección${azTxt ? " (az " + azTxt + ")" : ""}</name>`
      + `<Style><LineStyle><color>ff0000ff</color><width>3</width></LineStyle></Style>`
      + `<LineString><tessellate>1</tessellate><coordinates>`
      + `${start.lon.toFixed(8)},${start.lat.toFixed(8)},0 ${end.lon.toFixed(8)},${end.lat.toFixed(8)},0`
      + `</coordinates></LineString></Placemark>`;
  }
  // Tour: garantiza el vuelo a la base (con el azimut) + abrir el globo, con un
  // clic en "Reproducir". El LookAt a nivel Document no siempre auto-vuela.
  const tour = `\n<gx:Tour><name>▶ Volar a la base (vista azimut)</name><gx:Playlist>`
    + `<gx:FlyTo><gx:duration>2.5</gx:duration><gx:flyToMode>bounce</gx:flyToMode>${lookAt}</gx:FlyTo>`
    + `<gx:AnimatedUpdate><Update><targetHref></targetHref><Change>`
    + `<Placemark targetId="basePM"><gx:balloonVisibility>1</gx:balloonVisibility></Placemark>`
    + `</Change></Update></gx:AnimatedUpdate>`
    + `</gx:Playlist></gx:Tour>`;
  // Vista "overlay": la columna fijada en pantalla (toggle aparte, apagada por defecto).
  const overlay = hasImg
    ? `\n<ScreenOverlay><name>Columna (overlay en pantalla)</name><visibility>0</visibility>`
      + `<Icon><href>files/column.png</href></Icon>`
      + `<overlayXY x="1" y="1" xunits="fraction" yunits="fraction"/>`
      + `<screenXY x="0.99" y="0.97" xunits="fraction" yunits="fraction"/>`
      + `<size x="0" y="0.92" xunits="fraction" yunits="fraction"/></ScreenOverlay>`
    : "";
  return `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2" xmlns:gx="http://www.google.com/kml/ext/2.2">
<Document>
<name>${name}</name>
${lookAt}${tour}
<Placemark id="basePM">
<name>${name} (base)</name>
<gx:balloonVisibility>1</gx:balloonVisibility>
${lookAt}
<description>${desc}</description>
<Point><coordinates>${start.lon.toFixed(8)},${start.lat.toFixed(8)},${ele}</coordinates></Point>
</Placemark>${extra}${overlay}
</Document>
</kml>`;
}

// ═══════════════════════════════════════════════════════════════
// PHOTO COMPRESSION
// ═══════════════════════════════════════════════════════════════
function compressPhoto(file, maxDim = 1000, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = e => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) { height = Math.round(height * maxDim / width); width = maxDim; }
          else { width = Math.round(width * maxDim / height); height = maxDim; }
        }
        canvas.width = width; canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", quality));
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

// ═══════════════════════════════════════════════════════════════
// SVG PATTERN DEFS
// ═══════════════════════════════════════════════════════════════
function SvgDefs({ totalH, spx, pre = "" }) {
  const SPX = spx;
  return (
    <defs>
      <clipPath id={`${pre}colclip`}>
        <rect x={CX} y={MT} width={CW} height={totalH * SPX} />
      </clipPath>

      {/* ── Sedimentarias clásticas ── */}
      <pattern id="p-congl" width="24" height="20" patternUnits="userSpaceOnUse">
        <rect width="24" height="20" fill="#D4B483"/>
        <ellipse cx="6" cy="6" rx="4" ry="3.5" fill="none" stroke="#7A4A0F" strokeWidth="1"/>
        <ellipse cx="17" cy="14" rx="5" ry="4" fill="none" stroke="#7A4A0F" strokeWidth="1"/>
        <ellipse cx="4" cy="16" rx="2.5" ry="2" fill="none" stroke="#7A4A0F" strokeWidth=".8"/>
        <circle cx="14" cy="4" r="2" fill="none" stroke="#7A4A0F" strokeWidth=".7"/>
      </pattern>
      <pattern id="p-brecc" width="24" height="20" patternUnits="userSpaceOnUse">
        <rect width="24" height="20" fill="#C8A870"/>
        <polygon points="2,1 9,2 11,7 5,9 1,5" fill="none" stroke="#6A3F0C" strokeWidth=".9"/>
        <polygon points="13,10 20,9 22,16 15,18 11,14" fill="none" stroke="#6A3F0C" strokeWidth=".9"/>
        <polygon points="14,1 19,1 20,5 14,6" fill="none" stroke="#6A3F0C" strokeWidth=".7"/>
      </pattern>
      <pattern id="p-sand" width="6" height="6" patternUnits="userSpaceOnUse">
        <rect width="6" height="6" fill="#F4D580"/>
        <circle cx="3" cy="3" r=".9" fill="#A87820"/>
        <circle cx="0" cy="0" r=".9" fill="#A87820"/>
        <circle cx="6" cy="0" r=".9" fill="#A87820"/>
        <circle cx="0" cy="6" r=".9" fill="#A87820"/>
        <circle cx="6" cy="6" r=".9" fill="#A87820"/>
      </pattern>

      {/* FGDC 613 — Calcareous sandstone: stipple + brick elements */}
      <pattern id="p-calcsand" width="18" height="12" patternUnits="userSpaceOnUse">
        <rect width="18" height="12" fill="#E8D490"/>
        <circle cx="3" cy="3" r=".7" fill="#A08020"/><circle cx="10" cy="2" r=".6" fill="#A08020"/>
        <circle cx="6" cy="7" r=".7" fill="#A08020"/><circle cx="14" cy="8" r=".6" fill="#A08020"/>
        <circle cx="16" cy="4" r=".5" fill="#A08020"/><circle cx="1" cy="10" r=".5" fill="#A08020"/>
        <rect x="7" y="9" width="7" height="3" fill="none" stroke="#7A6840" strokeWidth=".6"/>
      </pattern>
      {/* FGDC 654 — Greywacke/subgraywacke: coarse stipple, dark */}
      <pattern id="p-greyw" width="12" height="10" patternUnits="userSpaceOnUse">
        <rect width="12" height="10" fill="#A09478"/>
        <circle cx="3" cy="3" r="1.1" fill="#786844"/><circle cx="9" cy="7" r="1.2" fill="#786844"/>
        <circle cx="7" cy="2" r=".8" fill="#8A7A56"/><circle cx="1" cy="8" r=".9" fill="#8A7A56"/>
        <circle cx="11" cy="3" r=".7" fill="#8A7A56"/>
      </pattern>
      <pattern id="p-silt" width="10" height="5" patternUnits="userSpaceOnUse">
        <rect width="10" height="5" fill="#C8B48A"/>
        <line x1="0" y1="2.5" x2="4" y2="2.5" stroke="#6E5630" strokeWidth=".8"/>
        <line x1="6" y1="2.5" x2="10" y2="2.5" stroke="#6E5630" strokeWidth=".8"/>
      </pattern>
      <pattern id="p-shale" width="20" height="3" patternUnits="userSpaceOnUse">
        <rect width="20" height="3" fill="#9BA8A0"/>
        <line x1="0" y1="1.5" x2="20" y2="1.5" stroke="#3E5448" strokeWidth="1"/>
      </pattern>

      {/* ── Carbonatos y químicas ── */}
      <pattern id="p-lime" width="22" height="16" patternUnits="userSpaceOnUse">
        <rect width="22" height="16" fill="#BCD0E2"/>
        <path d="M0,4 H22 M0,12 H22 M5.5,4 V12 M16.5,0 V4 M16.5,12 V16" fill="none" stroke="#356296" strokeWidth=".8"/>
      </pattern>
      <pattern id="p-nlime" width="22" height="18" patternUnits="userSpaceOnUse">
        <rect width="22" height="18" fill="#A8B8C8"/>
        <ellipse cx="7" cy="6" rx="5" ry="3.5" fill="none" stroke="#356296" strokeWidth=".8"/>
        <ellipse cx="16" cy="13" rx="5.5" ry="3.5" fill="none" stroke="#356296" strokeWidth=".8"/>
      </pattern>
      <pattern id="p-dolo" width="22" height="16" patternUnits="userSpaceOnUse">
        <rect width="22" height="16" fill="#DCCDB6"/>
        <path d="M0,4 H22 M0,12 H22 M7.5,4 L3.5,12 M16.5,12 L14.5,16 M18.5,0 L16.5,4" transform="translate(0,0)" fill="none" stroke="#7A5E36" strokeWidth=".8"/>
      </pattern>
      <pattern id="p-chert" width="12" height="10" patternUnits="userSpaceOnUse">
        <rect width="12" height="10" fill="#909090"/>
        <line x1="0" y1="5" x2="12" y2="5" stroke="#4A4A4A" strokeWidth=".7"/>
        <path d="M3,3 l1.5,-2.5 l1.5,2.5" fill="none" stroke="#4A4A4A" strokeWidth=".8"/>
        <path d="M9,8 l1.5,-2.5 l1.5,2.5" fill="none" stroke="#4A4A4A" strokeWidth=".8"/>
      </pattern>
      <pattern id="p-gyps" width="12" height="10" patternUnits="userSpaceOnUse">
        <rect width="12" height="10" fill="#E8E8D5"/>
        <line x1="0" y1="5" x2="12" y2="5" stroke="#A09875" strokeWidth="1"/>
        <line x1="6" y1="0" x2="6" y2="5" stroke="#A09875" strokeWidth=".6"/>
        <line x1="6" y1="5" x2="6" y2="10" stroke="#A09875" strokeWidth=".6"/>
      </pattern>
      <pattern id="p-coal" width="8" height="4" patternUnits="userSpaceOnUse">
        <rect width="8" height="4" fill="#181616"/>
        <line x1="0" y1="2" x2="8" y2="2" stroke="#322E2A" strokeWidth=".6"/>
      </pattern>
      {/* FGDC 636 — Sandy limestone: brick + stipple dots */}
      <pattern id="p-sandylm" width="22" height="16" patternUnits="userSpaceOnUse">
        <rect width="22" height="16" fill="#C4D2D8"/>
        <path d="M0,4 H22 M0,12 H22 M5.5,4 V12 M16.5,0 V4 M16.5,12 V16" fill="none" stroke="#356296" strokeWidth=".8"/>
        <circle cx="3" cy="1.6" r="0.9" fill="#8A6A14"/>
        <circle cx="10" cy="2" r="0.9" fill="#8A6A14"/>
        <circle cx="2" cy="8" r="0.9" fill="#8A6A14"/>
        <circle cx="9.5" cy="6.8" r="0.9" fill="#8A6A14"/>
        <circle cx="14" cy="9.5" r="0.9" fill="#8A6A14"/>
        <circle cx="19" cy="7" r="0.9" fill="#8A6A14"/>
        <circle cx="5" cy="14" r="0.9" fill="#8A6A14"/>
        <circle cx="12" cy="13.8" r="0.9" fill="#8A6A14"/>
      </pattern>
      {/* FGDC 635 — Oolitic limestone: brick + small circles */}
      <pattern id="p-oolitlm" width="22" height="16" patternUnits="userSpaceOnUse">
        <rect width="22" height="16" fill="#C2D1DF"/>
        <path d="M0,4 H22 M0,12 H22 M5.5,4 V12 M16.5,0 V4 M16.5,12 V16" fill="none" stroke="#356296" strokeWidth=".8"/>
        <circle cx="2.5" cy="8" r="1.5" fill="#F2F6FA" stroke="#356296" strokeWidth=".6"/>
        <circle cx="10" cy="7" r="1.5" fill="#F2F6FA" stroke="#356296" strokeWidth=".6"/>
        <circle cx="14" cy="9.6" r="1.5" fill="#F2F6FA" stroke="#356296" strokeWidth=".6"/>
        <circle cx="19" cy="7.4" r="1.5" fill="#F2F6FA" stroke="#356296" strokeWidth=".6"/>
        <circle cx="7" cy="14" r="1.5" fill="#F2F6FA" stroke="#356296" strokeWidth=".6"/>
        <circle cx="7" cy="1.6" r="1.5" fill="#F2F6FA" stroke="#356296" strokeWidth=".6"/>
      </pattern>
      {/* FGDC 626 — Chalk: very fine horizontal lines + stipple */}
      <pattern id="p-chalk" width="10" height="8" patternUnits="userSpaceOnUse">
        <rect width="10" height="8" fill="#E8E4DC"/>
        <line x1="0" y1="4" x2="10" y2="4" stroke="#B0A89C" strokeWidth=".5"/>
        <circle cx="2" cy="2" r=".4" fill="#C0B8A8"/><circle cx="7" cy="6" r=".4" fill="#C0B8A8"/>
        <circle cx="5" cy="1" r=".35" fill="#C0B8A8"/><circle cx="9" cy="3" r=".35" fill="#C0B8A8"/>
      </pattern>
      {/* FGDC 623 — Marl / calcareous shale: horizontal lines + brick hints */}
      <pattern id="p-marl" width="22" height="16" patternUnits="userSpaceOnUse">
        <rect width="22" height="16" fill="#B7C0AE"/>
        <path d="M0,4 H22 M0,12 H22 M5.5,4 V12 M16.5,0 V4 M16.5,12 V16" fill="none" stroke="#4F6A4C" strokeWidth=".8"/>
        <path d="M8,8 H20 M0,8 H3 M2,1 H13 M2,15 H13" fill="none" stroke="#4F6A4C" strokeWidth=".6"/>
      </pattern>

      {/* ── Volcánicas — lavas ── */}
      <pattern id="p-bslt" width="22" height="20" patternUnits="userSpaceOnUse">
        <rect width="22" height="20" fill="#3A3838"/>
        <polygon points="11,1 20,5.5 20,14.5 11,19 2,14.5 2,5.5" fill="none" stroke="#787676" strokeWidth=".9"/>
      </pattern>
      <pattern id="p-andes" width="16" height="16" patternUnits="userSpaceOnUse">
        <rect width="16" height="16" fill="#7E8A7C"/>
        <rect x="3" y="3" width="3.2" height="1.5" fill="#D8DCD0" transform="rotate(25 4.6 3.7)"/>
        <rect x="10" y="8" width="3.4" height="1.5" fill="#D8DCD0" transform="rotate(-42 11.7 8.7)"/>
        <rect x="6" y="12" width="2.6" height="1.3" fill="#CED2C6" transform="rotate(12 7.3 12.6)"/>
        <rect x="12" y="2" width="2.4" height="1.3" fill="#CED2C6" transform="rotate(70 13.2 2.6)"/>
      </pattern>
      <pattern id="p-dacit" width="20" height="14" patternUnits="userSpaceOnUse">
        <rect width="20" height="14" fill="#A2A298"/>
        <path d="M0,4 Q5,2.6 10,4 Q15,5.4 20,4" fill="none" stroke="#84847A" strokeWidth=".7"/>
        <path d="M0,10 Q5,8.6 10,10 Q15,11.4 20,10" fill="none" stroke="#84847A" strokeWidth=".7"/>
        <rect x="4" y="6" width="3" height="1.5" fill="#DEDED4" transform="rotate(22 5.5 6.7)"/>
        <rect x="14" y="11" width="2.8" height="1.4" fill="#DEDED4" transform="rotate(-32 15.4 11.6)"/>
      </pattern>
      <pattern id="p-rhyo" width="22" height="12" patternUnits="userSpaceOnUse">
        <rect width="22" height="12" fill="#D6C4BE"/>
        <path d="M0,3 Q5.5,1.2 11,3 Q16.5,4.8 22,3" fill="none" stroke="#B29A92" strokeWidth=".8"/>
        <path d="M0,7 Q5.5,5.2 11,7 Q16.5,8.8 22,7" fill="none" stroke="#B29A92" strokeWidth=".8"/>
        <path d="M0,11 Q5.5,9.2 11,11 Q16.5,12.8 22,11" fill="none" stroke="#B29A92" strokeWidth=".8"/>
      </pattern>
      <pattern id="p-pillow" width="26" height="18" patternUnits="userSpaceOnUse">
        <rect width="26" height="18" fill="#484C48"/>
        <path d="M1,12 C1,5 12,5 12,12" fill="none" stroke="#8C9088" strokeWidth="1"/>
        <path d="M13,18 C13,11 24,11 24,18" fill="none" stroke="#8C9088" strokeWidth="1"/>
        <path d="M14,7 C14,1 25,1 25,7" fill="none" stroke="#8C9088" strokeWidth="1"/>
        <path d="M-1,18 C-1,12 9,12 9,18" fill="none" stroke="#8C9088" strokeWidth="1"/>
      </pattern>
      <pattern id="p-autobr" width="22" height="20" patternUnits="userSpaceOnUse">
        <rect width="22" height="20" fill="#5A564E"/>
        <polygon points="2,2 8,3 9,9 3,11 1,6" fill="#676359" stroke="#363229" strokeWidth=".9"/>
        <polygon points="12,7 19,6 21,13 15,16 11,12" fill="#676359" stroke="#363229" strokeWidth=".9"/>
        <polygon points="13,1 18,1 19,4 14,5" fill="#676359" stroke="#363229" strokeWidth=".7"/>
        <polygon points="3,14 8,13 9,18 4,19" fill="#676359" stroke="#363229" strokeWidth=".7"/>
      </pattern>

      {/* ── Tefras — no litificados (fondo claro, fragmentos sueltos) ── */}
      <pattern id="p-tefblk" width="28" height="24" patternUnits="userSpaceOnUse">
        <rect width="28" height="24" fill="#E8D8C0"/>
        <polygon points="3,3 10,2 13,9 6,13 1,8" fill="none" stroke="#8A7A5E" strokeWidth="1" strokeDasharray="2,1"/>
        <polygon points="16,10 24,9 26,18 19,21 14,16" fill="none" stroke="#8A7A5E" strokeWidth="1" strokeDasharray="2,1"/>
        <polygon points="15,1 20,2 21,6 16,7" fill="none" stroke="#8A7A5E" strokeWidth=".8" strokeDasharray="2,1"/>
        <circle cx="7" cy="19" r=".8" fill="#A8986E"/>
        <circle cx="24" cy="4" r=".7" fill="#A8986E"/>
      </pattern>
      <pattern id="p-tefbmb" width="28" height="24" patternUnits="userSpaceOnUse">
        <rect width="28" height="24" fill="#E8D8C0"/>
        <ellipse cx="8" cy="7" rx="6" ry="4.5" fill="none" stroke="#8A7A5E" strokeWidth="1" strokeDasharray="2,1"/>
        <ellipse cx="21" cy="17" rx="5.5" ry="4" fill="none" stroke="#8A7A5E" strokeWidth="1" strokeDasharray="2,1"/>
        <ellipse cx="22" cy="4" rx="3" ry="2.2" fill="none" stroke="#8A7A5E" strokeWidth=".8" strokeDasharray="2,1"/>
        <circle cx="5" cy="19" r=".8" fill="#A8986E"/>
      </pattern>
      <pattern id="p-teflap" width="18" height="16" patternUnits="userSpaceOnUse">
        <rect width="18" height="16" fill="#E2D4B8"/>
        <circle cx="4" cy="4" r="2.2" fill="none" stroke="#8A7A5E" strokeWidth=".8" strokeDasharray="1.5,1"/>
        <circle cx="12" cy="5" r="2" fill="none" stroke="#8A7A5E" strokeWidth=".7" strokeDasharray="1.5,1"/>
        <circle cx="8" cy="11" r="2.3" fill="none" stroke="#8A7A5E" strokeWidth=".8" strokeDasharray="1.5,1"/>
        <circle cx="15" cy="13" r="1.8" fill="none" stroke="#8A7A5E" strokeWidth=".7" strokeDasharray="1.5,1"/>
        <circle cx="2" cy="14" r="1.5" fill="none" stroke="#8A7A5E" strokeWidth=".7" strokeDasharray="1.5,1"/>
      </pattern>
      <pattern id="p-tefcen" width="10" height="10" patternUnits="userSpaceOnUse">
        <rect width="10" height="10" fill="#EDE4D0"/>
        <circle cx="2" cy="2" r=".5" fill="#B8A880"/>
        <circle cx="7" cy="3" r=".4" fill="#B8A880"/>
        <circle cx="4" cy="6" r=".5" fill="#B8A880"/>
        <circle cx="9" cy="7" r=".4" fill="#B8A880"/>
        <circle cx="1" cy="9" r=".4" fill="#B8A880"/>
        <circle cx="6" cy="9" r=".5" fill="#B8A880"/>
      </pattern>

      {/* ── Rocas volcánicas piroclásticas — litificados ── */}
      <pattern id="p-ashtuff" width="18" height="16" patternUnits="userSpaceOnUse">
        <rect width="18" height="16" fill="#D2CCBE"/>
        <path d="M3,4 l1.6,2.6 l1.6,-2.6" fill="none" stroke="#968E7C" strokeWidth=".8"/>
        <path d="M11,9 l1.6,2.6 l1.6,-2.6" fill="none" stroke="#968E7C" strokeWidth=".8"/>
        <path d="M7,12.5 l1.3,2.1 l1.3,-2.1" fill="none" stroke="#968E7C" strokeWidth=".7"/>
        <circle cx="14" cy="3" r=".7" fill="#968E7C"/>
        <circle cx="5" cy="11" r=".7" fill="#968E7C"/>
      </pattern>
      <pattern id="p-lapilli" width="22" height="20" patternUnits="userSpaceOnUse">
        <rect width="22" height="20" fill="#C2B6A8"/>
        <circle cx="5" cy="5" r="2.7" fill="#9C8C76" stroke="#766850" strokeWidth=".7"/>
        <polygon points="13,3 17.5,4 17.5,8.5 13,9.5 11,6" fill="#9C8C76" stroke="#766850" strokeWidth=".7"/>
        <circle cx="16" cy="14" r="2.9" fill="#9C8C76" stroke="#766850" strokeWidth=".7"/>
        <polygon points="3,13 7.5,12 8.5,16.5 3.5,18.5" fill="#9C8C76" stroke="#766850" strokeWidth=".7"/>
        <path d="M9,10 l1.1,1.8 l1.1,-1.8" fill="none" stroke="#766850" strokeWidth=".7"/>
      </pattern>
      <pattern id="p-blocktuff" width="32" height="28" patternUnits="userSpaceOnUse">
        <rect width="32" height="28" fill="#BAAE9E"/>
        <polygon points="3,3 13,2 16,11 8,15 1,9" fill="#988870" stroke="#6C5E48" strokeWidth="1"/>
        <ellipse cx="23" cy="9" rx="7" ry="4" fill="#988870" stroke="#6C5E48" strokeWidth="1" transform="rotate(-20 23 9)"/>
        <polygon points="18,17 28,16 30,25 21,27 16,22" fill="#988870" stroke="#6C5E48" strokeWidth="1"/>
        <path d="M5,21 l1.3,2.1 l1.3,-2.1" fill="none" stroke="#6C5E48" strokeWidth=".8"/>
      </pattern>
      <pattern id="p-agglom" width="30" height="26" patternUnits="userSpaceOnUse">
        <rect width="30" height="26" fill="#A89684"/>
        <circle cx="8" cy="8" r="6.5" fill="#897560" stroke="#665542" strokeWidth="1.1"/>
        <ellipse cx="22" cy="17" rx="7" ry="6" fill="#897560" stroke="#665542" strokeWidth="1.1"/>
        <circle cx="26" cy="4" r="4" fill="#897560" stroke="#665542" strokeWidth=".9"/>
        <ellipse cx="4" cy="22" rx="5" ry="4" fill="#897560" stroke="#665542" strokeWidth=".9"/>
      </pattern>
      <pattern id="p-vbrecc" width="24" height="22" patternUnits="userSpaceOnUse">
        <rect width="24" height="22" fill="#9C8C7C"/>
        <polygon points="2,2 9,1 11,8 4,11 1,6" fill="#7E6E5C" stroke="#584A3A" strokeWidth=".9"/>
        <polygon points="14,5 21,4 22,12 16,15 12,10" fill="#7E6E5C" stroke="#584A3A" strokeWidth=".9"/>
        <polygon points="5,14 12,13 13,20 6,21" fill="#7E6E5C" stroke="#584A3A" strokeWidth=".9"/>
        <polygon points="16,17 22,16 23,21 17,22" fill="#7E6E5C" stroke="#584A3A" strokeWidth=".7"/>
      </pattern>

      {/* ── Volcaniclásticas / epiclásticas ── */}
      <pattern id="p-tuffite" width="20" height="14" patternUnits="userSpaceOnUse">
        <rect width="20" height="14" fill="#BCB29C"/>
        <line x1="0" y1="7" x2="20" y2="7" stroke="#8C8064" strokeWidth=".6"/>
        <line x1="0" y1="13.5" x2="20" y2="13.5" stroke="#8C8064" strokeWidth=".5" strokeDasharray="3,2"/>
        <path d="M3,2 l1.2,2 l1.2,-2" fill="none" stroke="#8C8064" strokeWidth=".7"/>
        <circle cx="12" cy="3" r=".9" fill="#8C8064"/>
        <path d="M14,9 l1.2,2 l1.2,-2" fill="none" stroke="#8C8064" strokeWidth=".7"/>
        <circle cx="6" cy="10" r=".9" fill="#8C8064"/>
      </pattern>
      <pattern id="p-lapillite" width="22" height="18" patternUnits="userSpaceOnUse">
        <rect width="22" height="18" fill="#B4A48C"/>
        <circle cx="5" cy="5" r="2.8" fill="#8C7C64" stroke="#5E5040" strokeWidth=".8"/>
        <circle cx="14" cy="4" r="2.4" fill="#8C7C64" stroke="#5E5040" strokeWidth=".7"/>
        <circle cx="9" cy="11" r="2.6" fill="#8C7C64" stroke="#5E5040" strokeWidth=".8"/>
        <circle cx="18" cy="12" r="2.5" fill="#8C7C64" stroke="#5E5040" strokeWidth=".7"/>
        <circle cx="4" cy="15" r="2.2" fill="#8C7C64" stroke="#5E5040" strokeWidth=".7"/>
      </pattern>
      <pattern id="p-epiclas" width="22" height="16" patternUnits="userSpaceOnUse">
        <rect width="22" height="16" fill="#B0A488"/>
        <line x1="0" y1="8" x2="22" y2="8" stroke="#847858" strokeWidth=".5" strokeDasharray="4,2"/>
        <ellipse cx="5" cy="4" rx="3.2" ry="2.4" fill="#908452" stroke="#6C6042" strokeWidth=".7"/>
        <ellipse cx="15" cy="5" rx="3.6" ry="2.6" fill="#908452" stroke="#6C6042" strokeWidth=".7"/>
        <ellipse cx="9" cy="12" rx="3.4" ry="2.5" fill="#908452" stroke="#6C6042" strokeWidth=".7"/>
        <ellipse cx="18" cy="12" rx="2.8" ry="2.2" fill="#908452" stroke="#6C6042" strokeWidth=".7"/>
      </pattern>
      <pattern id="p-epibrecc" width="22" height="18" patternUnits="userSpaceOnUse">
        <rect width="22" height="18" fill="#A89880"/>
        <line x1="0" y1="9" x2="22" y2="9" stroke="#7C7054" strokeWidth=".5" strokeDasharray="4,3"/>
        <polygon points="2,2 8,1 9,6 3,8" fill="#8A7C5E" stroke="#64583E" strokeWidth=".8"/>
        <polygon points="13,2 19,3 19,7 13,8 11,5" fill="#8A7C5E" stroke="#64583E" strokeWidth=".8"/>
        <polygon points="4,11 10,10 11,15 5,17" fill="#8A7C5E" stroke="#64583E" strokeWidth=".8"/>
        <polygon points="14,11 20,11 21,16 15,17" fill="#8A7C5E" stroke="#64583E" strokeWidth=".7"/>
      </pattern>

      {/* ── Intrusivas plutónicas (serie QAP, félsica → máfica) ── */}
      {/* Álcali-feldespato granito: muy félsico, FK rosado dominante + cuarzo */}
      <pattern id="p-afgran" width="14" height="14" patternUnits="userSpaceOnUse">
        <rect width="14" height="14" fill="#E4CEC6"/>
        <ellipse cx="3" cy="4" rx="1.7" ry="1.1" fill="#D8A890" transform="rotate(30 3 4)"/>
        <ellipse cx="10" cy="8" rx="1.6" ry="1" fill="#D29E86" transform="rotate(-40 10 8)"/>
        <ellipse cx="6" cy="11" rx="1.3" ry=".9" fill="#9C9C98" transform="rotate(15 6 11)"/>
        <circle cx="11" cy="3" r=".7" fill="#4A4040"/>
      </pattern>
      <pattern id="p-gran" width="14" height="14" patternUnits="userSpaceOnUse">
        <rect width="14" height="14" fill="#D5C8C0"/>
        <ellipse cx="3" cy="4" rx="1.5" ry="1" fill="#7A7A7A" transform="rotate(30 3 4)"/>
        <ellipse cx="9" cy="8" rx="2" ry="1.2" fill="#332D2D" transform="rotate(60 9 8)"/>
        <ellipse cx="5" cy="11" rx="1.2" ry=".8" fill="#B0A090" transform="rotate(-20 5 11)"/>
        <ellipse cx="11" cy="3" rx="1.3" ry=".7" fill="#8E8E8E" transform="rotate(45 11 3)"/>
      </pattern>
      {/* Sienita: FK rosado dominante, sin cuarzo, anfíbol oscuro */}
      <pattern id="p-syen" width="14" height="14" patternUnits="userSpaceOnUse">
        <rect width="14" height="14" fill="#DDC6C0"/>
        <ellipse cx="3" cy="4" rx="1.8" ry="1.1" fill="#D2A28E" transform="rotate(30 3 4)"/>
        <ellipse cx="10" cy="7" rx="1.7" ry="1.1" fill="#C89A86" transform="rotate(-45 10 7)"/>
        <ellipse cx="5" cy="11" rx="1.5" ry="1" fill="#CEA092" transform="rotate(20 5 11)"/>
        <ellipse cx="12" cy="12" rx="1.1" ry=".7" fill="#3A3632" transform="rotate(10 12 12)"/>
        <circle cx="11" cy="3" r=".7" fill="#2E2A28"/>
      </pattern>
      {/* Cuarzosienita: sienita + algo de cuarzo gris */}
      <pattern id="p-qsyen" width="14" height="14" patternUnits="userSpaceOnUse">
        <rect width="14" height="14" fill="#DECAC4"/>
        <ellipse cx="3" cy="4" rx="1.7" ry="1.1" fill="#D2A28E" transform="rotate(30 3 4)"/>
        <ellipse cx="10" cy="7" rx="1.5" ry="1" fill="#CA9C88" transform="rotate(-45 10 7)"/>
        <ellipse cx="6" cy="11" rx="1.4" ry=".9" fill="#9C9C98" transform="rotate(20 6 11)"/>
        <ellipse cx="2" cy="11" rx="1.1" ry=".8" fill="#8E8E8A" transform="rotate(-10 2 11)"/>
        <circle cx="12" cy="3" r=".7" fill="#332E2C"/>
      </pattern>
      {/* Monzonita: FK rosado + plagioclasa blanca en igual proporción, sin cuarzo */}
      <pattern id="p-monz" width="14" height="14" patternUnits="userSpaceOnUse">
        <rect width="14" height="14" fill="#CFC6C0"/>
        <ellipse cx="3" cy="4" rx="1.6" ry="1" fill="#CC9E8A" transform="rotate(30 3 4)"/>
        <ellipse cx="10" cy="7" rx="1.6" ry="1" fill="#E2E0DA" transform="rotate(-45 10 7)"/>
        <ellipse cx="5" cy="11" rx="1.4" ry=".9" fill="#C89A86" transform="rotate(20 5 11)"/>
        <ellipse cx="11" cy="11" rx="1.2" ry=".8" fill="#DEDCD6" transform="rotate(-10 11 11)"/>
        <circle cx="12" cy="3" r=".8" fill="#322C2A"/>
        <circle cx="6" cy="7" r=".7" fill="#3A3430"/>
      </pattern>
      {/* Cuarzomonzonita: monzonita + cuarzo gris (clásica de pórfidos) */}
      <pattern id="p-qmonz" width="14" height="14" patternUnits="userSpaceOnUse">
        <rect width="14" height="14" fill="#D0C6C0"/>
        <ellipse cx="3" cy="4" rx="1.6" ry="1" fill="#CC9E8A" transform="rotate(30 3 4)"/>
        <ellipse cx="10" cy="7" rx="1.5" ry="1" fill="#E0DED8" transform="rotate(-45 10 7)"/>
        <ellipse cx="6" cy="11" rx="1.3" ry=".9" fill="#9A9A96" transform="rotate(20 6 11)"/>
        <ellipse cx="2" cy="10" rx="1.1" ry=".8" fill="#C89A86" transform="rotate(-10 2 10)"/>
        <circle cx="12" cy="3" r=".8" fill="#322C2A"/>
        <circle cx="9" cy="12" r=".7" fill="#3A3430"/>
      </pattern>
      {/* Monzodiorita: más máfica, plagioclasa gris + máficos abundantes, tinte rosado tenue */}
      <pattern id="p-monzdi" width="13" height="13" patternUnits="userSpaceOnUse">
        <rect width="13" height="13" fill="#BFC0B8"/>
        <ellipse cx="3" cy="4" rx="1.5" ry="1" fill="#C49888" transform="rotate(30 3 4)"/>
        <circle cx="9" cy="7" r="1.3" fill="#2E2A28"/>
        <circle cx="5" cy="11" r="1.1" fill="#3A3632"/>
        <ellipse cx="11" cy="11" rx="1.2" ry=".8" fill="#D8D6CE" transform="rotate(-15 11 11)"/>
        <circle cx="11" cy="3" r="1" fill="#262220"/>
      </pattern>
      <pattern id="p-grdior" width="14" height="14" patternUnits="userSpaceOnUse">
        <rect width="14" height="14" fill="#CFCEC8"/>
        <ellipse cx="3" cy="4" rx="1.5" ry="1" fill="#9A9A96" transform="rotate(30 3 4)"/>
        <ellipse cx="9" cy="8" rx="2" ry="1.2" fill="#3A3636" transform="rotate(60 9 8)"/>
        <ellipse cx="5" cy="11" rx="1.3" ry=".8" fill="#7A7672" transform="rotate(-20 5 11)"/>
        <ellipse cx="11" cy="3" rx="1.3" ry=".7" fill="#4A4646" transform="rotate(45 11 3)"/>
        <ellipse cx="12" cy="11" rx="1.1" ry=".7" fill="#8E8E8A" transform="rotate(10 12 11)"/>
      </pattern>
      <pattern id="p-tonal" width="14" height="14" patternUnits="userSpaceOnUse">
        <rect width="14" height="14" fill="#BEC0BC"/>
        <ellipse cx="3" cy="4" rx="1.6" ry="1" fill="#3E3A3A" transform="rotate(35 3 4)"/>
        <ellipse cx="9" cy="7" rx="1.8" ry="1.1" fill="#5A5656" transform="rotate(-50 9 7)"/>
        <ellipse cx="5" cy="11" rx="1.4" ry=".9" fill="#2E2A2A" transform="rotate(20 5 11)"/>
        <ellipse cx="11" cy="11" rx="1.3" ry=".8" fill="#6E6A6A" transform="rotate(-15 11 11)"/>
        <ellipse cx="12" cy="3" rx="1.1" ry=".7" fill="#888884" transform="rotate(40 12 3)"/>
      </pattern>
      <pattern id="p-dior" width="12" height="12" patternUnits="userSpaceOnUse">
        <rect width="12" height="12" fill="#B6B8B4"/>
        <circle cx="2" cy="3" r="1.3" fill="#262222"/>
        <circle cx="7" cy="2" r="1" fill="#E8E8E2"/>
        <circle cx="10" cy="5" r="1.4" fill="#2A2626"/>
        <circle cx="4" cy="7" r="1.1" fill="#EDEDE6"/>
        <circle cx="8" cy="9" r="1.3" fill="#302C2C"/>
        <circle cx="2" cy="10" r="1" fill="#E4E4DE"/>
        <circle cx="11" cy="10" r="1" fill="#3A3636"/>
      </pattern>
      {/* Monzogabro: máfico oscuro, plagioclasa clara + piroxeno + FK rosado tenue */}
      <pattern id="p-monzgb" width="16" height="16" patternUnits="userSpaceOnUse">
        <rect width="16" height="16" fill="#565A52"/>
        <rect x="2" y="3" width="4" height="1.6" fill="#C6CABF" transform="rotate(25 4 3.8)"/>
        <rect x="9" y="6" width="4" height="1.5" fill="#C0A89C" transform="rotate(-40 11 6.8)"/>
        <rect x="4" y="11" width="3.6" height="1.4" fill="#BEC2BA" transform="rotate(15 5.8 11.7)"/>
        <circle cx="12" cy="3" r="1.4" fill="#2A2E2A"/>
        <circle cx="7" cy="8" r="1.2" fill="#24281F"/>
        <circle cx="13" cy="13" r="1.1" fill="#2A2E2A"/>
      </pattern>
      <pattern id="p-gabbro" width="16" height="16" patternUnits="userSpaceOnUse">
        <rect width="16" height="16" fill="#494D4A"/>
        <rect x="2" y="3" width="4" height="1.6" fill="#C8CCC4" transform="rotate(25 4 3.8)"/>
        <rect x="9" y="6" width="4.5" height="1.6" fill="#BCC0B8" transform="rotate(-40 11 6.8)"/>
        <rect x="4" y="11" width="3.6" height="1.4" fill="#C0C4BC" transform="rotate(15 5.8 11.7)"/>
        <rect x="11" y="12" width="3" height="1.3" fill="#AEB2AA" transform="rotate(60 12.5 12.6)"/>
        <circle cx="13" cy="3" r="1.4" fill="#2A2E2C"/>
        <circle cx="7" cy="8" r="1.2" fill="#222624"/>
      </pattern>

      {/* ── Intrusivas hipabisales / subvolcánicas ── */}
      <pattern id="p-porph" width="20" height="20" patternUnits="userSpaceOnUse">
        <rect width="20" height="20" fill="#C6BCB0"/>
        <circle cx="3" cy="6" r=".6" fill="#9A8E7E"/>
        <circle cx="14" cy="3" r=".6" fill="#9A8E7E"/>
        <circle cx="8" cy="16" r=".6" fill="#9A8E7E"/>
        <circle cx="17" cy="12" r=".6" fill="#9A8E7E"/>
        <rect x="5" y="8" width="5" height="2.4" fill="#EFE9DC" stroke="#8C7E68" strokeWidth=".5" transform="rotate(20 7.5 9.2)"/>
        <rect x="12" y="13" width="4.4" height="2.2" fill="#EFE9DC" stroke="#8C7E68" strokeWidth=".5" transform="rotate(-35 14 14)"/>
        <rect x="13" y="5" width="3.6" height="2" fill="#E6DECF" stroke="#8C7E68" strokeWidth=".5" transform="rotate(50 15 6)"/>
      </pattern>
      <pattern id="p-svdike" width="16" height="14" patternUnits="userSpaceOnUse">
        <rect width="16" height="14" fill="#8E948A"/>
        <rect x="3" y="3" width="3.2" height="1.4" fill="#D2D6CC" transform="rotate(30 4.6 3.7)"/>
        <rect x="10" y="7" width="3" height="1.3" fill="#C8CCC2" transform="rotate(-40 11.5 7.6)"/>
        <rect x="6" y="10" width="2.6" height="1.2" fill="#CED2C8" transform="rotate(15 7.3 10.6)"/>
        <circle cx="12" cy="3" r=".8" fill="#5E645C"/>
        <circle cx="3" cy="11" r=".8" fill="#5E645C"/>
        <circle cx="14" cy="12" r=".7" fill="#5E645C"/>
      </pattern>

      {/* ── Metamórficas (por textura) ── */}
      <pattern id="p-slate" width="8" height="8" patternUnits="userSpaceOnUse">
        <rect width="8" height="8" fill="#5A5E64"/>
        <line x1="-2" y1="6" x2="6" y2="-2" stroke="#363A40" strokeWidth=".7"/>
        <line x1="0" y1="8" x2="8" y2="0" stroke="#363A40" strokeWidth=".7"/>
        <line x1="2" y1="10" x2="10" y2="2" stroke="#363A40" strokeWidth=".7"/>
        <line x1="4" y1="8" x2="8" y2="4" stroke="#474B52" strokeWidth=".5"/>
      </pattern>
      <pattern id="p-phyll" width="20" height="6" patternUnits="userSpaceOnUse">
        <rect width="20" height="6" fill="#7E8880"/>
        <path d="M0,3 Q5,1.6 10,3 Q15,4.4 20,3" fill="none" stroke="#566058" strokeWidth=".7"/>
        <path d="M0,5.5 Q5,4.2 10,5.5 Q15,6.8 20,5.5" fill="none" stroke="#9AA49C" strokeWidth=".5"/>
      </pattern>
      <pattern id="p-schist" width="22" height="12" patternUnits="userSpaceOnUse">
        <rect width="22" height="12" fill="#8A8E84"/>
        <path d="M0,3 Q5.5,1 11,3 Q16.5,5 22,3" fill="none" stroke="#565A50" strokeWidth=".8"/>
        <path d="M0,9 Q5.5,7 11,9 Q16.5,11 22,9" fill="none" stroke="#565A50" strokeWidth=".8"/>
        <ellipse cx="7" cy="6" rx="2.6" ry="1.1" fill="#C8CCC0" stroke="#5E6258" strokeWidth=".5" transform="rotate(-8 7 6)"/>
        <ellipse cx="16" cy="6.5" rx="2.2" ry="1" fill="#C8CCC0" stroke="#5E6258" strokeWidth=".5" transform="rotate(6 16 6.5)"/>
      </pattern>
      <pattern id="p-gneiss" width="24" height="16" patternUnits="userSpaceOnUse">
        <rect width="24" height="16" fill="#C4BEB2"/>
        <path d="M0,4 Q6,2 12,4 Q18,6 24,4 L24,8 Q18,10 12,8 Q6,6 0,8 Z" fill="#8A8076"/>
        <path d="M0,12 Q6,10.5 12,12 Q18,13.5 24,12" fill="none" stroke="#6E6458" strokeWidth="1"/>
        <ellipse cx="8" cy="13.5" rx="2.4" ry="1.2" fill="#E2DCCE" stroke="#8A8076" strokeWidth=".5"/>
      </pattern>
      <pattern id="p-amphib" width="16" height="16" patternUnits="userSpaceOnUse">
        <rect width="16" height="16" fill="#34403A"/>
        <line x1="2" y1="2" x2="6" y2="5" stroke="#1E2620" strokeWidth="1.2"/>
        <line x1="10" y1="3" x2="13" y2="8" stroke="#1E2620" strokeWidth="1.2"/>
        <line x1="4" y1="10" x2="8" y2="14" stroke="#1E2620" strokeWidth="1.2"/>
        <line x1="11" y1="11" x2="14" y2="15" stroke="#1E2620" strokeWidth="1.2"/>
        <rect x="6" y="7" width="2.4" height="1" fill="#A8B0A0" transform="rotate(30 7.2 7.5)"/>
        <rect x="12" y="5" width="2" height=".9" fill="#A8B0A0" transform="rotate(-20 13 5.4)"/>
      </pattern>
      {/* FGDC 702 — Quartzite: random short dashes at angles */}
      <pattern id="p-quartzite" width="14" height="14" patternUnits="userSpaceOnUse">
        <rect width="14" height="14" fill="#CCCCC4"/>
        <line x1="2" y1="3" x2="5" y2="2" stroke="#74746C" strokeWidth="1"/>
        <line x1="8" y1="6" x2="11" y2="8" stroke="#74746C" strokeWidth="1"/>
        <line x1="3" y1="10" x2="6" y2="12" stroke="#74746C" strokeWidth="1"/>
        <line x1="10" y1="2" x2="12" y2="4" stroke="#74746C" strokeWidth=".8"/>
        <line x1="6" y1="7" x2="8" y2="5" stroke="#74746C" strokeWidth=".8"/>
        <line x1="11" y1="12" x2="14" y2="11" stroke="#74746C" strokeWidth=".8"/>
      </pattern>
      {/* Marble: recrystallized brick + mosaic */}
      <pattern id="p-marble" width="16" height="14" patternUnits="userSpaceOnUse">
        <rect width="16" height="14" fill="#D8D8D0"/>
        <path d="M0,5 Q4,3 8,5 Q12,7 16,5" fill="none" stroke="#9898A0" strokeWidth=".6"/>
        <path d="M0,10 Q4,8 8,10 Q12,12 16,10" fill="none" stroke="#9898A0" strokeWidth=".6"/>
        <polygon points="3,2 6,1 7,4 4,5" fill="none" stroke="#A8A8B0" strokeWidth=".4"/>
        <polygon points="10,7 13,6 14,9 11,10" fill="none" stroke="#A8A8B0" strokeWidth=".4"/>
        <polygon points="5,9 8,8 9,11 6,12" fill="none" stroke="#A8A8B0" strokeWidth=".4"/>
      </pattern>
      {/* Hornfels / cornubianita: dense speckled, dark */}
      <pattern id="p-hornfels" width="10" height="10" patternUnits="userSpaceOnUse">
        <rect width="10" height="10" fill="#686860"/>
        <circle cx="2" cy="2" r=".8" fill="#4A4A44"/><circle cx="7" cy="3" r=".9" fill="#4A4A44"/>
        <circle cx="4" cy="7" r=".9" fill="#4A4A44"/><circle cx="9" cy="8" r=".8" fill="#4A4A44"/>
        <circle cx="1" cy="5" r=".6" fill="#565650"/><circle cx="6" cy="9" r=".6" fill="#565650"/>
        <rect x="7" y="5" width="2" height=".8" fill="#888880" transform="rotate(30 8 5.4)"/>
      </pattern>
      {/* FGDC 710 — Serpentinite: wavy serpentine pattern */}
      <pattern id="p-serpent" width="16" height="12" patternUnits="userSpaceOnUse">
        <rect width="16" height="12" fill="#4A6050"/>
        <path d="M0,3 Q4,1 8,3 Q12,5 16,3" fill="none" stroke="#2E3E34" strokeWidth=".9"/>
        <path d="M0,7 Q4,5 8,7 Q12,9 16,7" fill="none" stroke="#2E3E34" strokeWidth=".9"/>
        <path d="M0,11 Q4,9 8,11 Q12,13 16,11" fill="none" stroke="#2E3E34" strokeWidth=".9"/>
        <ellipse cx="5" cy="5" rx="1.8" ry=".8" fill="#3A5244" transform="rotate(-10 5 5)"/>
        <ellipse cx="12" cy="9" rx="1.6" ry=".7" fill="#3A5244" transform="rotate(10 12 9)"/>
      </pattern>

      {/* ── Cubierto / sin afloramiento ── */}
      {/* ── Sedimentos no consolidados (sueltos) ── */}
      <pattern id="p-gravel" width="22" height="18" patternUnits="userSpaceOnUse">
        <rect width="22" height="18" fill="#F3E6C4"/>
        <ellipse cx="6" cy="5" rx="4.5" ry="3.2" fill="#FFF8E6" stroke="#7A5A20" strokeWidth=".9"/>
        <ellipse cx="16" cy="12" rx="4.8" ry="3.6" fill="#FFF8E6" stroke="#7A5A20" strokeWidth=".9"/>
        <circle cx="4" cy="14" r="2" fill="#FFF8E6" stroke="#7A5A20" strokeWidth=".8"/>
        <circle cx="16" cy="3" r="1" fill="#7A5A20"/><circle cx="10" cy="11" r=".8" fill="#7A5A20"/>
      </pattern>
      <pattern id="p-boulders" width="34" height="28" patternUnits="userSpaceOnUse">
        <rect width="34" height="28" fill="#EBDCB4"/>
        <ellipse cx="10" cy="9" rx="8" ry="6.5" fill="#FFF8E6" stroke="#6A4A14" strokeWidth="1.1"/>
        <ellipse cx="25" cy="20" rx="7.5" ry="6" fill="#FFF8E6" stroke="#6A4A14" strokeWidth="1.1"/>
        <circle cx="27" cy="6" r="2.4" fill="#FFF8E6" stroke="#6A4A14" strokeWidth=".8"/>
        <circle cx="8" cy="22" r="2.8" fill="#FFF8E6" stroke="#6A4A14" strokeWidth=".8"/>
      </pattern>
      <pattern id="p-lsand" width="10" height="10" patternUnits="userSpaceOnUse">
        <rect width="10" height="10" fill="#FBEDB4"/>
        <circle cx="2" cy="2" r=".8" fill="#9A7418"/><circle cx="7" cy="5" r=".8" fill="#9A7418"/>
        <circle cx="3" cy="8" r=".8" fill="#9A7418"/>
      </pattern>
      <pattern id="p-lsilt" width="12" height="8" patternUnits="userSpaceOnUse">
        <rect width="12" height="8" fill="#E6D9B8"/>
        <line x1="1" y1="2" x2="6" y2="2" stroke="#7A6238" strokeWidth=".8"/>
        <circle cx="9" cy="2" r=".7" fill="#7A6238"/><circle cx="3" cy="6" r=".7" fill="#7A6238"/>
        <line x1="6" y1="6" x2="11" y2="6" stroke="#7A6238" strokeWidth=".8"/>
      </pattern>
      <pattern id="p-lclay" width="14" height="5" patternUnits="userSpaceOnUse">
        <rect width="14" height="5" fill="#C9D0C4"/>
        <line x1="1" y1="2.5" x2="10" y2="2.5" stroke="#4E6456" strokeWidth=".8"/>
      </pattern>
      {/* Clases CDC no siliciclásticas (no consolidadas) */}
      <pattern id="p-nc-c-a" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#CFE0EE"/><circle cx="4" cy="5" r="0.9" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/><circle cx="13" cy="12" r="0.9" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/><circle cx="19" cy="4" r="0.9" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/><circle cx="6" cy="18" r="0.9" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/><path d="M13,7 h9 M17.5,7 v5" fill="none" stroke="#4A4034" strokeWidth=".8"/></pattern>
      <pattern id="p-nc-c-f" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#CFE0EE"/><path d="M2,6 h7 M13,17 h7" fill="none" stroke="#4A4034" strokeWidth=".8"/><circle cx="16" cy="6" r="0.7" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/><circle cx="5" cy="17" r="0.7" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/><path d="M13,7 h9 M17.5,7 v5" fill="none" stroke="#4A4034" strokeWidth=".8"/></pattern>
      <pattern id="p-nc-c-g" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#CFE0EE"/><circle cx="6" cy="6" r="3.6" fill="none" stroke="#4A4034" strokeWidth=".8"/><circle cx="17" cy="16" r="4" fill="none" stroke="#4A4034" strokeWidth=".8"/><path d="M13,7 h9 M17.5,7 v5" fill="none" stroke="#4A4034" strokeWidth=".8"/></pattern>
      <pattern id="p-nc-c-i" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#CFE0EE"/><circle cx="5" cy="5" r="0.8" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/><circle cx="17" cy="17" r="0.8" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/><path d="M13,7 h9 M17.5,7 v5" fill="none" stroke="#4A4034" strokeWidth=".8"/></pattern>
      <pattern id="p-nc-c-l" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#CFE0EE"/><path d="M2,6 h5 M13,17 h5" fill="none" stroke="#4A4034" strokeWidth=".8"/><circle cx="16" cy="5" r="0.7" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/><path d="M13,7 h9 M17.5,7 v5" fill="none" stroke="#4A4034" strokeWidth=".8"/></pattern>
      <pattern id="p-nc-i-i" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#E4E0D8"/><circle cx="5" cy="5" r="0.8" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/><circle cx="17" cy="17" r="0.8" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/><path d="M16,8 q2,-3 4,0 q0,2 -2,3 v1" fill="none" stroke="#4A4034" strokeWidth=".8"/></pattern>
      <pattern id="p-nc-m-i" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#DCE0D2"/><circle cx="5" cy="5" r="0.8" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/><circle cx="17" cy="17" r="0.8" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/><path d="M15,6 l6,6" fill="none" stroke="#4A4034" strokeWidth=".8"/></pattern>
      <pattern id="p-nc-o-i" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#B9AC98"/><circle cx="5" cy="5" r="0.8" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/><circle cx="17" cy="17" r="0.8" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/><rect x="14" y="8" width="7" height="2.4" fill="#2B241C"/></pattern>
      <pattern id="p-nc-o-o" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#B9AC98"/><path d="M2,7 h8 M12,18 h8" fill="none" stroke="#4A4034" strokeWidth=".8"/><rect x="3" y="15" width="6" height="2" fill="#2B241C"/><rect x="14" y="8" width="7" height="2.4" fill="#2B241C"/></pattern>
      <pattern id="p-nc-p-a" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#D6E8C8"/><circle cx="4" cy="5" r="0.9" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/><circle cx="13" cy="12" r="0.9" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/><circle cx="19" cy="4" r="0.9" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/><circle cx="6" cy="18" r="0.9" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/><circle cx="18" cy="9" r="2" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/></pattern>
      <pattern id="p-nc-p-f" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#D6E8C8"/><path d="M2,6 h7 M13,17 h7" fill="none" stroke="#4A4034" strokeWidth=".8"/><circle cx="16" cy="6" r="0.7" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/><circle cx="5" cy="17" r="0.7" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/><circle cx="18" cy="9" r="2" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/></pattern>
      <pattern id="p-nc-p-g" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#D6E8C8"/><circle cx="6" cy="6" r="3.6" fill="none" stroke="#4A4034" strokeWidth=".8"/><circle cx="17" cy="16" r="4" fill="none" stroke="#4A4034" strokeWidth=".8"/><circle cx="18" cy="9" r="2" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/></pattern>
      <pattern id="p-nc-p-i" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#D6E8C8"/><circle cx="5" cy="5" r="0.8" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/><circle cx="17" cy="17" r="0.8" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/><circle cx="18" cy="9" r="2" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/></pattern>
      <pattern id="p-nc-p-l" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#D6E8C8"/><path d="M2,6 h5 M13,17 h5" fill="none" stroke="#4A4034" strokeWidth=".8"/><circle cx="16" cy="5" r="0.7" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/><circle cx="18" cy="9" r="2" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/></pattern>
      <pattern id="p-nc-s-a" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#F4D9E6"/><circle cx="4" cy="5" r="0.9" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/><circle cx="13" cy="12" r="0.9" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/><circle cx="19" cy="4" r="0.9" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/><circle cx="6" cy="18" r="0.9" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/><path d="M15,9 h6 M18,6 v6" fill="none" stroke="#4A4034" strokeWidth=".8"/></pattern>
      <pattern id="p-nc-s-g" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#F4D9E6"/><circle cx="6" cy="6" r="3.6" fill="none" stroke="#4A4034" strokeWidth=".8"/><circle cx="17" cy="16" r="4" fill="none" stroke="#4A4034" strokeWidth=".8"/><path d="M15,9 h6 M18,6 v6" fill="none" stroke="#4A4034" strokeWidth=".8"/></pattern>
      <pattern id="p-nc-s-i" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#F4D9E6"/><circle cx="5" cy="5" r="0.8" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/><circle cx="17" cy="17" r="0.8" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/><path d="M15,9 h6 M18,6 v6" fill="none" stroke="#4A4034" strokeWidth=".8"/></pattern>
      <pattern id="p-nc-s-l" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#F4D9E6"/><path d="M2,6 h5 M13,17 h5" fill="none" stroke="#4A4034" strokeWidth=".8"/><circle cx="16" cy="5" r="0.7" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/><path d="M15,9 h6 M18,6 v6" fill="none" stroke="#4A4034" strokeWidth=".8"/></pattern>
      <pattern id="p-pomez" width="34" height="30" patternUnits="userSpaceOnUse">
        <path d="M5,6 l5,-3 l5,2 l1,5 l-6,2 l-5,-2 z M22,20 l4,-3 l5,2 l0,5 l-6,2 z" fill="#FFFFFF" stroke="#4A1530" strokeWidth=".9" strokeLinejoin="round" />
      </pattern>
      <pattern id="p-nc-v-a" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#D9CBE3"/><circle cx="4" cy="5" r="0.9" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/><circle cx="13" cy="12" r="0.9" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/><circle cx="19" cy="4" r="0.9" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/><circle cx="6" cy="18" r="0.9" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/><path d="M16,8 l2,4 l2,-4" fill="none" stroke="#4A4034" strokeWidth=".8"/></pattern>
      <pattern id="p-nc-v-b" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#D9CBE3"/><circle cx="9" cy="9" r="7" fill="none" stroke="#4A4034" strokeWidth=".8"/><circle cx="18" cy="19" r="4" fill="none" stroke="#4A4034" strokeWidth=".8"/><path d="M16,8 l2,4 l2,-4" fill="none" stroke="#4A4034" strokeWidth=".8"/></pattern>
      <pattern id="p-nc-v-c" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#D9CBE3"/><path d="M2,6 h9 M12,17 h9" fill="none" stroke="#4A4034" strokeWidth=".8"/><path d="M16,8 l2,4 l2,-4" fill="none" stroke="#4A4034" strokeWidth=".8"/></pattern>
      <pattern id="p-nc-v-f" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#D9CBE3"/><path d="M2,6 h7 M13,17 h7" fill="none" stroke="#4A4034" strokeWidth=".8"/><circle cx="16" cy="6" r="0.7" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/><circle cx="5" cy="17" r="0.7" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/><path d="M16,8 l2,4 l2,-4" fill="none" stroke="#4A4034" strokeWidth=".8"/></pattern>
      <pattern id="p-nc-v-g" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#D9CBE3"/><circle cx="6" cy="6" r="3.6" fill="none" stroke="#4A4034" strokeWidth=".8"/><circle cx="17" cy="16" r="4" fill="none" stroke="#4A4034" strokeWidth=".8"/><path d="M16,8 l2,4 l2,-4" fill="none" stroke="#4A4034" strokeWidth=".8"/></pattern>
      <pattern id="p-nc-v-i" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#D9CBE3"/><circle cx="5" cy="5" r="0.8" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/><circle cx="17" cy="17" r="0.8" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/><path d="M16,8 l2,4 l2,-4" fill="none" stroke="#4A4034" strokeWidth=".8"/></pattern>
      <pattern id="p-nc-v-l" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#D9CBE3"/><path d="M2,6 h5 M13,17 h5" fill="none" stroke="#4A4034" strokeWidth=".8"/><circle cx="16" cy="5" r="0.7" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/><path d="M16,8 l2,4 l2,-4" fill="none" stroke="#4A4034" strokeWidth=".8"/></pattern>
      <pattern id="p-nc-x-f" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#F2E3D0"/><path d="M2,6 h7 M13,17 h7" fill="none" stroke="#4A4034" strokeWidth=".8"/><circle cx="16" cy="6" r="0.7" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/><circle cx="5" cy="17" r="0.7" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/><path d="M15,11 l3,-5 l3,5 z" fill="none" stroke="#4A4034" strokeWidth=".8"/></pattern>
      <pattern id="p-nc-x-i" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#F2E3D0"/><circle cx="5" cy="5" r="0.8" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/><circle cx="17" cy="17" r="0.8" fill="#4A4034" stroke="#4A4034" strokeWidth=".8"/><path d="M15,11 l3,-5 l3,5 z" fill="none" stroke="#4A4034" strokeWidth=".8"/></pattern>
      <pattern id="p-lmud" width="12" height="8" patternUnits="userSpaceOnUse"><rect width="12" height="8" fill="#D5CFB8"/><line x1="1" y1="2" x2="8" y2="2" stroke="#63603F" strokeWidth=".8"/><circle cx="10" cy="6" r=".7" fill="#63603F"/></pattern>
      <pattern id="p-lindif" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#EDE7D6"/><circle cx="3" cy="3" r=".7" fill="#777060"/></pattern>
      <pattern id="p-fill" width="18" height="16" patternUnits="userSpaceOnUse">
        <rect width="18" height="16" fill="#D9D5D0"/>
        <path d="M2,3 l5,2 l-3,3 z M11,9 l5,-1 l-1,5 z M13,1 l3,3" fill="none" stroke="#55504A" strokeWidth=".9"/>
        <circle cx="4" cy="13" r="1" fill="#55504A"/>
      </pattern>

      <pattern id="p-rockund" width="30" height="26" patternUnits="userSpaceOnUse">
        <rect width="30" height="26" fill="#C9C3CC"/>
        <path d="M0,7 L9,4 L17,9 L30,7 M9,4 L7,-1 M17,9 L14,18 L22,26 M14,18 L0,20 M30,20 L23,17 L14,18 M7,25 L6,19.3" fill="none" stroke="#5F5866" strokeWidth=".9" strokeLinejoin="round"/>
      </pattern>
      <pattern id="p-covered" width="10" height="10" patternUnits="userSpaceOnUse">
        <rect width="10" height="10" fill="#E6E1D6"/>
        <line x1="-5" y1="5" x2="5" y2="-5" stroke="#9C9080" strokeWidth="1.1"/>
        <line x1="0" y1="10" x2="10" y2="0" stroke="#9C9080" strokeWidth="1.1"/>
        <line x1="5" y1="15" x2="15" y2="5" stroke="#9C9080" strokeWidth="1.1"/>
      </pattern>

      {/* ── Modificadores de zona (overlay semitransparente sobre litología) ── */}
      <pattern id="mod-paleosuelo" width="10" height="8" patternUnits="userSpaceOnUse">
        <circle cx="2.5" cy="3" r="1.4" fill="#6B4D10"/>
        <circle cx="7.5" cy="1.5" r="1.0" fill="#6B4D10"/>
        <circle cx="5" cy="6.5" r="1.6" fill="#6B4D10"/>
        <circle cx="9" cy="5" r="1.1" fill="#6B4D10"/>
        <circle cx="1" cy="7" r="0.7" fill="#5A3D08"/>
      </pattern>
      <pattern id="mod-trazas" width="14" height="10" patternUnits="userSpaceOnUse">
        <path d="M0,5 Q2,2 4,5 Q6,8 8,5 Q10,2 12,5" stroke="#5C3D1A" strokeWidth="1.4" fill="none"/>
        <circle cx="0" cy="5" r="1" fill="#5C3D1A"/>
        <circle cx="12" cy="5" r="1" fill="#5C3D1A"/>
      </pattern>
      <pattern id="mod-bioturbacion" width="12" height="12" patternUnits="userSpaceOnUse">
        <ellipse cx="6" cy="4" rx="4" ry="2" stroke="#7A5830" strokeWidth="1" fill="none"/>
        <line x1="6" y1="2" x2="6" y2="10" stroke="#7A5830" strokeWidth="0.8"/>
        <ellipse cx="3" cy="9" rx="2.5" ry="1.5" stroke="#7A5830" strokeWidth="0.8" fill="none"/>
      </pattern>
      <pattern id="mod-oxidacion" width="8" height="8" patternUnits="userSpaceOnUse">
        <line x1="0" y1="4" x2="8" y2="4" stroke="#C0391B" strokeWidth="0.8"/>
        <line x1="4" y1="0" x2="4" y2="8" stroke="#C0391B" strokeWidth="0.5"/>
        <circle cx="4" cy="4" r="1" fill="#C0391B"/>
      </pattern>
      <pattern id="mod-cemento-calc" width="10" height="8" patternUnits="userSpaceOnUse">
        <line x1="0" y1="0" x2="10" y2="0" stroke="#7AAEDB" strokeWidth="0.8"/>
        <line x1="0" y1="4" x2="10" y2="4" stroke="#7AAEDB" strokeWidth="0.5"/>
        <circle cx="5" cy="2" r="0.9" fill="#2D7BA8"/>
      </pattern>
      <pattern id="mod-silice" width="10" height="10" patternUnits="userSpaceOnUse">
        <polygon points="5,1 9,8 1,8" stroke="#9A8E78" strokeWidth="0.9" fill="none"/>
        <polygon points="5,3 7.5,7.5 2.5,7.5" fill="#9A8E78" fillOpacity="0.3"/>
      </pattern>
      <pattern id="mod-nodulos" width="14" height="10" patternUnits="userSpaceOnUse">
        <ellipse cx="4" cy="5" rx="3" ry="2.5" stroke="#6B5C3E" strokeWidth="1" fill="#B8A882" fillOpacity="0.45"/>
        <ellipse cx="11" cy="5" rx="2.5" ry="2" stroke="#6B5C3E" strokeWidth="0.8" fill="#B8A882" fillOpacity="0.35"/>
      </pattern>
      <pattern id="mod-carbon" width="8" height="6" patternUnits="userSpaceOnUse">
        <rect width="8" height="6" fill="#2C2C2A"/>
        <line x1="0" y1="2" x2="8" y2="2" stroke="#5F5E5A" strokeWidth="0.5"/>
        <line x1="0" y1="4.5" x2="8" y2="4.5" stroke="#B8A882" strokeWidth="0.3"/>
      </pattern>
    </defs>
  );
}

// ── Disposición de la columna dibujada ──
// La columna litológica está fija en CX; las pistas se apilan hacia ambos lados y solo
// aparecen las que tienen datos. El `viewBox` parte en x0 (puede ser negativo).
const ALTO_LINEA = 14, LEY_COLS = 3, LEY_FILA = 20;
// Ancho real de un rótulo de la leyenda (11 px, la misma letra de la página)
let ctxLeyenda;
const anchoLeyenda = t => {
  ctxLeyenda = ctxLeyenda || document.createElement("canvas").getContext("2d");
  ctxLeyenda.font = `11px ${getComputedStyle(document.body).fontFamily}`;
  return ctxLeyenda.measureText(t).width;
};
function pistas(units, samples, sondaje, conAgua) {
  const con = f => units.some(f), P = {};
  let x = CX - 6;
  if (samples.length) { P.muestras = x - SAW; x = P.muestras - 6; }
  P.eje = x; x -= 40;
  if (con(u => (u.formation || "").trim())) x = P.fm = x - FMW;
  if (con(u => (u.age || "").trim()))       x = P.edad = x - AGW;
  P.x0 = x - 10;
  let r = CX + CW + (sondaje && conAgua ? NAPW : 0);
  const der = (k, w, hay) => { if (hay) { P[k] = r + 5; r = P[k] + w; } };
  der("gran", GRW, con(conBarra));
  der("estr", STW, con(u => (u.structSymbols || []).some(findS)));
  der("bi",   BTW, con(u => u.bioturbIndex != null));
  der("icno", ITW, con(u => (u.traceIchnos || []).some(findI)));
  P.der = r; P.texto = r + 22;
  P.foto = P.texto + TXW - PHW - 12;
  P.W = P.texto + TXW - P.x0;
  return P;
}
const biColor = v => ["#E6EFF7", "#CFE0EE", "#B0CCE1", "#8FB4D0", "#6E9ABD", "#4F80A8", "#33648C"][v] || "#33648C";

// Corta un texto en líneas de hasta n caracteres, por palabras
function enLineas(t, n) {
  const out = [""];
  String(t).split(/\s+/).forEach(p => {
    const k = out.length - 1;
    if (!out[k]) out[k] = p; else if (out[k].length + 1 + p.length <= n) out[k] += " " + p; else out.push(p);
  });
  return out;
}

// Texto al costado de cada unidad: solo las líneas que caben en su alto (mínimo una) y
// corrido lo justo para no pisar a la vecina. Si no caben todas, calla las más delgadas.
function etiquetas(units, cumH, spx, P) {
  const total = units.reduce((s, u) => s + u.thickness, 0), yTecho = MT, yBase = MT + total * spx;
  const lista = units.map((u, i) => {
    const hpx = u.thickness * spx, ln = [{ lito: findL(u.lithoId)[1] }];
    const n = Math.floor((TXW - (u.photo ? PHW + 24 : 0)) / 5.9);
    const mas = (t, o) => enLineas(t, n).forEach(q => ln.push({ t: q, ...o }));
    if (u.lithoId2 && u.lithoId2 !== u.lithoId) {
      const r = Math.round((u.lithoRatio ?? 0.5) * 100);
      const ra = rangeCm(u.interpLi1MinCm, u.interpLi1MaxCm), rb = rangeCm(u.interpLi2MinCm, u.interpLi2MaxCm);
      // con ambos rangos la proporción la dan los espesores, no el selector
      mas(`intercalada con ${findL(u.lithoId2)[1]}${ra && rb ? "" : ` (${r}/${100 - r})`}`, { c: T.text });
      const ib = interBeds(u, spx);
      if (ib) {
        const txt = x => x[0] === x[1] ? `${x[0]}` : `${x[0]}–${x[1]}`;
        mas([ra && `Li₁ ${txt(ra)} cm`, rb && `Li₂ ${txt(rb)} cm`].filter(Boolean).join(" · ")
          + (ib.k > 1.05 ? ` (capas ×${ib.k < 10 ? ib.k.toFixed(1) : Math.round(ib.k)})` : ""));
      }
    }
    if (u.color)         mas(`Color: ${u.color}`);
    if (u.structures)    mas(u.structures, { it: true });
    if (u.fossilsDating) mas(`Fósiles / datación: ${u.fossilsDating}`, { c: T.indigo });
    if (u.environment)   mas(`Ambiente: ${u.environment}`, { c: T.green });
    if (u.paleocurrent)  mas(`Paleocorriente: ${u.paleocurrent}`, { c: T.rustDk });
    if (u.weathering && u.weathering !== "fresco") mas(`Meteorización: ${u.weathering}`);
    if (u.granulo)       mas(textoGranulo(u.granulo), { c: T.text });
    if (u.notes)         mas(`Nota: ${u.notes}`);
    const caben = Math.max(1, Math.floor(hpx / ALTO_LINEA)), lineas = ln.slice(0, caben);
    if (ln.length > caben && caben > 1) {
      const z = lineas[caben - 1];
      lineas[caben - 1] = { ...z, t: z.t.replace(/[\s.,;]+$/, "") + " …" };
    }
    return { u, i, midY: yBase - (cumH[i] + u.thickness / 2) * spx, lineas };
  });
  let suma = lista.reduce((s, q) => s + q.lineas.length * ALTO_LINEA, 0);
  [...lista].sort((a, b) => a.u.thickness - b.u.thickness).forEach(q => {
    if (suma > yBase - yTecho + ALTO_LINEA && lista.length > 1) { suma -= q.lineas.length * ALTO_LINEA; q.lineas = []; }
  });
  const vis = lista.filter(q => q.lineas.length).reverse();       // de techo a base
  let y = yTecho - 4;
  vis.forEach(q => { const h = q.lineas.length * ALTO_LINEA; q.y = y = Math.max(y, q.midY - h / 2); y += h; });
  y = Math.max(yBase + 4, yTecho + suma - 4);
  [...vis].reverse().forEach(q => { const h = q.lineas.length * ALTO_LINEA; q.y = Math.min(q.y, y - h); y = q.y; });
  return lista;
}

// ═══════════════════════════════════════════════════════════════
// COLUMNA LITOLÓGICA — unidades, contactos y marco (sin pistas ni textos)
// La usan el editor, la textura del 3D y el panel de correlación. Dibuja desde
// (CX, MT); `pre` distingue el recorte cuando hay varias columnas en la página.
// ═══════════════════════════════════════════════════════════════
// Material volcánico (pedido de Carlos): el nivel cuya descripción menciona pumicita va en rosado; más claro si solo son
// lentes, bolsones o restos; intermedio si declara origen piroclástico o si la nota parte con «MATERIAL VOLCÁNICO: …».
// Una «roca volcánica» suelta en el texto no basta: puede ser la composición de los clastos.
const ROSA = "#EC407A";
function pumicita(u) {
  const t = String(u.notes || ""), i = t.search(/p[uo]m[ií]c[ií]t|pumita/i);
  if (i < 0) {
    const m = t.match(/^MATERIAL VOLCÁNICO: ([^.]*)/);
    if (m) return /^(contiene|lentes|restos)/.test(m[1]) ? 0.22 : 0.42;
    return /origen[^.,;]{0,20}piro(cl|pl)|ceniza volc/i.test(t) ? 0.42 : 0;   // origen declarado, sin nombrar pumicita
  }
  return /(lentes?|bolsones|residuos|pintitas|inicio de|transici[oó]n)[^.,;]{0,30}$/i.test(t.slice(0, i)) ? 0.22 : 0.65;
}
// Fragmentos de pómez, dibujados sobre el rosado
const conPomez = u => u.lithoId !== "covered" && pumicita(u) > 0 && /p[oó]mez|\bpiedra pome\b/i.test(u.notes || "");

function ColumnaLitologica({ units, spx, edgeStyle: borde, pre = "", pista = true }) {
  const ancho = CW, edgeStyle = borde;
  const anchoG = g => CW * g;
  const SPX = spx;
  let acc = 0;
  const cumH = units.map(u => { const c = acc; acc += u.thickness; return c; });
  const totalH = units.reduce((s, u) => s + u.thickness, 0);
  const yOf = d => MT + (totalH - d) * SPX;
  const tinta = { fill: "none", stroke: T.ink, strokeWidth: 1.1, strokeLinejoin: "round" };
  // x del borde derecho de una unidad a la altura y (la litología más saliente si es intercalada)
  const bordeEn = (u, i, y) => {
    if (u.lithoId === "covered") return CX + anchoG(GRAIN[0][2]);
    const w1 = findG(u.grainSize)[2], w2 = u.lithoId2 && u.lithoId2 !== u.lithoId ? findG(findL(u.lithoId2)[3])[2] : 0;
    const x = CX + anchoG(Math.max(w1, w2));
    return edgeStyle === "freehand" ? Math.min(x, CX + CW - EDGE_MARGIN) + (w2 ? 0 : ondaBorde(y, i + 1)) : x;
  };
  return (
    <>
        <g clipPath={`url(#${pre}colclip)`}>
          {pista && <rect x={CX} y={MT} width={ancho} height={totalH * SPX} fill="#FFFCF2" />}
          {/* límites fango | arena | grava */}
          {pista && [0.22, 0.79].map(g => <line key={g} x1={CX + g * CW} x2={CX + g * CW} y1={MT} y2={MT + totalH * SPX}
            stroke={T.border} strokeWidth="0.7" strokeDasharray="1,4" />)}
          {units.map((u, i) => {
            const topY = yOf(cumH[i] + u.thickness);
            const hpx  = u.thickness * SPX;
            const li   = findL(u.lithoId);
            const gi   = findG(u.grainSize);
            const isCov = u.lithoId === "covered";
            const uw   = anchoG(isCov ? GRAIN[0][2] : gi[2]);
            const hasInter = u.lithoId2 && u.lithoId2 !== u.lithoId;
            const mw = hasInter ? Math.max(uw, anchoG(findG(findL(u.lithoId2)[3])[2])) : uw;
            const modOverlays = (() => {
              const els = [];
              const maxCm = u.thickness * 100, pum = pumicita(u);
              if (pum) els.push(<rect key="pum" x={CX} y={topY} width={mw} height={hpx} fill={ROSA} fillOpacity={pum} />);
              if (conPomez(u)) els.push(<rect key="pmz" x={CX} y={topY} width={mw} height={hpx} fill="url(#p-pomez)" />);
              if (u.modTecho?.type) {
                const mT = MOD_TYPES.find(m => m[0] === u.modTecho.type);
                if (mT) {
                  const hm = Math.min(u.modTecho.cm, maxCm) / 100 * SPX;
                  els.push(
                    <rect key="mt" x={CX} y={topY} width={mw} height={hm}
                      fill={`url(#${mT[2]})`} fillOpacity="0.72"/>,
                    <line key="mtl" x1={CX} y1={topY + hm} x2={CX + mw} y2={topY + hm}
                      stroke="#5C3D1A" strokeWidth="0.8" strokeDasharray="3,2"/>
                  );
                }
              }
              if (u.modMuro?.type) {
                const mM = MOD_TYPES.find(m => m[0] === u.modMuro.type);
                if (mM) {
                  const hm = Math.min(u.modMuro.cm, maxCm) / 100 * SPX;
                  els.push(
                    <rect key="mm" x={CX} y={topY + hpx - hm} width={mw} height={hm}
                      fill={`url(#${mM[2]})`} fillOpacity="0.72"/>,
                    <line key="mml" x1={CX} y1={topY + hpx - hm} x2={CX + mw} y2={topY + hpx - hm}
                      stroke="#5C3D1A" strokeWidth="0.8" strokeDasharray="3,2"/>
                  );
                }
              }
              return els;
            })();

            if (!hasInter) {
              // Cubierto / sin afloramiento → franja angosta, fondo blanco, cruz
              if (isCov) {
                return (
                  <g key={u.id}>
                    <rect x={CX} y={topY} width={uw} height={hpx}
                      fill="white" stroke={T.text3} strokeWidth="0.9" />
                    {hpx > 10 && <>
                      <line x1={CX + 2} y1={topY + 2} x2={CX + uw - 2} y2={topY + hpx - 2}
                        stroke={T.text3} strokeWidth="0.9" />
                      <line x1={CX + uw - 2} y1={topY + 2} x2={CX + 2} y2={topY + hpx - 2}
                        stroke={T.text3} strokeWidth="0.9" />
                    </>}
                  </g>
                );
              }
              if (edgeStyle === "freehand") {
                const xr = Math.min(CX + uw, CX + CW - EDGE_MARGIN);
                return (
                  <g key={u.id}>
                    <path d={freehandUnitPath(CX, xr, topY, hpx, i + 1)}
                      fill={`url(#${li[2]})`} />
                    {modOverlays}
                    <path d={"M" + bordeLibre(xr, topY, hpx, i + 1)} {...tinta} />
                  </g>
                );
              }
              return (
                <g key={u.id}>
                  <rect x={CX} y={topY} width={uw} height={hpx} fill={`url(#${li[2]})`} />
                  {modOverlays}
                  <line x1={CX + uw} x2={CX + uw} y1={topY} y2={topY + hpx} {...tinta} />
                </g>
              );
            }

            // Intercalated package — alternating horizontal bands.
            // Cada litología conserva el ancho de SU granulometría → perfil dentado.
            const li2    = findL(u.lithoId2);
            const ratio  = u.lithoRatio ?? 0.5;
            const uwA    = uw;
            const uwB    = anchoG(findG(li2[3])[2]);
            const fh = edgeStyle === "freehand";
            // Capas {isA, y (techo), h} en px: por rangos min–máx o por proporción.
            let layers;
            const ranged = interBeds(u, SPX);
            if (ranged) {
              layers = ranged.beds.map(c => ({ isA: c.isA, y: topY + hpx - c.bot - c.h, h: c.h }));
            } else {
              const nCyc   = Math.max(2, Math.min(28, Math.floor(hpx / 30)));
              const isThin = u.beddingTrend === "thinning";
              // Estrato decreciente: k=0 (techo, delgado) → k=nCyc-1 (base, grueso)
              // Peso de banda k: (k+1) — crece hacia la base.
              const totalW = isThin ? nCyc * (nCyc + 1) / 2 : 0;
              layers = [];
              let yPos = topY;
              for (let k = 0; k < nCyc; k++) {
                const cycH_k = isThin ? hpx * (k + 1) / totalW : hpx / nCyc;
                layers.push({ isA: true,  y: yPos, h: cycH_k * ratio },
                            { isA: false, y: yPos + cycH_k * ratio, h: cycH_k * (1 - ratio) });
                yPos += cycH_k;
              }
            }
            const bands = layers.map((c, j) => {
              const w    = c.isA ? uwA : uwB;
              const fill = `url(#${c.isA ? li[2] : li2[2]})`;
              const fs   = Math.max(1, Math.min(2.8, 26 / Math.max(2, c.h)));
              const as   = Math.max(0.7, Math.min(1, c.h / 22));
              return (
                <g key={`${u.id}-c${j}`}>
                  {fh
                    ? <path fill={fill} d={freehandUnitPath(CX, Math.min(CX + w, CX + CW - EDGE_MARGIN),
                        c.y, c.h, c.isA ? i + 1 : i + 101, fs, as)} />
                    : <rect x={CX} y={c.y} width={w} height={c.h} fill={fill} />}
                  <path {...tinta} strokeWidth={c.h < 5 ? 0.6 : 1}
                    d={fh ? "M" + bordeLibre(Math.min(CX + w, CX + CW - EDGE_MARGIN), c.y, c.h, c.isA ? i + 1 : i + 101, fs, as)
                      : `M${CX + w},${c.y} v${c.h}`} />
                  {/* límite entre capas del paquete; el último es el contacto de la unidad */}
                  {c.y + c.h < topY + hpx - 0.5 && (
                    <line x1={CX} y1={c.y + c.h} x2={Math.min(CX + Math.max(uwA, uwB), CX + CW - (fh ? EDGE_MARGIN : 0))} y2={c.y + c.h}
                      stroke={T.ink} strokeWidth={c.h < 5 ? 0.4 : 0.7} />)}
                </g>
              );
            });
            return (
              <g key={u.id}>
                {bands}
                {modOverlays}
              </g>
            );
          })}
        </g>

        {units.map((u, i) => {
          if (i === 0) return null;
          const y = yOf(cumH[i]);
          const cx2 = Math.max(bordeEn(u, i, y), bordeEn(units[i - 1], i - 1, y));   // hasta la capa más saliente
          return (
            <path key={`c${u.id}`} d={cPath(u.contactBottom, CX, cx2, y)}
              fill="none" stroke={cClr(u.contactBottom)}
              strokeWidth={Math.min(cWid(u.contactBottom), Math.max(0.5, Math.min(u.thickness, units[i - 1].thickness) * SPX * 0.3))} strokeLinecap="round"
              strokeDasharray={cDash(u.contactBottom)} />
          );
        })}

        {/* pista en gris; el perfil (eje, techo y base) en tinta */}
        {pista && <rect x={CX} y={MT} width={ancho} height={totalH * SPX} fill="none" stroke={T.text3} strokeWidth="0.6" />}
        {units.length > 0 && (
          <path fill="none" stroke={T.ink} strokeWidth="1.6" strokeLinejoin="round"
            d={`M${bordeEn(units[units.length - 1], units.length - 1, MT)},${MT} H${CX} V${MT + totalH * SPX} H${bordeEn(units[0], 0, MT + totalH * SPX)}`} />)}
    </>
  );
}

// ═══════════════════════════════════════════════════════════════
// LITHOLOGY PICKER — dropdown con grupos colapsables
// ═══════════════════════════════════════════════════════════════
function LithoPicker({ value, onChange, exclude }) {
  const [open, setOpen] = useState(false);
  // El onClick del trigger re-siembra `expanded` en cada apertura; basta un Set vacío inicial
  const [expanded, setExpanded] = useState(() => new Set());
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const h = e => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener("pointerdown", h);
    return () => document.removeEventListener("pointerdown", h);
  }, [open]);
  const li = findL(value);
  const toggle = g => setExpanded(p => {
    const n = new Set(p); if (n.has(g)) n.delete(g); else n.add(g); return n;
  });
  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button type="button" onClick={() => { if (!open) { setExpanded(new Set(li ? [li[4]] : [])); } setOpen(!open); }}
        style={{
          width: "100%", textAlign: "left", padding: "6px 8px",
          fontFamily: SANS, fontSize: 13,
          border: `1px solid ${T.inputBd}`, background: T.inputBg,
          color: T.text, borderRadius: 3, cursor: "pointer",
          display: "flex", justifyContent: "space-between", alignItems: "center",
        }}>
        <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{li[1]}</span>
        <span style={{ fontSize: 11, color: T.text3, flexShrink: 0, marginLeft: 4 }}>{open ? "▲" : "▼"}</span>
      </button>
      {open && (
        <div style={{
          position: "absolute", top: "100%", left: 0, right: 0, zIndex: 100,
          maxHeight: 340, overflowY: "auto",
          background: T.card, border: `1px solid ${T.borderDk}`,
          borderRadius: "0 0 4px 4px", boxShadow: "0 6px 16px rgba(42,31,18,.18)",
        }}>
          {LITH_GROUPS.map(g => {
            const items = exclude
              ? LITH_BY_GROUP.get(g).filter(l => l[0] !== exclude)
              : LITH_BY_GROUP.get(g);
            if (items.length === 0) return null;
            const isExp = expanded.has(g);
            return (
              <div key={g}>
                <div onClick={() => toggle(g)} style={{
                  padding: "9px 10px", cursor: "pointer",
                  background: T.panelAlt, fontFamily: SANS, fontSize: 12,
                  fontWeight: 700, color: T.borderDk, borderBottom: `1px solid ${T.border}`,
                  display: "flex", justifyContent: "space-between", alignItems: "center",
                  userSelect: "none", position: "sticky", top: 0, zIndex: 1,
                  letterSpacing: ".02em",
                }}>
                  <span>{g}</span>
                  <span style={{ fontSize: 11, color: T.text3 }}>{isExp ? "▼" : "▶"} {items.length}</span>
                </div>
                {isExp && items.map(l => (
                  <div key={l[0]}
                    onClick={() => { onChange(l[0]); setOpen(false); }}
                    style={{
                      padding: "9px 14px", cursor: "pointer", fontSize: 13,
                      fontFamily: SANS, color: l[0] === value ? T.green : T.text,
                      fontWeight: l[0] === value ? 700 : 400,
                      background: l[0] === value ? "#E3EEDD" : "transparent",
                      borderBottom: `1px solid ${T.border}`,
                    }}
                    onMouseEnter={e => { if (l[0] !== value) e.currentTarget.style.background = T.panelAlt; }}
                    onMouseLeave={e => { if (l[0] !== value) e.currentTarget.style.background = "transparent"; }}
                  >{l[1]}</div>
                ))}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// DEFAULT FORM
// ═══════════════════════════════════════════════════════════════
const DF = {
  thickness: "", lithoId: "sandstone", lithoId2: "", lithoRatio: 0.5,
  color: "", grainSize: "ms",
  structures: "", structSymbols: [], fossilsDating: "", contactBottom: "sharp",
  environment: "", paleocurrent: "", weathering: "fresco", notes: "",
  age: "", formation: "",
  // Modo de cálculo del espesor: "badgley" o "manual"
  thicknessMode: "badgley",
  // Orientación y geometría (Badgley/Ragan)
  rumbo: "",        // texto (azimut o cuadrantal); se parsea con parseRumbo
  manteo: "",       // dip δ (°)
  dirBuz: "derecha",// "derecha" o "izquierda" del rumbo
  azTraza: "",      // azimut del recorrido en esa unidad (°)
  dh: "",           // largo de traza en planta (m)
  deltaH: "",       // desnivel topográfico (valor absoluto en metros)
  signChoice: "neg",// "neg" mismo sentido buzamiento, "pos" contrario
  // Datos duros de intercalación / alternancia (en cm)
  interpLi1MinCm: "", interpLi1MaxCm: "",  // rango de espesor de la litología principal
  interpLi2MinCm: "", interpLi2MaxCm: "",  // rango de espesor de la litología secundaria
  beddingTrend: "",  // "" = uniforme, "thinning" = estrato decreciente (thins upward)
  photo: null, photoCaption: "",
  modTecho: null, modMuro: null,
  bioturbIndex: null, traceIchnos: [],
  granulo: null,
};
const DEFAULT_META = {
  project: "", locality: "", author: "", date: "",
  datum: "WGS84", utmZone: "19", utmHemi: "S",
  utmE: "", utmN: "",            // base / inicio de la sección
  utmE2: "", utmN2: "",          // techo / fin de la sección
  elevation: "", azimuth: "", description: "",
};
let nextId = 1;
// uid: identidad permanente de una unidad (los id se renuevan al abrir). A él
// apuntan las correlaciones: se crea al agregar/duplicar/importar y no cambia más.
const newUid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

function normUnits(arr) {
  const vistos = new Set();
  return arr.map(u => {
    const uid = u.uid && !vistos.has(u.uid) ? String(u.uid) : newUid();
    vistos.add(uid);
    return {
      ...DF, ...u, id: `u${nextId++}`, uid,
      lithoId: normalizeLithoId(u.lithoId) || DF.lithoId,
      lithoId2: normalizeLithoId(u.lithoId2),
      thickness: parseFloat(u.thickness) || 0,
      structSymbols: Array.isArray(u.structSymbols) ? u.structSymbols : [],
      traceIchnos:   Array.isArray(u.traceIchnos) ? u.traceIchnos.filter(s => ICHNO_TYPES.some(t => t[0] === s)) : [],
      bioturbIndex:  u.bioturbIndex != null ? Math.min(6, Math.max(0, parseInt(u.bioturbIndex, 10) || 0)) : null,
      contactBottom: CONTACT_ALIAS[u.contactBottom] || u.contactBottom || DF.contactBottom,
      environment:   LEGACY_ENV_ALIAS[u.environment] || u.environment || "",
      granulo:       normGranulo(u.granulo),
    };
  }).filter(u => u.thickness > 0);
}
function normSamples(arr) {
  const validST = new Set(SAMPLE_TYPES.map(t => t[0]));
  return (Array.isArray(arr) ? arr : []).map(s => {
    const o = { id: `s${nextId++}`, height: parseFloat(s.height) || 0,
      code: String(s.code || ""), type: validST.has(s.type) ? s.type : "otra" };
    if (s.prof != null && isFinite(parseFloat(s.prof))) o.prof = parseFloat(s.prof);
    if (s.utmE != null && s.utmN != null && String(s.utmE).trim() && String(s.utmN).trim()) {
      o.utmE = String(s.utmE); o.utmN = String(s.utmN);
    }
    return o;
  }).filter(s => s.code);
}
const nuevaCol = (o = {}) => ({ id: "c" + newUid(), meta: { ...DEFAULT_META, ...(o.meta || {}) },
  units: normUnits(Array.isArray(o.units) ? o.units : []), samples: normSamples(o.samples) });
// Base o techo de la ficha en WGS84 ({lat, lon}); null si falta o no es una UTM posible
function puntoWgs(meta, lado) {
  const E = parseFloat(lado === "techo" ? meta.utmE2 : meta.utmE), N = parseFloat(lado === "techo" ? meta.utmN2 : meta.utmN);
  if (!(E > 100000 && E < 1000000 && N > 0 && N < 10000000)) return null;
  return utmToWgs84(E, N, parseInt(meta.utmZone, 10) || 19, (meta.utmHemi || "S").toUpperCase() !== "N", meta.datum);
}
const nombreLito = u => findL(u.lithoId)[1]
  + (u.lithoId2 && u.lithoId2 !== u.lithoId ? " c/ " + findL(u.lithoId2)[1] : "");

// Dibuja la columna litológica en un canvas (textura del 3D), con las mismas
// tramas del editor. La proporción no representa el ancho de nada: es solo gráfica.
async function texturaColumna(units, edgeStyle, sondaje) {
  const ancho = CW;
  const H = Geo3D.espesorTotal(units), alto = 700, div = document.createElement("div");
  const root = ReactDOM.createRoot(div);
  ReactDOM.flushSync(() => root.render(
    <svg xmlns="http://www.w3.org/2000/svg" width={ancho} height={alto} viewBox={`${CX} ${MT} ${ancho} ${alto}`}>
      <SvgDefs totalH={H} spx={alto / H} />
      <ColumnaLitologica units={units} spx={alto / H} edgeStyle={sondaje ? "straight" : edgeStyle} pista={!sondaje} />
    </svg>));
  const xml = new XMLSerializer().serializeToString(div.firstChild);
  root.unmount();
  const img = new Image();
  await new Promise((ok, mal) => { img.onload = ok; img.onerror = () => mal(new Error("no se pudo dibujar la columna"));
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(xml); });
  const k = 2.8, cv = document.createElement("canvas");
  cv.width = Math.round(ancho * k); cv.height = Math.round(alto * k);
  const c = cv.getContext("2d");
  if (!sondaje) { c.fillStyle = T.card; c.fillRect(0, 0, cv.width, cv.height); }
  c.drawImage(img, 0, 0, cv.width, cv.height);
  if (!sondaje) { c.strokeStyle = T.ink; c.lineWidth = 6; c.strokeRect(3, 3, cv.width - 6, cv.height - 6); }
  return cv;
}
const nombreCol = (c, i) => (c.meta.locality || c.meta.project || "").trim() || `Columna ${i + 1}`;
// Lo que el proyecto guarda además de las columnas.
const EXT0 = { correlaciones: [], planos: [], fallas: [], vista: {} };
const normExt = d => ({
  correlaciones: (Array.isArray(d.correlaciones) ? d.correlaciones : [])
    .filter(c => c && c.id && c.refs && typeof c.refs === "object"),
  planos: (Array.isArray(d.planos) ? d.planos : [])
    .filter(p => p && p.id && [p.lat, p.lon, p.z, p.dip, p.dir].every(Number.isFinite)),
  fallas: (Array.isArray(d.fallas) ? d.fallas : [])
    .filter(f => f && f.id && (f.origen === "punto" ? [f.lat, f.lon, f.z, f.dip, f.dir].every(Number.isFinite)
      : Array.isArray(f.pts) && f.pts.length > 1 && f.pts.every(p => Array.isArray(p) && p.length === 3 && p.every(Number.isFinite)))),
  vista: d.vista && typeof d.vista === "object" ? d.vista : {},
});

// ═══════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════
function ColumnaEstratigrafica() {
  const [units,      setUnits]      = useState([]);
  const [editId,     setEditId]     = useState(null);
  const [f,          setF]          = useState(DF);
  const [photoModal, setPhotoModal] = useState(null);
  const [showHelp,   setShowHelp]   = useState(false);
  const [modOpen,    setModOpen]    = useState(false);
  const [toast,      setToast]      = useState("");
  const [panelTab,   setPanelTab]   = useState("units");
  const [meta,       setMeta]       = useState(DEFAULT_META);
  const [samples,    setSamples]    = useState([]);
  // Proyecto: `cols` guarda todas las columnas; la activa vive en meta/units/samples
  // (los estados de siempre) y su copia en `cols` puede estar atrasada: usar `todas`.
  const [cols,       setCols]       = useState(() => [nuevaCol()]);
  const [activeId,   setActiveId]   = useState(() => cols[0].id);
  const [ext,        setExtRaw]     = useState(EXT0);
  const [modo,       setModo]       = useState("");      // "" editor · "3d" · "panel"
  const setExt = patch => setExtRaw(p => ({ ...p, ...(typeof patch === "function" ? patch(p) : patch) }));
  const todas = useMemo(() => cols.map(c => c.id === activeId ? { ...c, meta, units, samples } : c),
    [cols, activeId, meta, units, samples]);
  const [scaleMode,  setScaleMode]  = useState("auto");
  const [edgeStyle,  setEdgeStyle]  = useState("freehand");
  const [vw,         setVw]         = useState(typeof window !== "undefined" ? window.innerWidth : 1200);
  const [mobileView, setMobileView] = useState("edit");
  const [openStructGroups, setOpenStructGroups] = useState(() => new Set(["Estratificación"]));
  const toggleStructGroup = g => setOpenStructGroups(prev => {
    const next = new Set(prev);
    next.has(g) ? next.delete(g) : next.add(g);
    return next;
  });
  const [openIchnoGroups, setOpenIchnoGroups] = useState(() => new Set(["Skolithos"]));
  const toggleIchnoGroup = g => setOpenIchnoGroups(prev => {
    const next = new Set(prev);
    next.has(g) ? next.delete(g) : next.add(g);
    return next;
  });
  const toggleIchno = id => setF(p => {
    const cur = p.traceIchnos || [];
    return { ...p, traceIchnos: cur.includes(id) ? cur.filter(x => x !== id) : [...cur, id] };
  });
  useEffect(() => {
    const onR = () => setVw(window.innerWidth);
    window.addEventListener("resize", onR);
    return () => window.removeEventListener("resize", onR);
  }, []);
  const isNarrow = vw < 760;

  const csvInputRef   = useRef(null);
  const photoInputRef = useRef(null);
  const jsonInputRef  = useRef(null);

  const ff = (k, v) => setF(p => ({ ...p, [k]: v }));
  const toggleStruct = id => setF(p => {
    const cur = p.structSymbols || [];
    return { ...p, structSymbols: cur.includes(id) ? cur.filter(x => x !== id) : [...cur, id] };
  });
  const addSample = s => setSamples(p => [...p, { ...s, id: `s${nextId++}` }]);
  const delSample = id => setSamples(p => p.filter(x => x.id !== id));

  const totalH = units.reduce((s, u) => s + u.thickness, 0);
  // Escala vertical dinámica (px/m)
  const SPX = totalH <= 0 ? 50
    : scaleMode === "auto"
      ? Math.max(SPX_MIN, Math.min(SPX_MAX, Math.max(FIT_TARGET, units.length * (ALTO_LINEA + 1)) / totalH))
      : (Number(scaleMode) || 50);
  const cumH = useMemo(() => {
    let a = 0;
    return units.map(u => { const c = a; a += u.thickness; return c; });
  }, [units]);
  const yOf = d => MT + (totalH - d) * SPX;
  // Modo sondaje: las unidades se guardan igual (de base a techo); cambia cómo se leen (profundidad desde la boca)
  const esSondaje = meta.modo === "sondaje";
  const tramoDe = i => {
    const b = cumH[i], t = b + units[i].thickness;
    return esSondaje ? [Math.max(0, totalH - t), totalH - b] : [b, t];
  };
  const napa = esSondaje ? parseFloat(meta.napa) : NaN;
  // La cota de la base (la que usan el 3D y el KMZ) sale de la cota de boca
  useEffect(() => {
    const boca = parseFloat(meta.cotaBoca);
    if (!esSondaje || !isFinite(boca)) return;
    const base = (boca - totalH).toFixed(2);
    if (meta.elevation !== base) setMeta(p => ({ ...p, elevation: base }));
  }, [esSondaje, meta.cotaBoca, meta.elevation, totalH]);
  // En un sondaje la muestra conserva su profundidad aunque se agreguen capas más abajo
  useEffect(() => {
    setSamples(p => {
      let cambio = false;
      const q = p.map(x => {
        if (!esSondaje) { if (x.prof == null) return x; cambio = true; const { prof, ...r } = x; return r; }
        const prof = x.prof != null ? x.prof : totalH - x.height, height = +(totalH - prof).toFixed(3);
        if (x.prof != null && x.height === height) return x;
        cambio = true; return { ...x, prof: +prof.toFixed(3), height };
      });
      return cambio ? q : p;
    });
  }, [esSondaje, totalH, samples]);

  const P = pistas(units, samples, esSondaje, isFinite(napa)), altoCol = totalH * SPX;
  const cabecera = { fontSize: 10.5, fontWeight: 600, fill: T.text2 };
  // Leyenda: [título, [[clave, ícono, texto]]]; el alto sale de la cantidad de filas
  const trama = (p, op) => <rect width="28" height="15" fill={`url(#${p})`} fillOpacity={op} stroke={T.ink} strokeWidth=".7" />;
  const simbolo = g => <g transform="translate(14,8) scale(0.75)">{g}</g>;
  let legCur = 0;
  const leyenda = [
    ["Contactos", CONTACTS.map(([c, n]) => [c, <path d={cPath(c, 0, 30, 8)} fill="none" stroke={cClr(c)}
      strokeWidth={cWid(c)} strokeDasharray={cDash(c)} />, n])],
    ["Litologías", LITH.filter(l => units.some(u => u.lithoId === l[0] || u.lithoId2 === l[0])).map(l => [l[0],
      l[0] === "covered" ? <path d="M0,0 h28 v15 h-28 z L28,15 M28,0 L0,15" fill="#fff" stroke={T.text3} strokeWidth=".9" /> : trama(l[2]), l[1]])],
    ["Granulometría (% bajo 7,6 cm; los bolones van aparte)", !units.some(conBarra) ? [] : [
      ...GRANULO.map(([k, n, c]) => [k, <rect width="28" height="15" fill={c} stroke={T.ink} strokeWidth=".7" />, n]),
      ...(units.some(u => conBarra(u) && granTenue(u.granulo)) ? [["tenue", <g>{GRANULO.map(([k, , c], i) =>
        <rect key={k} x={i * 28 / 3} width={28 / 3} height="15" fill={c} fillOpacity=".45" />)}
        <rect width="28" height="15" fill="none" stroke={T.ink} strokeWidth=".7" /></g>, "color claro: sin ensayo"]] : [])]],
    ["Material volcánico (según la descripción)", [...[[0.65, "Pumicita"], [0.42, "Otro origen volcánico (sin nombrar pumicita)"], [0.22, "Lentes o restos de pumicita o pómez"]]
      .filter(([op]) => units.some(u => u.lithoId !== "covered" && pumicita(u) === op))
      .map(([op, n]) => [n, <rect width="28" height="15" fill={ROSA} fillOpacity={op} stroke={T.ink} strokeWidth=".7" />, n]),
      ...(units.some(conPomez) ? [["pomez", <g><rect width="28" height="15" fill={ROSA} fillOpacity=".65" stroke={T.ink} strokeWidth=".7" />
        <path d="M5,6 l4,-3 l5,2 l0,5 l-5,2 l-4,-2 z M18,8 l3,-3 l4,2 l0,4 l-5,1 z" fill="#fff" stroke="#4A1530" strokeWidth=".9" /></g>, "Con fragmentos de pómez"]] : [])]],
    ["Modificadores de zona", MOD_TYPES.filter(m => units.some(u => u.modTecho?.type === m[0] || u.modMuro?.type === m[0]))
      .map(m => [m[0], trama(m[2], 0.72), m[1]])],
    ["Estructuras", STRUCTS.filter(s => units.some(u => (u.structSymbols || []).includes(s[0])))
      .map(s => [s[0], simbolo(glyphEls(s[0], `lg${s[0]}`)), s[1]])],
    ["Trazas fósiles", ICHNO_TYPES.filter(t => units.some(u => (u.traceIchnos || []).includes(t[0])))
      .map(t => [t[0], simbolo(ichnoGlyphEls(t[0], `lg${t[0]}`)), t[1]])],
    ["Índice de bioturbación (BI)", ["sin bioturbación", "<10 % bioturbado", "10–40 %", "40–60 %", "60–90 %", ">90 %", "bioturbación completa"]
      .map((d, v) => [v, <rect width="28" height="15" fill={biColor(v)} stroke={T.ink} strokeWidth=".7" />, `${v} · ${d}`])
      .filter(([v]) => units.some(u => u.bioturbIndex === v))],
    ["Muestras", SAMPLE_TYPES.filter(t => samples.some(s => s.type === t[0]))
      .map(t => [t[0], <circle cx={14} cy={8} r="4.5" fill={t[2]} />, t[1]])],
  ].filter(b => b[1].length).map(([titulo, items]) => {
    // Menos columnas si el nombre más largo no cabe (38 px de ícono + 12 de aire)
    const max = Math.max(...items.map(i => anchoLeyenda(i[2])));
    const cols = Math.max(1, Math.min(LEY_COLS, Math.floor((P.W - 20) / (38 + max + 12))));
    const y = legCur;
    legCur += 12 + Math.ceil(items.length / cols) * LEY_FILA + 18;
    return { titulo, items, y, cols };
  });
  const legH = 30 + legCur;
  const svgH     = MT + altoCol + legH;
  const svgW     = P.W;
  const _e1 = parseFloat(meta.utmE), _n1 = parseFloat(meta.utmN);
  const _e2 = parseFloat(meta.utmE2), _n2 = parseFloat(meta.utmN2);
  const sectionAz = [_e1, _n1, _e2, _n2].every(Number.isFinite) ? utmBearing(_e1, _n1, _e2, _n2) : null;
  const metaUtm  = (meta.utmE && meta.utmN)
    ? `UTM ${meta.utmZone || ""}${meta.utmHemi || ""} ${meta.utmE}E / ${meta.utmN}N`
      + (sectionAz != null ? ` · Az ${Math.round(sectionAz)}°` : "") : "";

  const tickInt = totalH <= 3 ? 0.5 : totalH <= 15 ? 1 : totalH <= 50 ? 5 : 10;
  const ticks = [];
  for (let d = 0; d <= totalH + 0.001; d += tickInt) ticks.push(parseFloat(d.toFixed(3)));

  const showToast = msg => { setToast(msg); setTimeout(() => setToast(""), 2400); };

  // ── Autoguardado local (IndexedDB) ─────────────────────────────
  // Al abrir: recupera la última columna. Después: guarda 600 ms tras cada
  // cambio y de inmediato cuando la app pasa a segundo plano (el SO puede matarla).
  const [restored, setRestored] = useState(false);
  const saveErrShown = useRef(false);
  const snapRef = useRef(null);
  snapRef.current = { cols: todas, activeId, ext, draft: editId ? null : f };
  const guardadas = useRef(new Map());   // id → columna tal como quedó en disco
  const persist = () => {
    const s = snapRef.current;
    if (!s) return;
    const puts = [["proyecto", { v: 2, orden: s.cols.map(c => c.id), activa: s.activeId, ...s.ext,
      draft: s.draft, savedAt: new Date().toISOString() }]];
    // cada columna en su clave: solo se reescribe (con sus fotos) la que cambió
    const nuevas = s.cols.filter(c => {
      const g = guardadas.current.get(c.id);
      return !g || g.meta !== c.meta || g.units !== c.units || g.samples !== c.samples;
    });
    nuevas.forEach(c => puts.push(["col:" + c.id, c]));
    const ids = new Set(s.cols.map(c => c.id));
    const dels = [...guardadas.current.keys()].filter(id => !ids.has(id));
    idbTx(puts, dels.map(id => "col:" + id)).then(() => {
      nuevas.forEach(c => guardadas.current.set(c.id, c));
      dels.forEach(id => guardadas.current.delete(id));
    }).catch(() => {
      if (!saveErrShown.current) {
        saveErrShown.current = true;
        showToast("⚠ Este navegador no permite autoguardar: usa «Guardar»");
      }
    });
  };
  // Pone una columna en el editor. `lista` = columnas del proyecto si además cambian.
  const irA = (id, lista = todas) => {
    const c = lista.find(x => x.id === id) || lista[0];
    setCols(lista); setActiveId(c.id);
    setMeta(c.meta); setUnits(c.units); setSamples(c.samples);
    if (editId) { setEditId(null); setF(DF); }
  };
  useEffect(() => {
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    (async () => {
      const p = await idbGet("proyecto");
      let lista = [], activa = null, draft = null;
      if (p && Array.isArray(p.orden)) {
        const leidas = await Promise.all(p.orden.map(id => idbGet("col:" + id)));
        const faltan = leidas.filter(c => !c).length;
        lista = leidas.filter(Boolean).map(c => ({ ...nuevaCol(c), id: c.id }));
        lista.forEach(c => guardadas.current.set(c.id, c));
        activa = p.activa; draft = p.draft;
        setExtRaw(normExt(p));
        if (faltan) showToast(`⚠ ${faltan} columna(s) no se pudieron recuperar`);
      } else {
        const d = await idbGet(IDB_KEY);           // v4.5: una sola columna
        if (d && typeof d === "object") { lista = [nuevaCol(d)]; draft = d.draft; }
      }
      if (!lista.length) return;
      irA(activa, lista);
      if (draft && typeof draft === "object") setF({ ...DF, ...draft });
      const nu = lista.reduce((n, c) => n + c.units.length, 0);
      if (nu) showToast(lista.length > 1 ? `✓ Proyecto recuperado · ${lista.length} columnas`
        : `✓ Columna recuperada · ${nu} unidades`);
    })().catch(() => {}).finally(() => setRestored(true));
  }, []);
  useEffect(() => {
    if (!restored) return;
    const t = setTimeout(persist, 600);
    return () => clearTimeout(t);
  }, [restored, todas, activeId, ext, f, editId]);
  useEffect(() => {
    if (!restored) return;
    const onHide = () => { if (document.visibilityState === "hidden") persist(); };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", persist);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", persist);
    };
  }, [restored]);

  // ── Handlers ─────────────────────────────────────────────────
  // El espesor que dibuja la columna depende del modo:
  //  - "manual"  → toma directamente u.thickness (m)
  //  - "badgley" → calcula con Badgley/Ragan; si faltan datos, cae a u.thickness
  const realFor = u => {
    if (u.thicknessMode === "manual") {
      const t = parseFloat(u.thickness);
      return (isFinite(t) && t > 0) ? t : null;
    }
    const r = unitGeometry(u);
    if (r && isFinite(r.espesor)) return Math.abs(r.espesor);
    const t = parseFloat(u.thickness);
    return (isFinite(t) && t > 0) ? t : null;
  };
  // Badgley con resultado negativo = relación pendiente/buzamiento mal elegida
  // (o datos inconsistentes): no se acepta, aunque |e| parezca razonable.
  const negBadgley = u => {
    if (u.thicknessMode === "manual") return false;
    const r = unitGeometry(u);
    return !!(r && isFinite(r.espesor) && r.espesor < 0);
  };
  const thicknessBlocked = () => {
    if (negBadgley(f)) {
      showToast("⚠ Espesor negativo: revisá la relación pendiente/buzamiento");
      setPanelTab("thickness"); return true;
    }
    const t = realFor(f);
    if (t == null || t <= 0) { showToast("⚠ Carga rumbo, manteo, dh y Δh (o espesor manual)"); return true; }
    return false;
  };
  const doAdd = () => {
    if (thicknessBlocked()) return;
    const t = realFor(f);
    const nueva = { ...f, granulo: normGranulo(f.granulo), id: `u${nextId++}`, uid: newUid(), thickness: t };
    setUnits(p => esSondaje ? [nueva, ...p] : [...p, nueva]);
    // Repite ciertos campos cómodos en la nueva unidad, y precarga azTraza con el azimut UTM
    setF(p => ({ ...DF, lithoId: p.lithoId, grainSize: p.grainSize,
                 lithoId2: p.lithoId2, lithoRatio: p.lithoRatio,
                 contactBottom: p.contactBottom, environment: p.environment,
                 rumbo: p.rumbo, manteo: p.manteo, dirBuz: p.dirBuz,
                 azTraza: sectionAz != null ? String(Math.round(sectionAz)) : p.azTraza,
                 signChoice: p.signChoice }));
  };
  const doSave = () => {
    if (thicknessBlocked()) return;
    const t = realFor(f);
    setUnits(p => p.map(u => u.id === editId ? { ...f, granulo: normGranulo(f.granulo), id: editId, thickness: t } : u));
    setEditId(null); setF(DF);
  };
  const doEdit   = u => {
    setEditId(u.id); setF({ ...u, thickness: String(u.thickness) });
    const syms = (u.structSymbols || []);
    const activeGroups = new Set(syms.map(id => {
      const s = STRUCTS.find(s => s[0] === id);
      return s ? s[2] : null;
    }).filter(Boolean));
    setOpenStructGroups(activeGroups.size > 0 ? activeGroups : new Set(["Estratificación"]));
    const ichnos = (u.traceIchnos || []);
    const activeIchnoGroups = new Set(ichnos.map(id => {
      const t = ICHNO_TYPES.find(t => t[0] === id);
      return t ? t[2] : null;
    }).filter(Boolean));
    setOpenIchnoGroups(activeIchnoGroups.size > 0 ? activeIchnoGroups : new Set(["Skolithos"]));
  };
  const doCancel = () => { setEditId(null); setF(DF); };
  const doDel    = id => {
    setUnits(p => p.filter(u => u.id !== id));
    if (editId === id) { setEditId(null); setF(DF); }
  };
  const doMove = (id, dir) => setUnits(p => {
    const i = p.findIndex(u => u.id === id), a = [...p], j = i + dir;
    if (j < 0 || j >= a.length) return p;
    [a[i], a[j]] = [a[j], a[i]];
    return a;
  });
  // Duplica una unidad insertando la copia justo encima (útil en ritmitas)
  const doDup = id => setUnits(p => {
    const i = p.findIndex(u => u.id === id);
    if (i < 0) return p;
    const a = [...p];
    a.splice(esSondaje ? i : i + 1, 0, { ...p[i], id: `u${nextId++}`, uid: newUid() });
    return a;
  });
  const doClear = () => {
    if (units.length === 0) return;
    if (confirm("¿Borrar toda la columna? Esta acción no se puede deshacer.")) {
      setUnits([]); setEditId(null); setF(DF); setSamples([]); showToast("Columna borrada");
    }
  };

  // CSV handlers
  const onCsvChosen = async e => {
    const file = e.target.files?.[0]; if (!file) return;
    const text = await file.text();
    const rows = parseCsv(text);
    const fileMeta = parseCsvMeta(text);
    if (rows.length === 0) { showToast("⚠ CSV vacío o inválido"); return; }
    const validLitho = new Set(LITH.map(l => l[0]));
    const validGrain = new Set(GRAIN.map(g => g[0]));
    const validCont  = new Set(CONTACTS.map(c => c[0]));
    const validWeath = new Set(WEATH);
    const validStruct = new Set(STRUCTS.map(s => s[0]));
    const parsed = rows.map(r => {
      const t = parseFloat(r.thickness);
      if (!t || t <= 0) return null;
      const lid = normalizeLithoId(r.lithology);
      const lithoId = validLitho.has(lid) ? lid : "sandstone";
      const lid2 = normalizeLithoId(r.lithology2);
      const lithoId2 = (lid2 && validLitho.has(lid2) && lid2 !== lithoId) ? lid2 : "";
      const ratioRaw = parseFloat(r.lithoRatio);
      const lithoRatio = (isFinite(ratioRaw) && ratioRaw >= 0.1 && ratioRaw <= 0.9) ? ratioRaw : 0.5;
      return {
        id: `u${nextId++}`, uid: newUid(),
        thickness: t,
        lithoId,
        lithoId2,
        lithoRatio,
        color:         r.color || "",
        grainSize:     validGrain.has(r.grainSize)      ? r.grainSize      : findL(lithoId)[3],
        structures:    r.structures || "",
        structSymbols: (r.structSymbols || "").split(";").map(s => s.trim()).filter(s => validStruct.has(s)),
        fossilsDating: r.fossilsDating || "",
        contactBottom: validCont.has(CONTACT_ALIAS[r.contactBottom] || r.contactBottom) ? (CONTACT_ALIAS[r.contactBottom] || r.contactBottom) : "sharp",
        environment:   LEGACY_ENV_ALIAS[r.environment] || r.environment || "",
        paleocurrent:  r.paleocurrent || "",
        weathering:    validWeath.has(r.weathering)     ? r.weathering     : "fresco",
        notes:         r.notes || "",
        age:           r.age || "",
        formation:     r.formation || "",
        rumbo:         r.rumbo || "",
        manteo:        r.manteo || "",
        dirBuz:        r.dirBuz === "izquierda" ? "izquierda" : "derecha",
        azTraza:       r.azTraza || "",
        dh:            r.dh || "",
        deltaH:        r.deltaH || "",
        signChoice:    r.signChoice === "pos" ? "pos" : "neg",
        thicknessMode: r.thicknessMode === "manual" ? "manual" : "badgley",
        interpLi1MinCm: r.interpLi1MinCm || "", interpLi1MaxCm: r.interpLi1MaxCm || "",
        interpLi2MinCm: r.interpLi2MinCm || "", interpLi2MaxCm: r.interpLi2MaxCm || "",
        beddingTrend: r.beddingTrend === "thinning" ? "thinning" : "",
        photo: null, photoCaption: "",
        modTecho: parseMod(r.modTechoType, r.modTechoCm, r.modTechoNotes, t),
        modMuro:  parseMod(r.modMuroType,  r.modMuroCm,  r.modMuroNotes,  t),
        bioturbIndex: (r.bioturbIndex !== "" && r.bioturbIndex != null)
          ? Math.min(6, Math.max(0, parseInt(r.bioturbIndex, 10) || 0)) : null,
        traceIchnos: r.traceIchnos
          ? r.traceIchnos.split(";").map(s => s.trim()).filter(s => ICHNO_TYPES.some(x => x[0] === s))
          : [],
        granulo: normGranulo(Object.fromEntries(Object.entries(GRAN_CSV).map(([k, h]) => [k, r[h]]))),
      };
    }).filter(Boolean);
    if (parsed.length === 0) { showToast("⚠ No se encontraron filas válidas"); return; }
    setUnits(parsed); setEditId(null); setF(DF);
    if (Object.keys(fileMeta).length) setMeta(m => ({ ...DEFAULT_META, ...fileMeta }));
    setSamples(parseCsvSamples(text).map(s => ({ ...s, id: `s${nextId++}` })));
    showToast(`✓ ${parsed.length} unidades cargadas desde CSV`);
    e.target.value = "";
  };
  const downloadTemplate = () => {
    downloadFile("columna_template.csv", CSV_TEMPLATE);
    showToast("✓ Template CSV descargado");
  };
  const exportCsv = () => {
    if (units.length === 0) { showToast("⚠ No hay datos para exportar"); return; }
    downloadFile("columna_estratigrafica.csv", generateCsv(units, meta, samples));
    showToast("✓ CSV exportado");
  };
  const exportSvg = () => {
    const svgNode = document.getElementById("colsvg");
    if (!svgNode) return;
    const xml = new XMLSerializer().serializeToString(svgNode);
    downloadFile("columna.svg", '<?xml version="1.0" encoding="UTF-8"?>\n' + xml, "image/svg+xml");
    showToast("✓ SVG exportado");
  };
  const exportKmz = async () => {
    if (units.length === 0) { showToast("⚠ No hay datos para exportar"); return; }
    const E = parseFloat(meta.utmE), N = parseFloat(meta.utmN);
    if (!isFinite(E) || !isFinite(N)) {
      showToast("⚠ Carga las coordenadas UTM en la pestaña Ubicación");
      setPanelTab("meta"); return;
    }
    const zone = parseInt(meta.utmZone, 10) || 19;
    const isSouth = (meta.utmHemi || "S").toUpperCase() !== "N";
    // Google Earth trabaja en WGS84: las UTM se transforman desde el datum de la ficha
    const start = utmToWgs84(E, N, zone, isSouth, meta.datum);
    const E2 = parseFloat(meta.utmE2), N2 = parseFloat(meta.utmN2);
    const hasEnd = isFinite(E2) && isFinite(N2);
    const end = hasEnd ? utmToWgs84(E2, N2, zone, isSouth, meta.datum) : null;
    const az = hasEnd ? utmBearing(E, N, E2, N2)
      : (isFinite(parseFloat(meta.azimuth)) ? parseFloat(meta.azimuth) : null);
    let pngBytes = null;
    try {
      const svgNode = document.getElementById("colsvg");
      if (svgNode) pngBytes = dataUrlToBytes(await svgToPngDataUrl(svgNode, 2));
    } catch { /* la imagen es opcional */ }
    const kml = buildKml(meta, units, start, end, az, !!pngBytes);
    const entries = [{ name: "doc.kml", data: new TextEncoder().encode(kml) }];
    if (pngBytes) entries.push({ name: "files/column.png", data: pngBytes });
    const fname = ((meta.locality || meta.project || "columna").trim() || "columna")
      .replace(/[^\w\-]+/g, "_").slice(0, 60) + ".kmz";
    downloadBlob(fname, makeKmz(entries));
    showToast(`✓ KMZ exportado${az != null ? ` · azimut ${Math.round(az)}°` : ""}`);
  };

  // ── Columnas del proyecto ──
  const agregarCols = (nuevas, msg) => {
    // una columna vacía en el editor se reemplaza en vez de acumularse
    const base = units.length || samples.length || meta.locality ? todas : todas.filter(c => c.id !== activeId);
    irA(nuevas[0].id, [...base, ...nuevas]);
    showToast(msg);
  };
  const colNueva = () => {
    const { project, author, date, datum, utmZone, utmHemi } = meta;
    const c = nuevaCol({ meta: { project, author, date, datum, utmZone, utmHemi } });
    irA(c.id, [...todas, c]); setPanelTab("meta"); setMobileView("edit");
    showToast("✓ Columna nueva: carga su ubicación y sus unidades");
  };
  const colDuplicar = () => {
    const c = nuevaCol({ meta: { ...meta, locality: ((meta.locality || "Columna") + " (copia)") }, units, samples });
    irA(c.id, [...todas, c]); showToast("✓ Columna duplicada");
  };
  const colBorrar = () => {
    const n = ext.correlaciones.filter(k => k.refs[activeId]).length;
    if (!confirm(`¿Borrar la columna «${nombreCol({ meta }, todas.findIndex(c => c.id === activeId))}» del proyecto?`
      + (n ? ` También sale de ${n} correlación(es).` : "") + " No se puede deshacer.")) return;
    const resto = todas.filter(c => c.id !== activeId);
    setExt(p => ({ correlaciones: p.correlaciones.map(k => {
      const refs = { ...k.refs }; delete refs[activeId]; return { ...k, refs };
    }) }));
    irA(null, resto.length ? resto : [nuevaCol()]); showToast("Columna borrada");
  };

  // ── Archivos sin pérdida, con fotos: .col.json (una columna) y .cols.json (proyecto) ──
  const baseName = ((meta.locality || meta.project || "proyecto").trim() || "proyecto")
    .replace(/[^\w\-]+/g, "_").slice(0, 60);
  const exportCol = () => {
    if (units.length === 0) { showToast("⚠ No hay nada que guardar"); return; }
    const data = { app: "columna-estratigrafica", version: 3,
      savedAt: new Date().toISOString(), meta, units, samples };
    downloadFile(baseName + ".col.json", JSON.stringify(data, null, 2), "application/json");
    showToast("✓ Columna guardada (.col.json)");
  };
  const exportJson = () => {
    if (todas.length === 1 && !ext.correlaciones.length && !ext.planos.length && !ext.fallas.length) { exportCol(); return; }
    const data = { app: "columna-estratigrafica", tipo: "proyecto", version: 4,
      savedAt: new Date().toISOString(), activa: activeId, columnas: todas, ...ext };
    downloadFile(((meta.project || "").trim().replace(/[^\w\-]+/g, "_").slice(0, 60) || "proyecto") + ".cols.json",
      JSON.stringify(data), "application/json");
    showToast(`✓ Proyecto guardado · ${todas.length} columnas (.cols.json)`);
  };
  const onJsonChosen = async e => {
    const files = [...(e.target.files || [])], sueltas = [];
    e.target.value = "";
    for (const file of files) {
      try {
        const data = JSON.parse(await file.text());
        if (Array.isArray(data.columnas)) {
          const lista = data.columnas.map(c => ({ ...nuevaCol(c), id: String(c.id || "c" + newUid()) }));
          if (!lista.length) throw new Error("vacío");
          if (todas.some(c => c.units.length) &&
              !confirm(`Abrir «${file.name}» reemplaza el proyecto actual (${todas.length} columna(s)). ¿Continuar?`)) return;
          setExtRaw(normExt(data)); irA(data.activa, lista);
          showToast(`✓ Proyecto abierto · ${lista.length} columnas`);
          return;
        }
        const arr = Array.isArray(data.units) ? data.units : (Array.isArray(data) ? data : null);
        if (!arr) throw new Error("formato");
        const c = nuevaCol({ meta: data.meta, units: arr, samples: data.samples });
        if (!c.units.length) { showToast("⚠ El archivo no tiene unidades válidas"); continue; }
        sueltas.push(c);
      } catch { showToast(`⚠ Archivo inválido: ${file.name}`); }
    }
    if (sueltas.length) agregarCols(sueltas, sueltas.length > 1 ? `✓ ${sueltas.length} columnas agregadas al proyecto`
      : `✓ Columna abierta · ${sueltas[0].units.length} unidades`);
  };
  // ── GPS → autocompleta UTM (base o techo) ──
  // Núcleo GPS reutilizable: pide posición y entrega UTM ya convertido a onOk(u, coords).
  const requestGpsUtm = onOk => {
    if (!("geolocation" in navigator)) {
      showToast("⚠ Este dispositivo no expone GPS al navegador"); return;
    }
    if (location.protocol !== "https:" && location.hostname !== "localhost") {
      showToast("⚠ El GPS solo funciona en https (abre la PWA desde GitHub Pages)"); return;
    }
    showToast("📍 Pidiendo GPS… (acepta el permiso)");
    navigator.geolocation.getCurrentPosition(pos => {
      const zone = parseInt(meta.utmZone, 10) || Math.floor((pos.coords.longitude + 180) / 6) + 1;
      const isSouth = (meta.utmHemi || "S").toUpperCase() !== "N";
      // El GPS entrega WGS84: se pasa al datum elegido en la ficha (PSAD56, SAD69…)
      const u = wgs84ToUtm(pos.coords.latitude, pos.coords.longitude, zone, isSouth, meta.datum);
      onOk(u, pos.coords);
    }, err => {
      showToast(`⚠ GPS: ${err.message || "no disponible"}`);
    }, { enableHighAccuracy: true, timeout: 30000, maximumAge: 0 });
  };
  const captureGps = which => requestGpsUtm((u, coords) => {
    const Ek = which === "base" ? "utmE" : "utmE2";
    const Nk = which === "base" ? "utmN" : "utmN2";
    setMeta(p => ({
      ...p,
      utmZone: String(u.zone), utmHemi: u.isSouth ? "S" : "N",
      [Ek]: u.E.toFixed(1), [Nk]: u.N.toFixed(1),
      ...(which === "base" && coords.altitude != null && !p.elevation
        ? { elevation: coords.altitude.toFixed(0) } : {}),
    }));
    const acc = coords.accuracy != null ? ` · ±${Math.round(coords.accuracy)} m` : "";
    showToast(`✓ GPS ${which === "base" ? "base" : "techo"} (${meta.datum || "WGS84"}): E ${u.E.toFixed(0)} / N ${u.N.toFixed(0)}${acc}`);
  });

  // ── Correlaciones ──
  const [corrSel, setCorrSel] = useState(null);
  // Toca un contacto: lo suma a la correlación elegida (o lo quita si ya estaba);
  // sin correlación elegida, empieza una nueva.
  const tocarContacto = (colId, ref) => {
    const sel = ext.correlaciones.find(k => k.id === corrSel);
    if (!sel) {
      const n = ext.correlaciones.length, id = "k" + newUid();
      setExt(p => ({ correlaciones: [...p.correlaciones, { id, nombre: `Correlación ${n + 1}`,
        color: Vista3D.COLORES[n % Vista3D.COLORES.length], tipo: "litologica", certeza: "inferida", refs: { [colId]: ref } }] }));
      setCorrSel(id);
      return;
    }
    const c = todas.find(x => x.id === colId), a = sel.refs[colId];
    const refs = { ...sel.refs };
    if (a && c && Geo3D.altura(c.units, a) === Geo3D.altura(c.units, ref)) delete refs[colId];
    else refs[colId] = ref;
    setExt(p => ({ correlaciones: p.correlaciones.map(k => k.id === sel.id ? { ...k, refs } : k) }));
  };

  // ── Puente con el 3D (src/3d/vista3d.js): datos y acciones siempre al día ──
  const ubicarPunto = (colId, lado, lat, lon, z) => {
    const mover = m => {
      const zona = m.utmE && m.utmN ? parseInt(m.utmZone, 10) || 19 : Math.floor((lon + 180) / 6) + 1;
      const u = wgs84ToUtm(lat, lon, zona, lat < 0, m.datum);
      const E = u.E.toFixed(1), N = u.N.toFixed(1);
      return { ...m, utmZone: String(zona), utmHemi: lat < 0 ? "S" : "N",
        ...(lado === "base" ? { utmE: E, utmN: N, elevation: String(Math.round(z)) } : { utmE2: E, utmN2: N }) };
    };
    if (colId === activeId) setMeta(mover);
    else setCols(l => l.map(c => c.id === colId ? { ...c, meta: mover(c.meta) } : c));
    showToast(`✓ ${lado === "base" ? "Base" : "Techo"} ubicad${lado === "base" ? "a" : "o"} · coordenadas escritas en la ficha`);
  };
  Vista3D.host = {
    cols: () => todas.map((c, i) => ({ ...c, nombre: nombreCol(c, i) })), activa: () => activeId,
    ext: () => ext, setExt, corrSel: () => corrSel, setCorrSel, tocar: tocarContacto, ubicar: ubicarPunto,
    aWgs: puntoWgs, aUtm: wgs84ToUtm, rumbo: parseRumbo, litologia: nombreLito, granulo: u => textoGranulo(u.granulo),
    textura: (us, sond) => texturaColumna(us, edgeStyle, sond), toast: showToast, idbGet, idbTx,
    descargar: downloadBlob, kmz: (n, e) => downloadBlob(n, makeKmz(e)),
    cerrar: () => setModo(m => m === "3d" ? "" : m), panel2d: () => setModo("panel"),
  };
  useEffect(() => { if (modo === "3d") Vista3D.abrir(); else Vista3D.cerrar(); }, [modo]);
  useEffect(() => { Vista3D.cambio(); }, [todas, ext, corrSel]);
  useEffect(() => { document.body.style.overflow = modo ? "hidden" : ""; }, [modo]);

  const printColumn = () => {
    if (units.length === 0) { showToast("⚠ No hay columna para imprimir"); return; }
    window.print();
  };

  // Photo handlers
  const onPhotoChosen = async e => {
    const file = e.target.files?.[0]; if (!file) return;
    try {
      const dataUrl = await compressPhoto(file, 1000, 0.8);
      ff("photo", dataUrl);
      showToast("✓ Foto agregada");
    } catch { showToast("⚠ Error al procesar foto"); }
    e.target.value = "";
  };

  // ── Styles ─────────────────────────────────────────────────────
  const inputStyle = {
    width: "100%", fontFamily: SANS, fontSize: 13,
    padding: "6px 8px", border: `1px solid ${T.inputBd}`,
    background: T.inputBg, color: T.text, borderRadius: 3, outline: "none",
  };
  const lblStyle = { fontSize: 12.5, color: T.text2, fontFamily: SANS,
    display: "flex", flexDirection: "column", gap: 4, fontWeight: 500 };
  const secStyle = {
    fontSize: 12, color: T.borderDk, fontFamily: SERIF, fontStyle: "italic",
    letterSpacing: ".04em", marginTop: 14, paddingTop: 11,
    borderTop: `1px solid ${T.border}`, textTransform: "uppercase",
  };
  const btnBase = {
    fontFamily: SANS, fontSize: 12.5, padding: "7px 11px",
    border: `1px solid ${T.borderDk}`, borderRadius: 3, cursor: "pointer",
    background: T.card, color: T.text, fontWeight: 500,
    transition: "all .12s",
  };
  const btnPrimary = {
    ...btnBase, background: T.green, color: T.hdrFg,
    border: `1px solid ${T.green}`, fontWeight: 600,
    boxShadow: "0 2px 0 rgba(45,95,78,.3)",
  };
  // En móvil agrandamos el target táctil (mín. ~34 px de alto) sin tocar el desktop
  const btnSmall = { ...btnBase, fontSize: isNarrow ? 13 : 12,
    padding: isNarrow ? "7px 12px" : "2px 7px",
    minHeight: isNarrow ? 34 : undefined };
  // Botón de grupo toggle (selección excluyente): verde si activo
  const tgStyle = active => ({
    flex: 1, cursor: "pointer", borderRadius: 3,
    background: active ? "#E3EEDD" : T.inputBg,
    border: `1px solid ${active ? T.green : T.inputBd}`,
    color: active ? T.green : T.text2,
    fontWeight: active ? 700 : 500,
  });

  return (
    <div style={{
      display: "flex", flexDirection: "column", minHeight: "100dvh",
      background: `
        repeating-linear-gradient(0deg, transparent 0, transparent 27px,
          rgba(139,107,71,.06) 27px, rgba(139,107,71,.06) 28px),
        radial-gradient(ellipse at top left, #EFE0C2 0%, ${T.pageBg} 60%, #D8C9A8 100%)`,
      fontFamily: SANS, color: T.text,
    }}>
      <input ref={csvInputRef}   type="file" accept=".csv,text/csv"
             onChange={onCsvChosen}   style={{ display: "none" }} />
      <input ref={photoInputRef} type="file" accept="image/*"
             onChange={onPhotoChosen} style={{ display: "none" }} />
      <input ref={jsonInputRef}  type="file" accept=".json,application/json" multiple
             onChange={onJsonChosen}  style={{ display: "none" }} />

      {modo === "panel" && (
        <PanelCorrelacion cols={todas} ext={ext} setExt={setExt} corrSel={corrSel} setCorrSel={setCorrSel}
          tocar={tocarContacto} edgeStyle={edgeStyle} isNarrow={isNarrow} showToast={showToast}
          inputStyle={inputStyle} btnBase={btnBase} btnSmall={btnSmall}
          cerrar={() => setModo("")} ver3d={() => setModo("3d")} />
      )}

      {/* ═══ TOP BAR ═══ */}
      <div style={{
        background: T.hdrBg, color: T.hdrFg,
        padding: "12px 22px",
        paddingTop: "calc(12px + env(safe-area-inset-top))",
        paddingLeft: "calc(22px + env(safe-area-inset-left))",
        paddingRight: "calc(22px + env(safe-area-inset-right))",
        display: "flex", alignItems: "center", gap: 16,
        borderBottom: `3px double ${T.gold}`, flexShrink: 0, flexWrap: "wrap",
      }}>
        <div style={{ fontFamily: SERIF, fontSize: 22, fontStyle: "italic",
                      letterSpacing: ".02em" }}>
          Columna&nbsp;Estratigráfica
        </div>
        <div style={{ fontSize: 12.5, color: "#D9B25C", borderLeft: `1px solid ${T.gold}`,
                      paddingLeft: 16, marginLeft: 6 }}>
          Editor de campo · v__VERSION__
        </div>
        <div style={{ flex: 1 }} />
        <div style={{ display: "flex", gap: 7, flexWrap: "wrap" }}>
          {[["💾 Guardar", exportJson, "Guardar todo sin pérdida, con fotos: .col.json (una columna) o .cols.json (proyecto con varias)"],
            ["📂 Abrir", () => jsonInputRef.current?.click(), "Abrir columnas .col.json (se agregan al proyecto) o un proyecto .cols.json (lo reemplaza)"],
            ...(!isNarrow ? [
              ["Plantilla CSV", downloadTemplate, "Descargar plantilla CSV con ejemplos"],
              ["Cargar CSV", () => csvInputRef.current?.click(), "Cargar columna desde CSV"],
            ] : []),
            ["Exportar CSV", exportCsv, "Exportar columna actual a CSV"],
            ["Exportar SVG", exportSvg, "Descargar columna como SVG"],
            ["🖨 PDF", printColumn, "Imprimir / exportar a PDF (solo la columna)"],
            ["Google Earth", exportKmz, "Exportar a Google Earth (KMZ) usando las coordenadas UTM"]].map(([label, fn, tip]) => (
            <button key={label} onClick={fn} title={tip} style={{
              ...btnBase, background: "transparent", color: T.hdrFg,
              border: `1px solid ${T.gold}`, fontSize: 12.5,
            }}>{label}</button>
          ))}
          <button onClick={() => setShowHelp(true)} style={{
            ...btnBase, background: T.gold, color: T.hdrBg,
            border: `1px solid ${T.gold}`, fontSize: 12.5, fontWeight: 700,
          }} title="Guía de valores válidos para el CSV">?</button>
        </div>
      </div>

      {/* ═══ COLUMNAS DEL PROYECTO ═══ */}
      <div style={{ display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap", flexShrink: 0,
        padding: "7px 16px", background: T.panelAlt, borderBottom: `1px solid ${T.border}` }}>
        <select aria-label="Columna en el editor" value={activeId} onChange={e => irA(e.target.value)}
          style={{ ...inputStyle, width: "auto", flex: "0 1 260px", minWidth: 150, fontWeight: 600 }}>
          {todas.map((c, i) => (
            <option key={c.id} value={c.id}>{i + 1}. {nombreCol(c, i)} ({c.units.length})</option>
          ))}
        </select>
        <button style={btnSmall} onClick={colNueva} title="Agregar una columna vacía al proyecto">＋ Nueva</button>
        <button style={btnSmall} onClick={colDuplicar} title="Duplicar la columna que está en el editor">⧉ Duplicar</button>
        <button style={btnSmall} onClick={colBorrar} title="Borrar del proyecto la columna que está en el editor">🗑 Borrar</button>
        {todas.length > 1 && <button style={btnSmall} onClick={exportCol}
          title="Guardar solo esta columna (.col.json)">⬇ Solo esta</button>}
        <div style={{ flex: 1 }} />
        <button style={{ ...btnSmall, background: T.green, color: T.hdrFg, borderColor: T.green, fontWeight: 700 }}
          onClick={() => setModo("3d")} title="Ver las columnas sobre el relieve, trazar planos y correlacionar">⬢ 3D</button>
        <button style={{ ...btnSmall, background: T.indigo, color: T.hdrFg, borderColor: T.indigo, fontWeight: 700 }}
          onClick={() => setModo("panel")} title="Panel de correlación entre columnas">⇌ Correlación</button>
      </div>

      {/* ═══ MAIN AREA ═══ */}
      <div style={{ display: "flex", flex: 1, minHeight: 0,
        flexDirection: isNarrow ? "column" : "row" }}>

        {/* ═══ CONMUTADOR MÓVIL (Editar / Columna) ═══ */}
        {isNarrow && (
          <div style={{ display: "flex", flexShrink: 0,
            background: T.panelAlt, borderBottom: `1px solid ${T.border}` }}>
            {[["edit", "✎ Editar"], ["column", "📊 Columna"]].map(([id, lbl]) => (
              <button key={id} onClick={() => setMobileView(id)} style={{
                flex: 1, padding: "13px 6px", fontFamily: SANS, fontSize: 15,
                border: "none", cursor: "pointer", letterSpacing: ".03em",
                borderBottom: `3px solid ${mobileView === id ? T.green : "transparent"}`,
                background: mobileView === id ? T.panel : "transparent",
                color: mobileView === id ? T.text : T.text3,
                fontWeight: mobileView === id ? 700 : 500 }}>{lbl}</button>
            ))}
          </div>
        )}

        {/* ═══ FORM PANEL ═══ */}
        <div style={{
          width: isNarrow ? "100%" : 336,
          flex: isNarrow ? "1 1 auto" : "0 0 auto", minHeight: 0,
          background: T.panel,
          borderRight: isNarrow ? "none" : `1px solid ${T.border}`,
          display: (!isNarrow || mobileView === "edit") ? "flex" : "none",
          flexDirection: "column", overflowY: "auto",
          paddingBottom: isNarrow ? "env(safe-area-inset-bottom)" : undefined,
        }}>
          {/* TAB BAR */}
          <div style={{ display: "flex", borderBottom: `1px solid ${T.border}`,
                        background: T.panel, flexShrink: 0 }}>
            {PANEL_TABS.map(([id, lbl]) => (
              <button key={id} onClick={() => setPanelTab(id)} style={{
                flex: "1 1 auto", fontFamily: SANS, fontSize: 12.5, padding: "11px 3px", whiteSpace: "nowrap",
                cursor: "pointer", border: "none",
                borderBottom: `2px solid ${panelTab === id ? T.green : "transparent"}`,
                background: panelTab === id ? T.panelAlt : "transparent",
                color: panelTab === id ? T.text : T.text3,
                fontWeight: panelTab === id ? 700 : 500, letterSpacing: ".02em",
              }}>{lbl}</button>
            ))}
          </div>

          {panelTab === "meta" && (
            <MetaForm meta={meta} setMeta={setMeta} inputStyle={inputStyle}
              lblStyle={lblStyle} secStyle={secStyle} btnBase={btnBase}
              captureGps={captureGps} />
          )}

          {panelTab === "samples" && (
            <SamplesForm samples={samples} addSample={addSample} delSample={delSample}
              totalH={totalH} inputStyle={inputStyle} lblStyle={lblStyle}
              secStyle={secStyle} btnPrimary={btnPrimary} btnSmall={btnSmall} btnBase={btnBase}
              requestGpsUtm={requestGpsUtm} meta={meta} esSondaje={esSondaje} />
          )}

          {/* ═══ THICKNESS TAB ═══ */}
          {panelTab === "thickness" && (<>
          <div style={{
            padding: "10px 16px", background: T.panelAlt,
            borderBottom: `1px solid ${T.border}`,
            fontFamily: SERIF, fontSize: 14, fontStyle: "italic",
            color: T.text, display: "flex", alignItems: "center", gap: 8,
          }}>
            <span style={{ color: editId ? T.rust : T.indigo, fontSize: 16 }}>📐</span>
            {editId ? "Espesor — editando unidad" : "Espesor — nueva unidad"}
          </div>
          <div style={{ padding: "12px 16px", display: "flex",
                        flexDirection: "column", gap: 9, flex: 1 }}>

            <div style={{ ...secStyle, marginTop: 0, paddingTop: 0,
                          borderTop: "none" }}>· Modo de cálculo ·</div>

            <div style={lblStyle}>
              <div style={{ display: "flex", gap: 6 }}>
                {[["badgley", "🧮 Calcular (Badgley)", "rumbo, manteo, dh y Δh"],
                  ["manual", "✍️ Ingresar manual", "medición directa (ej. ritmitas)"]].map(([v, l, d]) => (
                  <button key={v} type="button" onClick={() => ff("thicknessMode", v)}
                    style={{ ...tgStyle(f.thicknessMode === v), padding: "7px 8px",
                      fontSize: 12.5, textAlign: "left", lineHeight: 1.35 }}>
                    <div>{l}</div>
                    <div style={{ fontSize: 11, color: T.text3, fontFamily: SERIF,
                      fontStyle: "italic", marginTop: 1 }}>{d}</div>
                  </button>
                ))}
              </div>
            </div>

            {f.thicknessMode === "manual" ? (<>
              <label style={lblStyle}>Espesor real (m)
                <input type="number" min="0.001" step="0.01" placeholder="ej: 0.50  (50 cm)"
                  value={f.thickness} onChange={e => ff("thickness", e.target.value)}
                  style={inputStyle} />
                <span style={{ fontSize: 11.5, color: T.text3, fontStyle: "italic", fontFamily: SERIF }}>
                  Ideal para ritmitas finas o cuando la columna está medida con flexómetro
                  contra el afloramiento.
                </span>
              </label>
            </>) : (<>
              <div style={secStyle}>· Orientación del estrato ·</div>

              <label style={lblStyle}>Rumbo (azimut 0–360° o cuadrantal N30°E)
                {(() => {
                  const az = parseRumbo(f.rumbo);
                  const err = f.rumbo.trim() !== "" && az == null;
                  return (
                    <>
                      <input type="text" placeholder="ej: 320  ·  N40°W  ·  040"
                        value={f.rumbo} onChange={e => ff("rumbo", e.target.value)}
                        style={{ ...inputStyle, borderColor: err ? T.danger : T.inputBd }} />
                      {err && <span style={{ color: T.danger, fontSize: 11.5 }}>Formato no reconocido</span>}
                      {!err && az != null && <span style={{ color: T.green, fontSize: 11.5 }}>→ Azimut {az.toFixed(1)}°</span>}
                    </>
                  );
                })()}
              </label>

              <div style={{ display: "flex", gap: 8 }}>
                <label style={{ ...lblStyle, flex: 1 }}>Manteo δ (°)
                  <input type="number" step="any" min="0" max="90" placeholder="0–90"
                    value={f.manteo} onChange={e => ff("manteo", e.target.value)}
                    style={inputStyle} />
                </label>
                <div style={{ ...lblStyle, flex: 1.3 }}>
                  <span>Dir. buzamiento (respecto al rumbo)</span>
                  <div style={{ display: "flex", gap: 4, marginTop: 3 }}>
                    {[["derecha", "Der. (+90°)"], ["izquierda", "Izq. (−90°)"]].map(([v, l]) => (
                      <button key={v} type="button" onClick={() => ff("dirBuz", v)}
                        style={{ ...tgStyle(f.dirBuz === v), padding: "6px 4px",
                          fontSize: 12 }}>{l}</button>
                    ))}
                  </div>
                </div>
              </div>

              <div style={secStyle}>· Geometría del recorrido ·</div>

              <label style={lblStyle}>Azimut de la traza (°)
                <input type="number" step="any" min="0" max="360"
                  placeholder={sectionAz != null ? `default ${Math.round(sectionAz)}° (de UTM)` : "0–360"}
                  value={f.azTraza} onChange={e => ff("azTraza", e.target.value)}
                  style={inputStyle} />
                <span style={{ fontSize: 11.5, color: T.text3, fontStyle: "italic", fontFamily: SERIF }}>
                  Cómo caminaste en el cerro (base→techo). {sectionAz != null
                    ? <>UTM sugiere <b>{Math.round(sectionAz)}°</b>.</>
                    : <>Carga UTM en pestaña Ubicación para autocompletar.</>}
                </span>
              </label>

              <div style={{ display: "flex", gap: 8 }}>
                <label style={{ ...lblStyle, flex: 1 }}>Largo en planta dh (m)
                  <input type="number" step="any" min="0" placeholder="m horizontales"
                    value={f.dh} onChange={e => ff("dh", e.target.value)}
                    style={inputStyle} />
                </label>
                <label style={{ ...lblStyle, flex: 1 }}>Desnivel Δh (m, absoluto)
                  <input type="number" step="any" min="0" placeholder="ej: 12.5"
                    value={f.deltaH} onChange={e => ff("deltaH", e.target.value)}
                    style={inputStyle} />
                </label>
              </div>
              <div style={{ fontSize: 11.5, color: T.text3, fontFamily: SERIF,
                fontStyle: "italic", marginTop: -4 }}>
                dh = distancia horizontal de la traza · Δh = desnivel topográfico (siempre positivo).
              </div>

              <div style={lblStyle}>
                <span>Relación pendiente / buzamiento</span>
                <div style={{ display: "flex", gap: 6, marginTop: 4 }}>
                  {[["neg", "− Δh·cos δ", "Pendiente cae hacia el MISMO lado del manteo"],
                    ["pos", "+ Δh·cos δ", "Pendiente cae en sentido CONTRARIO al manteo"]].map(([v, l, d]) => (
                    <button key={v} type="button" onClick={() => ff("signChoice", v)}
                      style={{ ...tgStyle(f.signChoice === v), padding: "7px 8px",
                        fontSize: 12, textAlign: "left", lineHeight: 1.35 }}>
                      <div style={{ fontFamily: MONO }}>{l}</div>
                      <div style={{ fontSize: 11, color: T.text3, fontFamily: SERIF, fontStyle: "italic", marginTop: 1 }}>{d}</div>
                    </button>
                  ))}
                </div>
              </div>
            </>)}

            {/* Resultado del cálculo */}
            <div style={secStyle}>· Resultado ·</div>
            {(() => {
              const t = realFor(f);
              if (t != null && t > 0) {
                const g = f.thicknessMode !== "manual" ? unitGeometry(f) : null;
                return (
                  <div style={{ padding: "10px 12px",
                    background: (g && g.espesor < 0) ? "#F8D8CC" : "#E3EEDD",
                    border: `1px solid ${(g && g.espesor < 0) ? T.danger : T.green}`,
                    borderRadius: 4, fontSize: 13, fontFamily: MONO, color: T.text }}>
                    <div>Espesor real ≈ <b style={{ fontSize: 16 }}>{t.toFixed(2)} m</b>
                      <span style={{ fontSize: 12, color: T.text3, marginLeft: 6 }}>
                        ({f.thicknessMode === "manual" ? "manual" : "Badgley"})
                      </span>
                    </div>
                    {g && g.espesor < 0 && (
                      <div style={{ color: T.danger, fontSize: 12, marginTop: 3 }}>⚠ Valor negativo ({g.espesor.toFixed(2)} m) — revisá la relación pendiente/buzamiento. No se puede agregar así.</div>
                    )}
                    {g && isFinite(g.espesor) && (
                      <div style={{ fontSize: 11.5, color: T.text3, fontFamily: SERIF,
                        fontStyle: "italic", marginTop: 3 }}>
                        γ {g.gamma.toFixed(1)}° · manteo aparente {g.manteoAparente.toFixed(1)}°
                        · plani {g.termPlani.toFixed(2)} m · topo {g.termTopo.toFixed(2)} m
                      </div>
                    )}
                  </div>
                );
              }
              return (
                <div style={{ padding: "8px 10px", background: T.panelAlt,
                  border: `1px dashed ${T.border}`, borderRadius: 3,
                  fontSize: 12.5, color: T.text3, fontFamily: SERIF, fontStyle: "italic" }}>
                  {f.thicknessMode === "manual"
                    ? "Ingresá el espesor en metros arriba."
                    : "Carga rumbo, manteo, dh y Δh para calcular el espesor real."}
                </div>
              );
            })()}
          </div>
          </>)}

          {panelTab === "units" && (<>
          <div style={{
            padding: "10px 16px", background: T.panelAlt,
            borderBottom: `1px solid ${T.border}`,
            fontFamily: SERIF, fontSize: 14, fontStyle: "italic",
            color: T.text, display: "flex", alignItems: "center", gap: 8,
          }}>
            <span style={{ color: editId ? T.rust : T.green, fontSize: 16 }}>
              {editId ? "✎" : "✚"}
            </span>
            {editId ? "Editando unidad" : "Nueva unidad"}
          </div>

          <div style={{ padding: "12px 16px", display: "flex",
                        flexDirection: "column", gap: 9, flex: 1 }}>

            {/* Chip de espesor — conectado al tab Espesor */}
            {(() => {
              const t = realFor(f);
              const neg = negBadgley(f);
              const hasVal = t != null && t > 0 && !neg;
              return (
                <button type="button" onClick={() => setPanelTab("thickness")}
                  style={{
                    width: "100%", padding: "9px 12px", cursor: "pointer",
                    background: hasVal ? "#E3EEDD" : neg ? "#F8D8CC" : "#FFF3E0",
                    border: `1px solid ${hasVal ? T.green : neg ? T.danger : T.gold}`,
                    borderRadius: 4, display: "flex", alignItems: "center",
                    justifyContent: "space-between", gap: 8,
                    transition: "all .12s",
                  }}>
                  <span style={{ fontFamily: MONO, fontSize: 13, color: T.text, fontWeight: 600 }}>
                    {hasVal
                      ? <>📐 Espesor: {t.toFixed(2)} m <span style={{ fontWeight: 400, fontSize: 12, color: T.text3 }}>({f.thicknessMode === "manual" ? "manual" : "Badgley"})</span></>
                      : neg ? <>⚠ Espesor negativo — revisar</>
                      : <>⚠ Sin espesor — configurar</>}
                  </span>
                  <span style={{ fontSize: 12.5, color: hasVal ? T.green : T.gold, fontWeight: 600 }}>→</span>
                </button>
              );
            })()}

            <div style={secStyle}>· Litología ·</div>

            <div style={lblStyle}>
              <span>Litología</span>
              <LithoPicker value={f.lithoId} onChange={id => {
                const li = findL(id);
                ff("lithoId", id); ff("grainSize", li[3]);
                if (id === f.lithoId2) ff("lithoId2", "");
              }} />
            </div>

            <label style={lblStyle}>Color (Munsell / descriptivo)
              <input type="text" placeholder="5Y 6/2 · gris oliva pálido"
                value={f.color} onChange={e => ff("color", e.target.value)}
                style={inputStyle} />
            </label>
            <details style={{ marginTop: -4 }}>
              <summary style={{ fontSize: 12, color: T.indigo, cursor: "pointer",
                fontFamily: SANS, userSelect: "none" }}>🎨 Paleta Munsell</summary>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(6, 1fr)",
                gap: 3, marginTop: 5 }}>
                {MUNSELL.map(m => (
                  <button key={m[0]} type="button" title={`${m[0]} · ${m[1]}`}
                    onClick={() => ff("color", `${m[0]} · ${m[1]}`)}
                    style={{ aspectRatio: "1", background: m[2], cursor: "pointer",
                      border: `1px solid ${T.borderDk}`, borderRadius: 2 }} />
                ))}
              </div>
            </details>

            <label style={lblStyle}>Granulometría
              <select value={f.grainSize} style={inputStyle}
                onChange={e => ff("grainSize", e.target.value)}>
                {GRAIN.map(g => <option key={g[0]} value={g[0]}>{g[1]}</option>)}
              </select>
            </label>

            <div style={{
              marginTop: 4, padding: "8px 10px",
              background: f.lithoId2 ? "#F5E8CC" : T.panelAlt,
              border: `1px solid ${f.lithoId2 ? T.gold : T.border}`,
              borderRadius: 3, transition: "all .15s",
            }}>
              <label style={{ ...lblStyle, flexDirection: "row",
                alignItems: "center", gap: 7, cursor: "pointer", fontWeight: 600 }}>
                <input type="checkbox" checked={!!f.lithoId2}
                  onChange={e => {
                    if (e.target.checked) {
                      const def = f.lithoId === "shale" ? "sandstone" : "shale";
                      ff("lithoId2", def);
                      if (!f.lithoRatio) ff("lithoRatio", 0.5);
                    } else ff("lithoId2", "");
                  }}
                  style={{ cursor: "pointer" }} />
                <span style={{ color: f.lithoId2 ? T.borderDk : T.text2 }}>
                  Paquete de intercalación
                </span>
              </label>
              {f.lithoId2 && (
                <div style={{ marginTop: 8, display: "flex",
                  flexDirection: "column", gap: 7 }}>
                  <div style={lblStyle}>
                    <span>Litología secundaria</span>
                    <LithoPicker value={f.lithoId2}
                      onChange={id => ff("lithoId2", id)}
                      exclude={f.lithoId} />
                  </div>
                  <label style={lblStyle}>
                    Proporción {Math.round(f.lithoRatio * 100)}% / {Math.round((1 - f.lithoRatio) * 100)}%
                    <input type="range" min="0.1" max="0.9" step="0.05"
                      value={f.lithoRatio}
                      onChange={e => ff("lithoRatio", parseFloat(e.target.value))}
                      style={{ width: "100%", accentColor: T.green }} />
                  </label>
                  <div style={{ fontSize: 11.5, color: T.text3, fontStyle: "italic",
                    fontFamily: SERIF, marginTop: -2 }}>
                    Se visualiza como bandas alternadas en la columna.
                  </div>
                  <label style={{ ...lblStyle, flexDirection: "row",
                    alignItems: "center", gap: 7, cursor: "pointer", marginTop: 4 }}>
                    <input type="checkbox" checked={f.beddingTrend === "thinning"}
                      onChange={e => ff("beddingTrend", e.target.checked ? "thinning" : "")}
                      style={{ cursor: "pointer" }} />
                    <span style={{ color: f.beddingTrend === "thinning" ? T.rust : T.text2,
                      fontStyle: "italic", fontSize: 12.5 }}>
                      Estrato decreciente hacia arriba
                    </span>
                  </label>
                  <div style={{ marginTop: 6, padding: "7px 9px", background: T.card,
                    border: `1px solid ${T.cardEdge}`, borderRadius: 3 }}>
                    <div style={{ fontSize: 11.5, color: T.text2, fontFamily: SANS,
                      fontWeight: 600, marginBottom: 5 }}>Espesores individuales (cm)</div>
                    <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                      <span style={{ fontSize: 11, color: T.text3, whiteSpace: "nowrap", minWidth: 22 }}>Li₁</span>
                      <input type="number" min="0" step="0.1" placeholder="mín"
                        value={f.interpLi1MinCm} onChange={e => ff("interpLi1MinCm", e.target.value)}
                        style={{ ...inputStyle, flex: 1, padding: "4px 6px", fontSize: 12.5 }} />
                      <span style={{ fontSize: 11, color: T.text3 }}>–</span>
                      <input type="number" min="0" step="0.1" placeholder="máx"
                        value={f.interpLi1MaxCm} onChange={e => ff("interpLi1MaxCm", e.target.value)}
                        style={{ ...inputStyle, flex: 1, padding: "4px 6px", fontSize: 12.5 }} />
                    </div>
                    <div style={{ display: "flex", gap: 6, alignItems: "center", marginTop: 4 }}>
                      <span style={{ fontSize: 11, color: T.text3, whiteSpace: "nowrap", minWidth: 22 }}>Li₂</span>
                      <input type="number" min="0" step="0.1" placeholder="mín"
                        value={f.interpLi2MinCm} onChange={e => ff("interpLi2MinCm", e.target.value)}
                        style={{ ...inputStyle, flex: 1, padding: "4px 6px", fontSize: 12.5 }} />
                      <span style={{ fontSize: 11, color: T.text3 }}>–</span>
                      <input type="number" min="0" step="0.1" placeholder="máx"
                        value={f.interpLi2MaxCm} onChange={e => ff("interpLi2MaxCm", e.target.value)}
                        style={{ ...inputStyle, flex: 1, padding: "4px 6px", fontSize: 12.5 }} />
                    </div>
                  </div>
                </div>
              )}
            </div>

            <details key={`gr${editId || "n"}`} open={!!f.granulo && !!editId} style={{ borderTop: `1px solid ${T.border}`, paddingTop: 8 }}>
              <summary style={{ fontSize: 12.5, color: T.indigo, cursor: "pointer", fontFamily: SANS, userSelect: "none" }}>
                Proporción de grava, arena y finos</summary>
              <div style={{ display: "grid", gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)", gap: 8, marginTop: 8 }}>
                {[["grava", "Grava (%)"], ["arena", "Arena (%)"], ["fino", "Finos (%)"], ["bol", "Bolones (%), aparte"]].map(([k, n]) => (
                  <label key={k} style={lblStyle}>{n}
                    <input type="text" inputMode="decimal" value={f.granulo?.[k] ?? ""} style={inputStyle}
                      onChange={e => ff("granulo", { ...(f.granulo || {}), [k]: e.target.value })} />
                  </label>))}
                {[["tmaxGrava", "Tamaño máx. grava", "7,6 cm"], ["tmaxBolon", "Tamaño máx. bolones", "20 cm"]].map(([k, n, p]) => (
                  <label key={k} style={lblStyle}>{n}
                    <input type="text" placeholder={p} value={f.granulo?.[k] ?? ""} style={inputStyle}
                      onChange={e => ff("granulo", { ...(f.granulo || {}), [k]: e.target.value })} />
                  </label>))}
              </div>
              <label style={{ ...lblStyle, marginTop: 8 }}>Origen del dato
                <select value={f.granulo?.origen || ""} style={inputStyle}
                  onChange={e => ff("granulo", { ...(f.granulo || {}), origen: e.target.value })}>
                  <option value="">Sin indicar</option>
                  {GRAN_ORIGEN.map(([v, n]) => <option key={v} value={v}>{n}</option>)}
                </select>
              </label>
              <label style={{ ...lblStyle, marginTop: 8 }}>Fuente
                <input type="text" placeholder="Informe, página o muestra" value={f.granulo?.fuente || ""} style={inputStyle}
                  onChange={e => ff("granulo", { ...(f.granulo || {}), fuente: e.target.value })} />
              </label>
              {matrizGran(f.granulo, f.lithoId) != null && (
                <p style={{ margin: "8px 0 0", fontSize: 12.5, color: T.text2, fontFamily: SANS }}>
                  Matriz (arena + finos, bajo malla N° 4, 4,75 mm), calculada: {txtPct(matrizGran(f.granulo, f.lithoId))} % de la fracción bajo 7,6 cm</p>)}
              {sumaGran(f.granulo) > 0 && Math.abs(sumaGran(f.granulo) - 100) > 1 && (
                <p style={{ margin: "8px 0 0", fontSize: 12.5, color: T.danger, fontFamily: SANS }}>
                  Grava, arena y finos suman {txtPct(sumaGran(f.granulo))} %, no 100 %. Se guarda igual.</p>)}
              {["bol", "grava", "arena", "fino"].some(k => String(f.granulo?.[k] ?? "").trim() && numPct(f.granulo[k]) == null) && (
                <p style={{ margin: "8px 0 0", fontSize: 12.5, color: T.danger, fontFamily: SANS }}>
                  Hay un porcentaje que no es un número entre 0 y 100: no se guardará.</p>)}
            </details>

            <div style={secStyle}>· Crono / Litoestratigrafía ·</div>

            <label style={lblStyle}>Edad (cronoestratigrafía)
              <input type="text" placeholder="Jurásico Sup. · Titoniano"
                value={f.age} onChange={e => ff("age", e.target.value)}
                style={inputStyle} />
            </label>
            <label style={lblStyle}>Formación / Miembro
              <input type="text" placeholder="Fm. Río Damas · Mb. inferior"
                value={f.formation} onChange={e => ff("formation", e.target.value)}
                style={inputStyle} />
            </label>

            <div style={secStyle}>· Sedimentología ·</div>

            <div style={lblStyle}>
              <span>Estructuras — símbolos
                {(f.structSymbols || []).length > 0 && (
                  <span style={{ marginLeft: 6, color: T.green, fontSize: 12, fontWeight: 700 }}>
                    {(f.structSymbols || []).length} sel.
                  </span>
                )}
              </span>
              <div style={{ marginTop: 3, border: `1px solid ${T.border}`, borderRadius: 3,
                background: T.inputBg }}>
                {STRUCT_GROUPS.map(g => {
                  const groupItems = STRUCTS.filter(s => s[2] === g);
                  const activeInGroup = groupItems.filter(s => (f.structSymbols || []).includes(s[0])).length;
                  const isOpen = openStructGroups.has(g);
                  return (
                    <div key={g}>
                      <button
                        type="button"
                        onClick={() => toggleStructGroup(g)}
                        style={{ display: "flex", alignItems: "center", justifyContent: "space-between",
                          width: "100%", padding: "5px 8px", background: T.panelAlt,
                          border: "none", borderBottom: `1px solid ${T.border}`,
                          cursor: "pointer", textAlign: "left", minHeight: 34 }}>
                        <span style={{ fontSize: 11, fontWeight: 700, color: T.text3,
                          letterSpacing: "0.04em", textTransform: "uppercase" }}>{g}</span>
                        <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                          {activeInGroup > 0 && (
                            <span style={{ fontSize: 11, fontWeight: 700, color: T.green,
                              background: "#D6EDD5", borderRadius: 8, padding: "1px 5px" }}>
                              {activeInGroup}
                            </span>
                          )}
                          <span style={{ fontSize: 12, color: T.text3 }}>{isOpen ? "▲" : "▼"}</span>
                        </span>
                      </button>
                      {isOpen && groupItems.map(s => {
                        const on = (f.structSymbols || []).includes(s[0]);
                        return (
                          <label key={s[0]} style={{ display: "flex", alignItems: "center",
                            gap: 7, padding: "5px 8px", cursor: "pointer",
                            background: on ? "#E8F2E3" : "transparent",
                            borderBottom: `1px solid ${T.cardEdge}`,
                            minHeight: 34 }}>
                            <input type="checkbox" checked={on}
                              onChange={() => toggleStruct(s[0])}
                              style={{ cursor: "pointer", accentColor: T.green, width: 16, height: 16 }} />
                            <StructIcon id={s[0]} size={18} />
                            <span style={{ fontSize: 12.5, color: on ? T.green : T.text,
                              fontWeight: on ? 600 : 400, flex: 1 }}>{s[1]}</span>
                          </label>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>

            <label style={lblStyle}>Estructuras — descripción
              <textarea rows={2} placeholder="Detalle: fiamme, disyunción columnar, sets de 20 cm..."
                value={f.structures} onChange={e => ff("structures", e.target.value)}
                style={{ ...inputStyle, resize: "vertical" }} />
            </label>

            <label style={lblStyle}>Fósiles · Datación geocronológica
              <input type="text" placeholder="Bivalvos; U-Pb 87±2 Ma"
                value={f.fossilsDating} onChange={e => ff("fossilsDating", e.target.value)}
                style={inputStyle} />
            </label>

            <div style={lblStyle}>
              <span>Índice de bioturbación (BI)
                {f.bioturbIndex != null && (
                  <span style={{ marginLeft: 6, color: T.indigo, fontSize: 12, fontWeight: 700 }}>
                    BI = {f.bioturbIndex}
                  </span>
                )}
              </span>
              <div style={{ display: "flex", gap: 3, marginTop: 3 }}>
                {[null,0,1,2,3,4,5,6].map(v => {
                  const lbl = v == null ? "–" : String(v);
                  const on  = f.bioturbIndex === v;
                  return (
                    <button key={lbl} type="button"
                      onPointerDown={e => { e.preventDefault(); ff("bioturbIndex", v); }}
                      style={{ flex: 1, padding: "5px 2px", fontSize: 12.5, fontFamily: MONO,
                        border: `1px solid ${on ? T.indigo : T.border}`,
                        borderRadius: 3, cursor: "pointer", minHeight: 30,
                        background: on ? "#DDEAF5" : T.inputBg,
                        color: on ? T.indigo : T.text2, fontWeight: on ? 700 : 400 }}>
                      {lbl}
                    </button>
                  );
                })}
              </div>
              <span style={{ fontSize: 11, color: T.text3, marginTop: 2 }}>
                0 sin bioturb. · 3 ~50% · 6 completa (Droser &amp; Bottjer 1986)
              </span>
            </div>

            <div style={lblStyle}>
              <span>Trazas fósiles / Icnofácies
                {(f.traceIchnos || []).length > 0 && (
                  <span style={{ marginLeft: 6, color: T.indigo, fontSize: 12, fontWeight: 700 }}>
                    {(f.traceIchnos || []).length} sel.
                  </span>
                )}
              </span>
              <div style={{ marginTop: 3, border: `1px solid ${T.border}`, borderRadius: 3,
                background: T.inputBg }}>
                {ICHNO_GROUPS.map(g => {
                  const groupItems = ICHNO_TYPES.filter(t => t[2] === g);
                  const activeInGroup = groupItems.filter(t => (f.traceIchnos || []).includes(t[0])).length;
                  const isOpen = openIchnoGroups.has(g);
                  return (
                    <div key={g}>
                      <button type="button"
                        onPointerDown={e => { e.preventDefault(); toggleIchnoGroup(g); }}
                        style={{ display: "flex", alignItems: "center", justifyContent: "space-between",
                          width: "100%", padding: "5px 8px", background: T.panelAlt,
                          border: "none", borderBottom: `1px solid ${T.border}`,
                          cursor: "pointer", textAlign: "left", minHeight: 34 }}>
                        <span style={{ fontSize: 11, fontWeight: 700, color: T.indigo,
                          letterSpacing: "0.04em", textTransform: "uppercase" }}>
                          Icnofacies {g}
                        </span>
                        <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
                          {activeInGroup > 0 && (
                            <span style={{ fontSize: 11, fontWeight: 700, color: T.indigo,
                              background: "#DDEAF5", borderRadius: 8, padding: "1px 5px" }}>
                              {activeInGroup}
                            </span>
                          )}
                          <span style={{ fontSize: 12, color: T.text3 }}>{isOpen ? "▲" : "▼"}</span>
                        </span>
                      </button>
                      {isOpen && groupItems.map(t => {
                        const on = (f.traceIchnos || []).includes(t[0]);
                        return (
                          <label key={t[0]} style={{ display: "flex", alignItems: "center",
                            gap: 7, padding: "5px 8px", cursor: "pointer",
                            background: on ? "#DDEAF5" : "transparent",
                            borderBottom: `1px solid ${T.cardEdge}`,
                            minHeight: 34 }}>
                            <input type="checkbox" checked={on}
                              onChange={() => toggleIchno(t[0])}
                              style={{ cursor: "pointer", accentColor: T.indigo, width: 16, height: 16 }} />
                            <IchnoIcon id={t[0]} size={18} />
                            <span style={{ fontSize: 12.5, color: on ? T.indigo : T.text,
                              fontWeight: on ? 600 : 400, flex: 1 }}>{t[1]}</span>
                          </label>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>

            <div style={secStyle}>· Contacto & Ambiente ·</div>

            <label style={lblStyle}>Tipo de contacto basal
              <select value={f.contactBottom} style={inputStyle}
                onChange={e => ff("contactBottom", e.target.value)}>
                {CONTACTS.map(c => <option key={c[0]} value={c[0]}>{c[1]}</option>)}
              </select>
            </label>

            <label style={lblStyle}>Ambiente deposicional
              <select value={f.environment} style={inputStyle}
                onChange={e => ff("environment", e.target.value)}>
                <option value="">— seleccionar —</option>
                {ENV_GROUPS.map(g => (
                  <optgroup key={g.label} label={g.label}>
                    {g.envs.map(e => <option key={e} value={e}>{e}</option>)}
                  </optgroup>
                ))}
              </select>
            </label>

            <label style={lblStyle}>Paleocorriente
              <input type="text" placeholder="NE → SW, 045°"
                value={f.paleocurrent} onChange={e => ff("paleocurrent", e.target.value)}
                style={inputStyle} />
            </label>

            <label style={lblStyle}>Nivel de meteorización
              <select value={f.weathering} style={inputStyle}
                onChange={e => ff("weathering", e.target.value)}>
                {WEATH.map(w => <option key={w} value={w}>{w}</option>)}
              </select>
            </label>

            <label style={lblStyle}>Notas
              <textarea rows={2} placeholder="Observaciones..."
                value={f.notes} onChange={e => ff("notes", e.target.value)}
                style={{ ...inputStyle, resize: "vertical" }} />
            </label>

            <div style={secStyle}>· Fotografía ·</div>

            {f.photo ? (
              <div style={{ position: "relative", border: `2px solid ${T.borderDk}`,
                background: T.hdrBg, padding: 4, borderRadius: 2 }}>
                <img src={f.photo} alt="preview" style={{
                  width: "100%", display: "block", maxHeight: 120,
                  objectFit: "cover", cursor: "pointer" }}
                  onClick={() => setPhotoModal({ photo: f.photo, label: "Vista previa" })}/>
                <div style={{ display: "flex", gap: 5, marginTop: 6, padding: "0 2px" }}>
                  <button onClick={() => photoInputRef.current?.click()}
                    style={{ ...btnBase, flex: 1, fontSize: 12, padding: "4px 8px",
                             background: T.gold, color: T.hdrBg, border: `1px solid ${T.gold}` }}>
                    REEMPLAZAR
                  </button>
                  <button onClick={() => ff("photo", null)}
                    style={{ ...btnBase, fontSize: 12, padding: "4px 8px",
                             background: T.card, color: T.danger, border: `1px solid ${T.danger}` }}>✕</button>
                </div>
              </div>
            ) : (
              <button onClick={() => photoInputRef.current?.click()}
                style={{ ...btnBase, padding: "12px 8px", background: T.card,
                         color: T.text2, borderStyle: "dashed", borderWidth: 1.5 }}>
                📷  Subir foto clave del intervalo
              </button>
            )}

            <label style={{ ...lblStyle, marginTop: 4 }}>Pie de foto
              <input type="text" placeholder="Vista de afloramiento..."
                value={f.photoCaption} onChange={e => ff("photoCaption", e.target.value)}
                style={inputStyle} />
            </label>

            {/* ── Modificadores de zona ── */}
            {(f => {
              const hasMod = f.modTecho?.type || f.modMuro?.type;
              const maxCm = Math.floor((parseFloat(f.thickness) || 0) * 100);
              const modRow = (pos, label) => {
                const key = pos === "techo" ? "modTecho" : "modMuro";
                const val = f[key] || {};
                const setField = (field, v) => ff(key, { ...val, [field]: v });
                const setType  = t => ff(key, t ? { type: t, cm: val.cm || Math.max(1, Math.round(maxCm * 0.15)), notes: val.notes || "" } : null);
                return (
                  <div key={pos} style={{ display: "flex", gap: 5, alignItems: "center", marginBottom: 5, flexWrap: "wrap" }}>
                    <span style={{ fontSize: 12, color: T.text3, minWidth: 36 }}>{label}</span>
                    <select value={val.type || ""} onChange={e => setType(e.target.value || null)}
                      style={{ ...inputStyle, flex: 1, minWidth: 120, padding: "3px 5px" }}>
                      <option value="">— sin modificador —</option>
                      {MOD_TYPES.map(m => <option key={m[0]} value={m[0]}>{m[1]}</option>)}
                    </select>
                    {val.type && <>
                      <input type="number" min="1" max={maxCm || 1} value={val.cm || ""}
                        onChange={e => setField("cm", Math.min(Math.max(1, parseInt(e.target.value) || 1), maxCm || 1))}
                        style={{ ...inputStyle, width: 56 }} placeholder="cm" title={`máx ${maxCm} cm`} />
                      <span style={{ fontSize: 11, color: T.text3 }}>cm</span>
                      <input type="text" value={val.notes || ""} maxLength={120}
                        onChange={e => setField("notes", e.target.value)}
                        style={{ ...inputStyle, flex: 2, minWidth: 80 }} placeholder="notas…" />
                    </>}
                  </div>
                );
              };
              return (
                <div style={{ marginTop: 8, border: `1px solid ${T.border}`, borderRadius: 4 }}>
                  <button type="button" onClick={() => setModOpen(o => !o)} style={{
                    width: "100%", background: T.panel, border: "none", textAlign: "left",
                    padding: "5px 10px", cursor: "pointer", fontSize: 12.5,
                    color: T.text2, fontFamily: SANS, display: "flex", justifyContent: "space-between" }}>
                    <span>⚗ Modificadores de zona{hasMod ? " ●" : ""}</span>
                    <span>{modOpen ? "▲" : "▼"}</span>
                  </button>
                  {modOpen && (
                    <div style={{ padding: "8px 10px" }}>
                      {maxCm < 1 && <div style={{ fontSize: 11.5, color: T.text3, marginBottom: 6 }}>
                        Ingresá el espesor de la unidad primero.</div>}
                      {modRow("techo", "Techo")}
                      {modRow("muro",  "Base")}
                    </div>
                  )}
                </div>
              );
            })(f)}

            <div style={{ display: "flex", gap: 6, marginTop: 14, marginBottom: 4 }}>
              {editId ? (
                <>
                  <button onClick={doSave} style={{ ...btnPrimary, flex: 1 }}>
                    GUARDAR CAMBIOS</button>
                  <button onClick={doCancel} style={btnBase}>✕</button>
                </>
              ) : (
                <button onClick={doAdd} style={{ ...btnPrimary, flex: 1 }}>
                  ✚  AGREGAR UNIDAD {esSondaje ? "↓" : "↑"}</button>
              )}
            </div>
          </div>

          {/* UNIT LIST */}
          {units.length > 0 && (
            <div style={{ borderTop: `1px solid ${T.border}`, background: T.panel }}>
              <div style={{
                padding: "7px 16px", background: T.hdrBg, color: T.hdrFg,
                fontSize: 12.5, fontFamily: MONO, letterSpacing: ".09em",
                fontWeight: 500, display: "flex", justifyContent: "space-between",
                alignItems: "center" }}>
                <span>{units.length} capas · {totalH.toFixed(2)} m</span>
                <button onClick={doClear} style={{
                  ...btnBase, fontSize: 11, padding: "1px 6px",
                  background: "transparent", color: T.gold,
                  border: `1px solid ${T.gold}`, opacity: .85 }}>Vaciar</button>
              </div>
              {(esSondaje ? units.map((u, i) => [u, i]).reverse() : units.map((u, i) => [u, i])).map(([u, i]) => {
                const bot = tramoDe(i)[0].toFixed(1);
                const top = tramoDe(i)[1].toFixed(1);
                const li  = findL(u.lithoId);
                return (
                  <div key={u.id} style={{
                    padding: "7px 14px", borderBottom: `1px solid ${T.border}`,
                    background: editId === u.id ? "#F8EFD0" : "transparent",
                    display: "flex", gap: 8 }}>
                    {u.photo && (
                      <img src={u.photo} alt="" style={{
                        width: 36, height: 28, objectFit: "cover", flexShrink: 0,
                        border: `1px solid ${T.borderDk}`, cursor: "pointer" }}
                        onClick={() => setPhotoModal({ photo: u.photo,
                          label: `${bot}–${top} m · ${li[1]}${u.photoCaption ? " · " + u.photoCaption : ""}` })}/>
                    )}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: "flex", justifyContent: "space-between",
                                    alignItems: "baseline", marginBottom: 3 }}>
                        <span style={{ fontSize: 13, fontWeight: 600, color: T.text,
                                       fontFamily: MONO }}>{bot}–{top} m</span>
                        <span style={{ fontSize: 11.5, color: T.text3, maxWidth: 118,
                                       overflow: "hidden", textOverflow: "ellipsis",
                                       whiteSpace: "nowrap", fontStyle: "italic" }}>
                          {u.lithoId2 && u.lithoId2 !== u.lithoId
                            ? `${li[1]} ⇋ ${findL(u.lithoId2)[1]}`
                            : li[1]}</span>
                      </div>
                      <div style={{ display: "flex", gap: 3, flexWrap: "wrap" }}>
                        <button onClick={() => doEdit(u)} style={btnSmall}>editar</button>
                        <button onClick={() => doDup(u.id)} style={btnSmall}
                          title={esSondaje ? "Duplicar (copia debajo)" : "Duplicar (copia encima)"}>⧉</button>
                        <button onClick={() => doMove(u.id, esSondaje ? +1 : -1)} disabled={i === (esSondaje ? units.length - 1 : 0)}
                          style={btnSmall} title={esSondaje ? "Hacia la boca" : "Hacia la base"}>▲</button>
                        <button onClick={() => doMove(u.id, esSondaje ? -1 : +1)}
                          disabled={i === (esSondaje ? 0 : units.length - 1)}
                          style={btnSmall} title={esSondaje ? "Hacia el fondo" : "Hacia el techo"}>▼</button>
                        <button onClick={() => doDel(u.id)}
                          style={{ ...btnSmall, color: T.danger, borderColor: T.danger }}>✕</button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          </>)}
        </div>

        {/* ═══ COLUMN PANEL ═══ */}
        <div style={{ flex: 1, overflow: "auto",
                      padding: isNarrow ? "12px" : "20px 24px",
                      paddingBottom: isNarrow ? "calc(12px + env(safe-area-inset-bottom))" : undefined,
                      minWidth: 0, minHeight: 0,
                      display: (!isNarrow || mobileView === "column") ? "flex" : "none",
                      flexDirection: "column" }}>
          {units.length === 0 ? (
            <div style={{
              alignSelf: "center", margin: "auto",
              display: "flex", flexDirection: "column", alignItems: "center",
              justifyContent: "center", minHeight: 400, color: T.text3,
              gap: 14, textAlign: "center", background: T.card,
              padding: "40px 60px", border: `1px solid ${T.cardEdge}`,
              borderRadius: 4, boxShadow: "0 4px 16px rgba(58,40,24,.12)",
              maxWidth: 480 }}>
              <div style={{ fontSize: 40, color: T.borderDk }}>⊞</div>
              <div style={{ fontFamily: SERIF, fontStyle: "italic",
                            fontSize: 17, color: T.text }}>Listo para comenzar</div>
              <div style={{ fontSize: 13, lineHeight: 1.7 }}>
                {isNarrow
                  ? <>Ingrese unidades en el panel de la izquierda<br/>de <i>base → techo</i> para construir la columna.</>
                  : <>Ingrese unidades en el panel izquierdo de <i>base → techo</i>,<br/>
                     o cargue un archivo CSV para construir la columna.</>}
              </div>
              {!isNarrow && (
                <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                  <button onClick={downloadTemplate} style={btnBase}>⬇ Descargar plantilla</button>
                  <button onClick={() => csvInputRef.current?.click()} style={btnPrimary}>⬆ Cargar CSV</button>
                </div>
              )}
            </div>
          ) : (
            <>
            <div style={{ display: "flex", alignItems: "center", gap: 8,
              margin: "0 auto 10px", flexWrap: "wrap",
              fontFamily: SANS, fontSize: 13, color: T.text2 }}>
              <span style={{ fontFamily: SERIF, fontStyle: "italic", color: T.text }}>
                Escala vertical:</span>
              <select value={scaleMode} onChange={e => setScaleMode(e.target.value)}
                style={{ fontFamily: SANS, fontSize: 12.5, padding: "4px 8px",
                  border: `1px solid ${T.inputBd}`, background: T.inputBg,
                  color: T.text, borderRadius: 3 }}>
                <option value="auto">Auto · ajustar a 1 página (Carta)</option>
                <option value="80">80 px/m · detalle</option>
                <option value="50">50 px/m</option>
                <option value="25">25 px/m</option>
                <option value="10">10 px/m</option>
                <option value="5">5 px/m · compacto</option>
              </select>
              <span style={{ fontFamily: SANS, fontSize: 12.5, color: T.text3 }}>
                {SPX.toFixed(1)} px/m </span>
              <span style={{ fontFamily: SERIF, fontStyle: "italic", color: T.text,
                marginLeft: 6 }}>Borde:</span>
              <select value={edgeStyle} onChange={e => setEdgeStyle(e.target.value)}
                style={{ fontFamily: SANS, fontSize: 12.5, padding: "4px 8px",
                  border: `1px solid ${T.inputBd}`, background: T.inputBg,
                  color: T.text, borderRadius: 3 }}>
                <option value="straight">Recto</option>
                <option value="freehand">Mano alzada</option>
              </select>
            </div>
            <div id={modo === "panel" ? undefined : "printarea"} style={{
              background: T.card, border: `1px solid ${T.cardEdge}`,
              borderRadius: 4,
              boxShadow: "0 4px 18px rgba(58,40,24,.16), inset 0 1px 0 rgba(255,255,255,.5)",
              padding: "8px 12px 14px", margin: "0 auto" }}>
              <svg id="colsvg" className={scaleMode === "auto" ? "una-pagina" : undefined}
                width={svgW} height={svgH} viewBox={`${P.x0} 0 ${svgW} ${svgH}`} xmlns="http://www.w3.org/2000/svg"
                style={{ display: "block", fontFamily: SANS }}>
                <SvgDefs totalH={totalH} spx={SPX} />
                <defs>
                  {[["ageclip", P.edad, AGW], ["fmclip", P.fm, FMW], ["sampclip", P.muestras, SAW],
                    ["colclip2", P.estr, STW], ["biclip", P.bi, BTW], ["ichnoclip", P.icno, ITW]]
                    .filter(q => q[1] != null).map(([id, x, w]) => (
                      <clipPath key={id} id={id}><rect x={x} y={MT} width={w} height={altoCol} /></clipPath>))}
                </defs>

                <text x={P.x0 + svgW / 2} y={28} textAnchor="middle" style={{
                  fontSize: 20, fontFamily: SERIF, fontStyle: "italic", fill: T.text, fontWeight: 600 }}>
                  {meta.locality || meta.project || "Columna Litoestratigráfica"}</text>
                <text x={P.x0 + svgW / 2} y={47} textAnchor="middle" style={{ fontSize: 11.5, fill: T.text2 }}>
                  {esSondaje ? "Profundidad total" : "Espesor"} {totalH.toFixed(2)} m · {units.length} {units.length === 1 ? "unidad" : "unidades"}{metaUtm ? " · " + metaUtm : ""}</text>

                {/* Escala granulométrica de Wentworth: rótulos verticales, uno por clase */}
                <text x={CX + CW / 2} y={MT - 86} textAnchor="middle" style={cabecera}>Granulometría</text>
                <text x={CX + CW * 0.505} y={MT - 72} textAnchor="middle" style={{ fontSize: 10, fill: T.text2 }}>arena</text>
                <path d={`M${CX + CW * 0.22 + 2},${MT - 63} v-4 H${CX + CW * 0.79 - 2} v4`}
                  fill="none" stroke={T.text3} strokeWidth="0.7" />
                {(() => {
                  let prev = 0;
                  return GRAIN.filter(g => g[0] !== "coherent").map(g => {
                    const xr = CX + g[2] * CW, xm = CX + (prev + g[2]) / 2 * CW;
                    prev = g[2];
                    return (
                      <g key={g[0]}>
                        <line x1={xr} y1={MT - 5} x2={xr} y2={MT} stroke={T.text3} strokeWidth="0.7" />
                        <text transform={`translate(${xm + 3.4},${MT - 5}) rotate(-90)`}
                          style={{ fontSize: 10, fill: T.text2 }}>{GRAIN_EJE[g[0]]}</text>
                      </g>
                    );
                  });
                })()}
                {/* Encabezados: todos en la misma línea y con el mismo estilo */}
                {[[P.edad, AGW, "Edad"], [P.fm, FMW, "Fm."], [P.muestras, SAW, "Muestras"],
                  [P.gran, GRW, "Granulom."], [P.estr, STW, "Estruct."], [P.bi, BTW, "BI"], [P.icno, ITW, "Icnof."]]
                  .filter(q => q[0] != null).map(([x, w, t]) => (
                    <g key={t}>
                      <text x={x + w / 2} y={MT - 8} textAnchor="middle" style={cabecera}>{t}</text>
                      <rect x={x} y={MT} width={w} height={altoCol} fill="#FFFCF2" stroke={T.text3} strokeWidth="0.8" />
                    </g>))}
                <text x={P.eje - 13} y={MT - 8} textAnchor="end" style={cabecera}>{esSondaje ? "" : "m"}</text>

                {/* Bandas de Edad y Formación: el texto se achica solo si no cabe */}
                {[["age", P.edad, AGW, "ageclip"], ["formation", P.fm, FMW, "fmclip"]]
                  .filter(q => q[1] != null).map(([campo, x, w, clip]) => (
                  <g key={campo} clipPath={`url(#${clip})`}>
                    {bandsOf(units, cumH, campo).map((b, i) => {
                      const y1 = yOf(b.top), y2 = yOf(b.bot), xm = x + w / 2, ym = (y1 + y2) / 2;
                      const fs = Math.min(12, (y2 - y1 - 6) / (b.val.length * 0.5));
                      return (
                        <g key={i}>
                          {i > 0 && <line x1={x} y1={y2} x2={x + w} y2={y2} stroke={T.ink} strokeWidth="0.9" />}
                          {b.val && fs >= 7.5 && (
                            <text x={xm} y={ym + fs * 0.33} textAnchor="middle" transform={`rotate(-90,${xm},${ym})`}
                              style={{ fontSize: fs, fontFamily: SERIF, fill: T.text }}>{b.val}</text>
                          )}
                        </g>
                      );
                    })}
                  </g>))}

                {/* Eje de metros */}
                <line x1={P.eje} y1={MT} x2={P.eje} y2={MT + altoCol} stroke={T.ink} strokeWidth="1" />
                {esSondaje && <text x={P.eje} y={MT - 10} textAnchor="end" style={{ fontSize: 10, fill: T.text2 }}>prof. (m)</text>}
                {ticks.map(d => {
                  const y = esSondaje ? MT + d * SPX : yOf(d), isInt = Math.abs(d - Math.round(d)) < 0.001;
                  return (
                    <g key={d}>
                      <line x1={P.eje - (isInt ? 9 : 5)} y1={y} x2={P.eje} y2={y}
                        stroke={T.ink} strokeWidth={isInt ? 1 : 0.6} />
                      {isInt && (
                        <text x={P.eje - 12} y={y + 4} textAnchor="end" style={{
                          fontSize: 11, fill: T.text, fontVariantNumeric: "tabular-nums" }}>{Math.round(d)}</text>
                      )}
                    </g>
                  );
                })}

                {/* Muestras: el punto va a su altura; los códigos se separan si se pisan */}
                {P.muestras != null && (
                  <g clipPath="url(#sampclip)">
                    {(() => {
                      let prev = -Infinity;
                      return samples.map(s => ({ s, h: parseFloat(s.height) }))
                        .filter(q => isFinite(q.h) && q.h >= 0 && q.h <= totalH).sort((a, b) => b.h - a.h)
                        .map(({ s, h }) => {
                          const y = yOf(h), col = findST(s.type)[2], cod = String(s.code || "");
                          const ty = prev = Math.max(y + 3.5, prev + 11, MT + 9);
                          return (
                            <g key={s.id}>
                              <line x1={P.muestras + SAW - 12} y1={ty - 3.5} x2={P.muestras + SAW - 5} y2={y}
                                stroke={col} strokeWidth="0.8" />
                              <circle cx={P.muestras + SAW - 5} cy={y} r="3.4" fill={col} stroke="#FFFCF2" strokeWidth="0.7" />
                              <text x={P.muestras + 3} y={ty} style={{ fill: T.text,
                                fontSize: Math.min(10.5, 40 / Math.max(1, cod.length * 0.56)) }}>{cod}</text>
                            </g>
                          );
                        });
                    })()}
                  </g>)}

                <ColumnaLitologica units={units} spx={SPX} edgeStyle={esSondaje ? "straight" : edgeStyle} />   {/* también en sondaje el ancho sigue el grano */}

                {/* Símbolos de estructuras. Gradación = triángulo de la altura del estrato;
                    si hay otros símbolos en la misma unidad, se reparten el ancho para no taparse. */}
                {P.estr != null && (
                  <g clipPath="url(#colclip2)">
                    {units.map((u, i) => {
                      const syms = (u.structSymbols || []).filter(findS);
                      if (!syms.length) return null;
                      const topY = yOf(cumH[i] + u.thickness), hpx = u.thickness * SPX, gs = 22;
                      const grad = ["graded_normal", "graded_reverse"].filter(g => syms.includes(g));
                      const others = syms.filter(s => !grad.includes(s));
                      const shown = others.slice(0, Math.max(1, Math.floor(hpx / gs)));
                      const y0 = topY + hpx / 2 - (shown.length - 1) * gs / 2;
                      const x1 = P.estr + 3, x2 = P.estr + (shown.length ? 19 : STW - 3), xm = (x1 + x2) / 2;
                      const cx = shown.length && grad.length ? P.estr + STW - 13 : P.estr + STW / 2;
                      const yt = topY + 1.5, yb = topY + hpx - 1.5;
                      return (
                        <g key={`${u.id}str`}>
                          {grad.map(g => (
                            <path key={g} fill="rgba(110,70,20,0.26)" stroke={T.ink} strokeWidth="0.8" strokeLinejoin="round"
                              d={g === "graded_normal" ? `M${x1},${yb} L${x2},${yb} L${xm},${yt} Z`
                                : `M${xm},${yb} L${x1},${yt} L${x2},${yt} Z`} />))}
                          {shown.map((sid, j) => (
                            <g key={j} transform={`translate(${cx},${y0 + j * gs}) scale(${grad.length ? 0.85 : 1})`}>
                              {glyphEls(sid, `${u.id}_${j}`)}
                            </g>
                          ))}
                        </g>
                      );
                    })}
                  </g>)}

                {/* Granulometría: grava, arena y finos. Si suman menos de 100 queda el hueco; si suman más, se ajusta al ancho */}
                {P.gran != null && units.map((u, i) => {
                  if (!conBarra(u)) return null;
                  const g = u.granulo, topY = yOf(cumH[i] + u.thickness), hpx = u.thickness * SPX;
                  const k = GRW / Math.max(100, sumaGran(g));
                  let x = P.gran;
                  return (
                    <g key={`${u.id}gr`}>
                      <title>{textoGranulo(g)}</title>
                      {GRANULO.map(([c, , col]) => {
                        const w = (numPct(g[c]) || 0) * k, x0 = x;
                        x += w;
                        return w > 0 && <rect key={c} x={x0} y={topY} width={w} height={Math.max(1, hpx)}
                          fill={col} fillOpacity={granTenue(g) ? 0.45 : 1} />;
                      })}
                      <path d={`M${P.gran},${topY} h${GRW} M${P.gran},${topY + hpx} h${GRW}`} stroke={T.text3} strokeWidth=".6" />
                    </g>
                  );
                })}

                {/* Índice de bioturbación */}
                {P.bi != null && (
                  <g clipPath="url(#biclip)">
                    {units.map((u, i) => {
                      if (u.bioturbIndex == null) return null;
                      const topY = yOf(cumH[i] + u.thickness), hpx = u.thickness * SPX;
                      return (
                        <g key={`${u.id}bi`}>
                          <rect x={P.bi} y={topY} width={(u.bioturbIndex / 6) * BTW} height={Math.max(1, hpx)}
                            fill={biColor(u.bioturbIndex)} />
                          {hpx > 12 && (
                            <text x={P.bi + BTW / 2} y={topY + hpx / 2 + 4} textAnchor="middle" style={{ fontSize: 11,
                              fontWeight: 700, fill: T.ink, stroke: "#FFFCF2", strokeWidth: 3, paintOrder: "stroke" }}>
                              {u.bioturbIndex}</text>
                          )}
                        </g>
                      );
                    })}
                  </g>)}

                {/* Icnofósiles */}
                {P.icno != null && (
                  <g clipPath="url(#ichnoclip)">
                    {units.map((u, i) => {
                      const ichnos = (u.traceIchnos || []).filter(findI);
                      if (!ichnos.length) return null;
                      const hpx = u.thickness * SPX, midY = yOf(cumH[i] + u.thickness) + hpx / 2, gs = 24;
                      const shown = ichnos.slice(0, Math.max(1, Math.floor(hpx / gs)));
                      const y0 = midY - (shown.length - 1) * gs / 2;
                      return shown.map((iid, j) => (
                        <g key={`${u.id}icn${j}`} transform={`translate(${P.icno + ITW / 2},${y0 + j * gs})`}>
                          {ichnoGlyphEls(iid, `${u.id}_i${j}`)}
                        </g>
                      ));
                    })}
                  </g>)}

                {/* Nivel de agua medido en el sondaje */}
                {isFinite(napa) && napa >= 0 && napa <= totalH && (
                  <g style={{ fill: "#0D47A1" }}>
                    <line x1={CX - 3} y1={MT + napa * SPX} x2={CX + CW + 8} y2={MT + napa * SPX} stroke="#1565C0" strokeWidth="1.8" strokeDasharray="7 3" />
                    <path d={`M${CX + CW + 8},${MT + napa * SPX - 9} h11 l-5.5,8 z`} fill="#1565C0" />
                    <text x={CX + CW + 22} y={MT + napa * SPX - 1} style={{ fontSize: 10.5, fontWeight: 700 }}>{napa.toFixed(2)} m</text>
                    {meta.napaFecha && <text x={CX + CW + 8} y={MT + napa * SPX + 12} style={{ fontSize: 9.5 }}>{meta.napaFecha.split("-").reverse().join("-")}</text>}
                  </g>)}

                {/* Descripciones */}
                {etiquetas(units, cumH, SPX, P).map(({ u, i, midY, y, lineas }) => {
                  const li = findL(u.lithoId), xl = P.texto - 4;
                  const tramo = `${tramoDe(i)[0].toFixed(2)}–${tramoDe(i)[1].toFixed(2)} m`;
                  const photoY = Math.max(MT, midY - PHH / 2);
                  return (
                    <g key={`lbl${u.id}`}>
                      {lineas.length > 0 && (
                        <path d={`M${P.der + 1},${midY} L${P.der + 5},${midY} L${xl - 3},${y + 8} H${xl}`}
                          fill="none" stroke={T.text3} strokeWidth="0.7" />)}
                      {lineas.map((ln, j) => (
                        <text key={j} x={P.texto} y={y + 12 + j * ALTO_LINEA} style={{
                          fontSize: 11, fontStyle: ln.it ? "italic" : "normal", fill: ln.c ?? T.text2 }}>
                          {ln.lito ? (<>
                            <tspan style={{ fontSize: 13, fontFamily: SERIF, fontWeight: 700, fill: T.text }}>{ln.lito}</tspan>
                            <tspan dx="7" style={{ fontVariantNumeric: "tabular-nums" }}>{tramo} · {u.thickness.toFixed(2)} m</tspan>
                          </>) : ln.t}</text>
                      ))}
                      {u.photo && (
                        <g style={{ cursor: "pointer" }}
                          onClick={() => setPhotoModal({ photo: u.photo,
                            label: `${tramo} · ${li[1]}${u.photoCaption ? " · " + u.photoCaption : ""}` })}>
                          <title>Ampliar la foto</title>
                          <rect x={P.foto - 2} y={photoY - 2} width={PHW + 4} height={PHH + 4} fill="#fff" stroke={T.text3} strokeWidth="0.8" />
                          <image href={u.photo} x={P.foto} y={photoY}
                            width={PHW} height={PHH} preserveAspectRatio="xMidYMid slice" />
                        </g>
                      )}
                    </g>
                  );
                })}

                {/* LEYENDA: ancho completo, hasta tres columnas según el nombre más largo */}
                <g transform={`translate(${P.x0 + 10},${MT + altoCol + 30})`}>
                  {leyenda.map(b => (
                    <g key={b.titulo} transform={`translate(0,${b.y})`}>
                      <text style={{ fontSize: 13, fontFamily: SERIF, fontWeight: 700, fill: T.text }}>{b.titulo}</text>
                      <line x1={0} y1={5} x2={svgW - 20} y2={5} stroke={T.border} strokeWidth="0.8" />
                      {b.items.map(([k, icono, texto], i) => (
                        <g key={k} transform={`translate(${(i % b.cols) * (svgW - 20) / b.cols},${12 + Math.floor(i / b.cols) * LEY_FILA})`}>
                          {icono}
                          <text x={38} y={12} style={{ fontSize: 11, fill: T.text2 }}>{texto}</text>
                        </g>))}
                    </g>))}
                </g>
              </svg>
            </div>
            </>
          )}
        </div>
      </div>

      {/* ═══ PHOTO MODAL ═══ */}
      {photoModal && (
        <div onClick={() => setPhotoModal(null)} style={{
          position: "fixed", inset: 0, background: "rgba(20,14,6,0.88)",
          display: "flex", alignItems: "center", justifyContent: "center",
          zIndex: 100, padding: 40, cursor: "zoom-out" }}>
          <div onClick={e => e.stopPropagation()} style={{
            background: T.card, border: `10px solid ${T.hdrBg}`,
            boxShadow: "0 16px 48px rgba(0,0,0,0.6)",
            maxWidth: "92vw", maxHeight: "92vh", cursor: "default",
            display: "flex", flexDirection: "column" }}>
            <img src={photoModal.photo} alt="" style={{
              maxWidth: "85vw", maxHeight: "75vh", display: "block",
              borderBottom: `2px solid ${T.gold}` }} />
            <div style={{
              padding: "12px 18px", fontFamily: SERIF, fontStyle: "italic",
              fontSize: 14, color: T.text, background: T.panel,
              display: "flex", justifyContent: "space-between",
              alignItems: "center", gap: 16 }}>
              <span>{photoModal.label}</span>
              <button onClick={() => setPhotoModal(null)} style={btnBase}>Cerrar ✕</button>
            </div>
          </div>
        </div>
      )}

      {/* ═══ HELP MODAL ═══ */}
      {showHelp && (
        <div onClick={() => setShowHelp(false)} style={{
          position: "fixed", inset: 0, background: "rgba(20,14,6,0.82)",
          display: "flex", alignItems: "center", justifyContent: "center",
          zIndex: 100, padding: 40 }}>
          <div onClick={e => e.stopPropagation()} style={{
            background: T.card, border: `8px solid ${T.hdrBg}`,
            boxShadow: "0 16px 48px rgba(0,0,0,0.5)",
            maxWidth: 740, maxHeight: "88vh", overflowY: "auto",
            padding: "20px 28px", fontFamily: SANS, color: T.text }}>
            <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 20,
              marginBottom: 6, color: T.text }}>Guía de valores para el CSV</div>
            <div style={{ borderBottom: `1px solid ${T.gold}`, marginBottom: 14,
              paddingBottom: 8, fontSize: 13, color: T.text2 }}>
              Use la plantilla como punto de partida. En negrita el identificador aceptado;
              en cursiva el nombre descriptivo.
            </div>

            <div style={{ fontFamily: MONO, fontSize: 13, fontWeight: 600,
              color: T.borderDk, letterSpacing: ".05em", marginBottom: 8,
              textTransform: "uppercase" }}>lithology (litología)</div>
            {LITH_GROUPS.map(grp => (
              <div key={grp} style={{ marginBottom: 9 }}>
                <div style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 13,
                  color: T.green, marginBottom: 3 }}>{grp}</div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr",
                  gap: "3px 14px", fontSize: 12.5, fontFamily: MONO }}>
                  {LITH.filter(l => l[4] === grp).map(l => (
                    <div key={l[0]} style={{ color: T.text2 }}>
                      <span style={{ color: T.text, fontWeight: 600 }}>{l[0]}</span>
                      <span style={{ color: T.text3, fontStyle: "italic", fontFamily: SANS }}>
                        {" "}— {l[1]}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}

            <Section title="grainSize (granulometría)" items={GRAIN.map(g => [g[0], g[1]])} />
            <Section title="structSymbols (símbolos de estructuras · separar con ;)" items={STRUCTS.map(s => [s[0], s[1]])} />
            <Section title="contactBottom (contacto basal)" items={CONTACTS.map(c => [c[0], c[1]])} />
            <Section title="weathering (meteorización)" items={WEATH.map(w => [w, w])} simple />
            <Section title="environment (ambiente, valor libre)" items={ENVS.map(e => [e, ""])} simple />

            <div style={{ marginTop: 16, padding: "12px 14px", background: T.panelAlt,
              border: `1px solid ${T.border}`, fontSize: 13, lineHeight: 1.7 }}>
              <b style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 14 }}>Notas:</b><br/>
              · <b>thickness</b> es obligatorio, numérico positivo (e.g. <code>2.50</code>).<br/>
              · Para lavas e intrusivos use <code>coherent</code> en grainSize (columna ancha, no clástica).<br/>
              · Lapilli = <code>granule</code> (2–64 mm); bloques/bombas = <code>cobble</code> (&gt;64 mm); ceniza = <code>silt</code>/<code>clay</code>.<br/>
              · <b>Intercalaciones:</b> rellene <code>lithology2</code> con la litología secundaria y <code>lithoRatio</code> entre 0.1–0.9 (proporción de la primaria). Se renderizan como bandas alternadas en la columna.<br/>
              · Distinguir <code>toba_lapilli</code> (piroclástica, fragmentos angulosos en matriz cinerítica) de <code>lapillite</code> (tufita, clastos redondeados retrabajados).<br/>
              · Campos con comas o saltos de línea van entre <code>"comillas"</code>.<br/>
              · El orden del CSV define base → techo (primera fila = base).<br/>
              · Cargar CSV reemplaza la columna actual. Valores no reconocidos usan defaults.<br/>
              · Aliases aceptados (CSV y .col.json viejos): <code>tuff</code>/<code>ash_tuff</code>→toba_ceniza, <code>lapilli_tuff</code>→toba_lapilli, <code>ignimbrite</code>→toba_ceniza, <code>volcanic_breccia</code>→brecha_pirocl.
            </div>

            <div style={{ textAlign: "right", marginTop: 18 }}>
              <button onClick={() => setShowHelp(false)} style={btnPrimary}>Entendido</button>
            </div>
          </div>
        </div>
      )}

      {/* ═══ TOAST ═══ */}
      {toast && (
        <div style={{
          position: "fixed", bottom: "calc(24px + env(safe-area-inset-bottom))",
          left: "50%", transform: "translateX(-50%)", zIndex: 200,
          maxWidth: "calc(100vw - 24px)", textAlign: "center",
          background: T.hdrBg, color: T.hdrFg, padding: "10px 22px",
          borderRadius: 3, fontFamily: MONO, fontSize: 13, letterSpacing: ".04em",
          border: `1px solid ${T.gold}`, boxShadow: "0 6px 24px rgba(0,0,0,.3)" }}>
          {toast}</div>
      )}
    </div>
  );
}

function Section({ title, items, simple }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ fontFamily: MONO, fontSize: 13, fontWeight: 600,
        color: T.borderDk, letterSpacing: ".05em", marginBottom: 6,
        textTransform: "uppercase" }}>{title}</div>
      <div style={{ display: "grid",
        gridTemplateColumns: simple ? "1fr 1fr" : "1fr 1fr 1fr",
        gap: "4px 14px", fontSize: 12.5, fontFamily: MONO }}>
        {items.map(([k, v], i) => (
          <div key={i} style={{ color: T.text2 }}>
            <span style={{ color: T.text, fontWeight: 600 }}>{k}</span>
            {v && v !== k && (
              <span style={{ color: T.text3, fontStyle: "italic", fontFamily: SANS }}>
                {" "}— {v}</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// META FORM — Ubicación y metadatos del afloramiento / sección
// ═══════════════════════════════════════════════════════════════
function MetaForm({ meta, setMeta, inputStyle, lblStyle, secStyle, btnBase, captureGps }) {
  const sondaje = meta.modo === "sondaje";
  const m = (k, v) => setMeta(p => ({ ...p, [k]: v }));
  const hint = { fontSize: 11.5, color: T.text3, fontStyle: "italic", fontFamily: SERIF };
  const E1 = parseFloat(meta.utmE), N1 = parseFloat(meta.utmN);
  const E2 = parseFloat(meta.utmE2), N2 = parseFloat(meta.utmN2);
  const secAz = [E1, N1, E2, N2].every(Number.isFinite) ? utmBearing(E1, N1, E2, N2) : null;
  return (
    <div style={{ padding: "12px 16px", display: "flex",
                  flexDirection: "column", gap: 9, flex: 1 }}>
      <label style={lblStyle}>Tipo de columna
        <select value={meta.modo === "sondaje" ? "sondaje" : ""} onChange={e => m("modo", e.target.value)} style={inputStyle}>
          <option value="">Afloramiento / sección (se mide desde la base)</option>
          <option value="sondaje">Sondaje o calicata (se mide en profundidad)</option>
        </select>
      </label>

      <div style={secStyle}>· Identificación ·</div>

      <label style={lblStyle}>Proyecto / Estudio
        <input type="text" placeholder="Hoja geológica, tesis, faena..."
          value={meta.project} onChange={e => m("project", e.target.value)}
          style={inputStyle} />
      </label>
      <label style={lblStyle}>Localidad / Sección / Afloramiento
        <input type="text" placeholder="Quebrada del Carrizo, perfil 1"
          value={meta.locality} onChange={e => m("locality", e.target.value)}
          style={inputStyle} />
      </label>
      <label style={lblStyle}>Autor(es)
        <input type="text" placeholder="Nombre del autor"
          value={meta.author} onChange={e => m("author", e.target.value)}
          style={inputStyle} />
      </label>
      <label style={lblStyle}>Fecha
        <input type="date" value={meta.date}
          onChange={e => m("date", e.target.value)} style={inputStyle} />
      </label>

      <div style={secStyle}>· Coordenadas UTM ·</div>

      <div style={{ display: "flex", gap: 8 }}>
        <label style={{ ...lblStyle, flex: 1 }}>Datum
          <select value={meta.datum} onChange={e => m("datum", e.target.value)}
            style={inputStyle}>
            <option>WGS84</option>
            <option>PSAD56</option>
            <option>SIRGAS-Chile</option>
            <option>SAD69</option>
          </select>
        </label>
        <label style={{ ...lblStyle, width: 70 }}>Huso
          <input type="text" placeholder="19" value={meta.utmZone}
            onChange={e => m("utmZone", e.target.value)} style={inputStyle} />
        </label>
        <label style={{ ...lblStyle, width: 64 }}>Hemisf.
          <select value={meta.utmHemi} onChange={e => m("utmHemi", e.target.value)}
            style={inputStyle}>
            <option value="S">S</option>
            <option value="N">N</option>
          </select>
        </label>
      </div>

      <div style={{ ...secStyle, color: T.green }}>{sondaje ? "Boca del sondaje" : "Base / inicio (pie de la columna)"}</div>
      <div style={{ display: "flex", gap: 8 }}>
        <label style={{ ...lblStyle, flex: 1 }}>Este (m E)
          <input type="number" step="any" placeholder="345678"
            value={meta.utmE} onChange={e => m("utmE", e.target.value)} style={inputStyle} />
        </label>
        <label style={{ ...lblStyle, flex: 1 }}>Norte (m N)
          <input type="number" step="any" placeholder="6123456"
            value={meta.utmN} onChange={e => m("utmN", e.target.value)} style={inputStyle} />
        </label>
      </div>
      {captureGps && (
        <button onClick={() => captureGps("base")} style={{
          ...btnBase, background: T.green, color: T.hdrFg,
          border: `1px solid ${T.green}`, fontWeight: 600,
          marginTop: 2 }}>📍  Marcar GPS aquí ({sondaje ? "BOCA" : "BASE"})</button>
      )}

      {!sondaje && (<>
      <div style={{ ...secStyle, color: T.rust }}>Techo / fin (cima de la columna)</div>
      <div style={{ display: "flex", gap: 8 }}>
        <label style={{ ...lblStyle, flex: 1 }}>Este (m E)
          <input type="number" step="any" placeholder="345820"
            value={meta.utmE2} onChange={e => m("utmE2", e.target.value)} style={inputStyle} />
        </label>
        <label style={{ ...lblStyle, flex: 1 }}>Norte (m N)
          <input type="number" step="any" placeholder="6123610"
            value={meta.utmN2} onChange={e => m("utmN2", e.target.value)} style={inputStyle} />
        </label>
      </div>
      {captureGps && (
        <button onClick={() => captureGps("techo")} style={{
          ...btnBase, background: T.rust, color: T.hdrFg,
          border: `1px solid ${T.rust}`, fontWeight: 600,
          marginTop: 2 }}>📍  Marcar GPS aquí (TECHO)</button>
      )}

      <label style={lblStyle}>Cota / Elevación de la base (m s.n.m.)
        <input type="number" step="any" placeholder="1240"
          value={meta.elevation} onChange={e => m("elevation", e.target.value)}
          style={inputStyle} />
      </label>
      </>)}
      {sondaje && (<>
        <label style={lblStyle}>Cota de boca (m s.n.m.)
          <input type="number" step="any" placeholder="620" value={meta.cotaBoca || ""}
            onChange={e => m("cotaBoca", e.target.value)} style={inputStyle} />
        </label>
        <div style={{ display: "flex", gap: 8 }}>
          <label style={{ ...lblStyle, flex: 1 }}>Nivel de agua (m de prof.)
            <input type="number" step="any" min="0" placeholder="sin dato" value={meta.napa || ""}
              onChange={e => m("napa", e.target.value)} style={inputStyle} />
          </label>
          <label style={{ ...lblStyle, flex: 1 }}>Fecha de la medición
            <input type="date" value={meta.napaFecha || ""} onChange={e => m("napaFecha", e.target.value)} style={inputStyle} />
          </label>
        </div>
      </>)}

      {secAz != null && (
        <div style={{ padding: "8px 10px", background: "#E3EEDD",
          border: `1px solid ${T.green}`, borderRadius: 3, fontSize: 12.5,
          color: T.text, fontFamily: MONO }}>
          ↳ Azimut de sección (base→techo): <b>{Math.round(secAz)}°</b>
          <div style={{ ...hint, marginTop: 2 }}>
            Dirección del recorrido (no el rumbo de los estratos). Orienta la
            vista al exportar a Google Earth.
          </div>
        </div>
      )}
      <div style={hint}>
        Chile continental: huso 18 o 19, hemisferio S, datum WGS84. Carga la
        <b> base</b> para ubicar la columna; agregá el <b>techo</b> para calcular
        el azimut y dibujar la traza en <b>Google Earth (KMZ)</b>.
      </div>

      <div style={secStyle}>· Sección ·</div>
      <label style={lblStyle}>Azimut manual (grados; usado solo si no cargas el techo)
        <input type="text" placeholder="30"
          value={meta.azimuth} onChange={e => m("azimuth", e.target.value)}
          style={inputStyle} />
      </label>
      <label style={lblStyle}>Observaciones generales
        <textarea rows={4} placeholder="Acceso, contexto regional, unidad formacional..."
          value={meta.description} onChange={e => m("description", e.target.value)}
          style={{ ...inputStyle, resize: "vertical" }} />
      </label>

      <div style={{ marginTop: 6, padding: "9px 11px", background: T.panelAlt,
        border: `1px solid ${T.border}`, borderRadius: 3, ...hint, lineHeight: 1.6 }}>
        Estos datos viajan en el título de la columna, en el CSV (líneas
        <code> #clave=valor</code>) y en el archivo <b>.kmz</b> para Google Earth.
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// SAMPLES FORM — gestión de muestras (altura, código, tipo)
// ═══════════════════════════════════════════════════════════════
function SamplesForm({ samples, addSample, delSample, totalH, inputStyle, lblStyle, secStyle, btnPrimary, btnSmall, btnBase, requestGpsUtm, meta, esSondaje }) {
  const [h, setH] = useState("");
  const [code, setCode] = useState("");
  const [type, setType] = useState("geoquimica");
  const [utmE, setUtmE] = useState("");
  const [utmN, setUtmN] = useState("");
  const grabGps = () => requestGpsUtm && requestGpsUtm((u, coords) => {
    setUtmE(u.E.toFixed(1)); setUtmN(u.N.toFixed(1));
  });
  const submit = () => {
    const hv = parseFloat(h);
    if (!isFinite(hv) || !code.trim()) return;
    const s = esSondaje ? { height: totalH - hv, prof: hv, code: code.trim(), type } : { height: hv, code: code.trim(), type };
    if (utmE.trim() && utmN.trim()) { s.utmE = utmE.trim(); s.utmN = utmN.trim(); }
    addSample(s);
    setH(""); setCode(""); setUtmE(""); setUtmN("");
  };
  const sorted = [...samples].sort((a, b) => b.height - a.height);
  const hint = { fontSize: 11.5, color: T.text3, fontStyle: "italic", fontFamily: SERIF };
  return (
    <div style={{ padding: "12px 16px", display: "flex", flexDirection: "column", gap: 9, flex: 1 }}>
      <div style={{ ...secStyle, marginTop: 0, paddingTop: 0, borderTop: "none" }}>· Nueva muestra ·</div>
      <label style={lblStyle}>{esSondaje ? "Profundidad desde la boca (m)" : "Altura desde la base (m)"}
        <input type="number" step="any" placeholder="0.0" value={h}
          onChange={e => setH(e.target.value)} style={inputStyle} />
      </label>
      <label style={lblStyle}>Código
        <input type="text" placeholder="M-12, U-Pb-3, PM-07..." value={code}
          onChange={e => setCode(e.target.value)}
          onKeyDown={e => { if (e.key === "Enter") submit(); }} style={inputStyle} />
      </label>
      <label style={lblStyle}>Tipo
        <select value={type} onChange={e => setType(e.target.value)} style={inputStyle}>
          {SAMPLE_TYPES.map(t => <option key={t[0]} value={t[0]}>{t[1]}</option>)}
        </select>
      </label>

      <div style={{ ...secStyle }}>· Coordenadas (opcional) ·</div>
      <div style={{ display: "flex", gap: 8 }}>
        <label style={{ ...lblStyle, flex: 1 }}>UTM Este
          <input type="number" step="any" placeholder="E" value={utmE}
            onChange={e => setUtmE(e.target.value)} style={inputStyle} />
        </label>
        <label style={{ ...lblStyle, flex: 1 }}>UTM Norte
          <input type="number" step="any" placeholder="N" value={utmN}
            onChange={e => setUtmN(e.target.value)} style={inputStyle} />
        </label>
      </div>
      <button onClick={grabGps} style={{ ...btnBase, fontSize: 12.5 }}>
        📍  Capturar GPS aquí</button>
      <div style={hint}>
        Toma la posición del punto de muestreo. Zona {meta?.utmZone || "—"}{meta?.utmHemi || "S"} ·
        solo en https/PWA. Dejá en blanco si no aplica.
      </div>

      <button onClick={submit} style={{ ...btnPrimary }}>＋  Agregar muestra</button>
      <div style={hint}>
        {esSondaje ? `Se ubica a esa profundidad en la pista de muestras. Boca = 0 m; fondo = ${totalH.toFixed(2)} m.` : `Se ubica a esa altura en la pista de muestras. Base = 0 m; techo = ${totalH.toFixed(2)} m.`}
      </div>

      {sorted.length > 0 && (
        <>
          <div style={secStyle}>· {samples.length} muestra{samples.length !== 1 ? "s" : ""} ·</div>
          {sorted.map(s => {
            const t = findST(s.type);
            const out = s.height > totalH || s.height < 0;
            return (
              <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 8,
                padding: "5px 4px", borderBottom: `1px solid ${T.border}` }}>
                <span style={{ width: 11, height: 11, borderRadius: "50%", flexShrink: 0,
                  background: t[2], border: `1px solid ${T.borderDk}` }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 600, fontFamily: MONO, color: T.text }}>
                    {s.code} <span style={{ color: T.text3, fontWeight: 400 }}>· {esSondaje ? s.prof : s.height} m{out ? " ⚠" : ""}</span>
                  </div>
                  <div style={{ fontSize: 11.5, color: T.text3, fontStyle: "italic" }}>
                    {t[1]}{s.utmE && s.utmN ? ` · 📍 ${Math.round(s.utmE)}E / ${Math.round(s.utmN)}N` : ""}
                  </div>
                </div>
                <button onClick={() => delSample(s.id)}
                  style={{ ...btnSmall, color: T.danger, borderColor: T.danger }}>✕</button>
              </div>
            );
          })}
        </>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════
// PANEL DE CORRELACIÓN 2D — columnas lado a lado
// ═══════════════════════════════════════════════════════════════
const PASO_COL = 280;   // separación mínima entre columnas (px)
function PanelCorrelacion({ cols, ext, setExt, corrSel, setCorrSel, tocar, edgeStyle, isNarrow,
                            showToast, inputStyle, btnBase, btnSmall, cerrar, ver3d }) {
  const v = { nivel: "cota", espacio: "pareja", zoom: 1, relleno: true, ...ext.vista };
  const setV = p => setExt(e => ({ vista: { ...e.vista, ...p } }));
  const corrs = ext.correlaciones, sel = corrs.find(k => k.id === corrSel);
  const con = cols.map((c, i) => ({ ...c, nombre: nombreCol(c, i), H: Geo3D.espesorTotal(c.units), w: puntoWgs(c.meta, "base") }))
    .filter(c => c.H > 0);

  // Orden y distancias: a lo largo del eje principal de las bases (si todas tienen coordenadas)
  const ubicadas = con.length > 0 && con.every(c => c.w);
  let orden = con.map((c, i) => ({ c, s: i }));
  if (ubicadas) {
    const m = Geo3D.marco(con[0].w.lat, con[0].w.lon);
    orden = Geo3D.ordenar(con.map(c => { const [x, y] = Geo3D.aXY(m, c.w.lat, c.w.lon); return { id: c.id, x, y }; }))
      .map(q => ({ c: con.find(c => c.id === q.id), s: q.s }));
  }
  const saltos = orden.slice(1).map((q, i) => q.s - orden[i].s);
  const kx = PASO_COL / Math.min(...saltos), realOk = ubicadas && saltos.length > 0 && isFinite(kx)
    && kx * orden[orden.length - 1].s <= 6000;
  const real = v.espacio === "real" && realOk;

  // Fallas del 3D que separan columnas vecinas: t = posición (0–1) entre las dos bases
  const cortes = orden.slice(1).map((q, i) => {
    if (!ubicadas) return [];
    const m = Geo3D.marco(con[0].w.lat, con[0].w.lon);
    return ext.fallas.filter(f => f.visible !== false).flatMap(f => {
      const S = Geo3D.superficie(f, m); if (!S) return [];
      const zf = S.plano ? S.p[2] : S.pts.reduce((s, p) => s + p[2], 0) / S.pts.length;
      const P = c => { const z = parseFloat(c.meta.elevation); return [...Geo3D.aXY(m, c.w.lat, c.w.lon), isFinite(z) ? z : zf]; };
      const t = Geo3D.cortesFalla(S, P(orden[i].c), P(q.c));
      return t.length % 2 ? [{ f, t: t[0] }] : [];
    });
  });

  // Nivelación: por cota o colgando las columnas de una correlación de referencia
  const datum = corrs.find(k => k.id === v.nivel);
  const cotas = orden.map(({ c }) => parseFloat(c.meta.elevation));
  const hDatum = orden.map(({ c }) => datum && datum.refs[c.id] ? Geo3D.altura(c.units, datum.refs[c.id]) : null);
  const bases = orden.map((_, i) => datum ? (hDatum[i] == null ? null : -hDatum[i]) : (isFinite(cotas[i]) ? cotas[i] : null));
  const piso = Math.min(...bases.filter(b => b != null), Infinity);
  const sinNivel = orden.filter((_, i) => bases[i] == null).map(q => q.c.nombre);
  const z0 = bases.map(b => b == null ? (isFinite(piso) ? piso : 0) : b);
  const zMin = Math.min(...z0), zMax = Math.max(...z0.map((z, i) => z + orden[i].c.H));
  const spx = Math.min(60, 560 / Math.max(1, zMax - zMin)) * v.zoom;

  const ARR = 62, IZQ = 74;
  const todoSondaje = orden.length > 0 && orden.every(q => q.c.meta.modo === "sondaje"), AC = todoSondaje ? CWS : CW;
  const W = Math.max(420, IZQ + (real ? kx * orden[orden.length - 1].s : PASO_COL * (orden.length - 1)) + AC + 90);
  const altoDib = (zMax - zMin) * spx, altoLey = 40 + corrs.length * 17, H = ARR + altoDib + 44 + altoLey;
  const X = i => IZQ + (real ? kx * orden[i].s : PASO_COL * i);
  const Y = z => ARR + (zMax - z) * spx;
  const pts = corrs.map(k => orden.map(({ c }, i) => {
    const h = k.refs[c.id] ? Geo3D.altura(c.units, k.refs[c.id]) : null;
    return h == null ? null : { i, h, y: Y(z0[i] + h) };
  }));
  const huerfanas = corrs.map(k => orden.filter(({ c }) => k.refs[c.id] && Geo3D.altura(c.units, k.refs[c.id]) == null).map(q => q.c.nombre));
  const cruces = Geo3D.cruces(corrs, con);
  const paso = (() => { const q = (zMax - zMin) / 6 || 1, e = 10 ** Math.floor(Math.log10(q)), f = q / e;
    return (f < 1.5 ? 1 : f < 3.5 ? 2 : f < 7.5 ? 5 : 10) * e; })();
  const marcas = []; for (let z = Math.ceil(zMin / paso) * paso; z <= zMax + 1e-9; z += paso) marcas.push(+z.toFixed(6));
  const editar = p => setExt(e => ({ correlaciones: e.correlaciones.map(k => k.id === corrSel ? { ...k, ...p } : k) }));

  // Copia limpia (sin los puntos para tocar) para exportar
  const copia = () => {
    const n = document.getElementById("corrsvg").cloneNode(true);
    n.querySelectorAll("[data-ui]").forEach(q => q.remove());
    n.removeAttribute("style");
    return n;
  };
  const expSvg = () => { downloadFile("correlacion.svg", '<?xml version="1.0" encoding="UTF-8"?>\n'
    + new XMLSerializer().serializeToString(copia()), "image/svg+xml"); showToast("✓ SVG exportado"); };
  const expPng = async () => {
    try {
      const k = Math.min(3, Math.sqrt(16e6 / (W * H)));      // tope de canvas en iOS
      downloadBlob("correlacion.png", new Blob([dataUrlToBytes(await svgToPngDataUrl(copia(), k))], { type: "image/png" }));
      showToast("✓ PNG exportado");
    } catch { showToast("⚠ No se pudo generar el PNG"); }
  };
  const aviso = { fontSize: 12.5, color: T.danger, lineHeight: 1.4 };
  const lbl = { fontSize: 12.5, color: T.text2, display: "flex", flexDirection: "column", gap: 3 };

  return (
    <div role="dialog" aria-label="Panel de correlación" style={{ position: "fixed", inset: 0, zIndex: 60,
      background: T.pageBg, display: "flex", flexDirection: "column" }}>
      <div style={{ background: T.hdrBg, color: T.hdrFg, display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap",
        padding: "10px 16px", paddingTop: "calc(10px + env(safe-area-inset-top))", borderBottom: `3px double ${T.gold}` }}>
        <span style={{ fontFamily: SERIF, fontStyle: "italic", fontSize: 18, flex: "1 1 160px" }}>Correlación</span>
        {[["SVG", expSvg], ["PNG", expPng], ["🖨 PDF", () => window.print()], ["⬢ 3D", ver3d], ["✕ Cerrar", cerrar]].map(([t, fn]) => (
          <button key={t} onClick={fn} style={{ ...btnBase, background: "transparent", color: T.hdrFg, border: `1px solid ${T.gold}` }}>{t}</button>
        ))}
      </div>
      <div style={{ flex: 1, minHeight: 0, display: "flex", flexDirection: isNarrow ? "column" : "row" }}>
        <div style={{ width: isNarrow ? "100%" : 290, maxHeight: isNarrow ? "42%" : undefined, flexShrink: 0, overflowY: "auto",
          background: T.panel, borderRight: `1px solid ${T.border}`, borderBottom: `1px solid ${T.border}`,
          padding: 14, display: "flex", flexDirection: "column", gap: 10 }}>
          <label style={lbl}>Nivelar las columnas por
            <select style={inputStyle} value={datum ? v.nivel : "cota"} onChange={e => setV({ nivel: e.target.value })}>
              <option value="cota">Cota de la base (m s.n.m.)</option>
              {corrs.map(k => <option key={k.id} value={k.id}>Nivel de referencia: {k.nombre}</option>)}
            </select></label>
          <label style={lbl}>Separación
            <select style={inputStyle} value={real ? "real" : "pareja"} onChange={e => setV({ espacio: e.target.value })}>
              <option value="pareja">Pareja (sin escala horizontal)</option>
              <option value="real" disabled={!realOk}>Proporcional a la distancia</option>
            </select></label>
          <label style={lbl}>Tamaño vertical
            <input type="range" min="0.4" max="5" step="0.1" value={v.zoom} onChange={e => setV({ zoom: Number(e.target.value) })} /></label>
          <label style={{ fontSize: 13, color: T.text2 }}>
            <input type="checkbox" checked={v.relleno} onChange={e => setV({ relleno: e.target.checked })} /> Rellenar entre correlaciones</label>
          {sinNivel.length > 0 && <div style={aviso}>⚠ {datum ? "Sin el nivel de referencia" : "Sin cota de base en la ficha"}: {sinNivel.join(", ")}. {sinNivel.length > 1 ? "Se dibujan" : "Se dibuja"} desde el nivel más bajo, sin valor vertical.</div>}
          {con.length > 1 && !ubicadas && <div style={aviso}>⚠ Hay columnas sin coordenadas: van en el orden del proyecto.</div>}

          <div style={{ borderTop: `1px solid ${T.border}`, paddingTop: 10, display: "flex", gap: 6, alignItems: "center" }}>
            <b style={{ flex: 1, fontSize: 13.5 }}>Correlaciones ({corrs.length})</b>
            <button style={btnSmall} onClick={() => { setCorrSel(null); showToast("Toca un contacto para empezar la nueva correlación"); }}>＋ Nueva</button>
          </div>
          <div style={{ fontSize: 12.5, color: T.text3, lineHeight: 1.4 }}>
            {sel ? `Toca el contacto de «${sel.nombre}» en cada columna; de nuevo para quitarlo.`
              : "Toca un contacto (los puntos al costado de las columnas) para empezar una correlación."}</div>
          {corrs.map((k, i) => (
            <div key={k.id} style={{ border: `1px solid ${k.id === corrSel ? T.green : T.border}`, borderRadius: 3,
              background: k.id === corrSel ? "#E3EEDD" : T.card, padding: 7, display: "flex", flexDirection: "column", gap: 6 }}>
              <button onClick={() => setCorrSel(k.id === corrSel ? null : k.id)} style={{ all: "unset", cursor: "pointer",
                display: "flex", gap: 7, alignItems: "center", fontSize: 13 }}>
                <i style={{ width: 13, height: 13, background: k.color, borderRadius: 2 }} />
                <span style={{ flex: 1 }}>{k.nombre}</span><small>{pts[i].filter(Boolean).length} de {orden.length}</small></button>
              {k.id === corrSel && (<>
                <div style={{ display: "flex", gap: 6 }}>
                  <input type="color" aria-label="Color" value={k.color} onChange={e => editar({ color: e.target.value })}
                    style={{ width: 38, height: 32, padding: 1 }} />
                  <input aria-label="Nombre" value={k.nombre} onChange={e => editar({ nombre: e.target.value })} style={inputStyle} />
                  <button style={btnSmall} title="Borrar correlación" onClick={() => { setCorrSel(null);
                    setExt(e => ({ correlaciones: e.correlaciones.filter(q => q.id !== k.id) })); }}>🗑</button>
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  <select aria-label="Tipo" style={inputStyle} value={k.tipo} onChange={e => editar({ tipo: e.target.value })}>
                    {Object.entries(Vista3D.TIPOS).map(([id, t]) => <option key={id} value={id}>{t}</option>)}</select>
                  <select aria-label="Certeza" style={inputStyle} value={k.certeza} onChange={e => editar({ certeza: e.target.value })}>
                    <option value="segura">Segura</option><option value="inferida">Inferida</option></select>
                </div></>)}
              {huerfanas[i].length > 0 && <div style={aviso}>⚠ Sin contacto en {huerfanas[i].join(", ")}: su unidad fue borrada.</div>}
            </div>
          ))}
          {cortes.some(l => l.length) && <div style={{ fontSize: 12.5, color: T.text3, lineHeight: 1.4 }}>
            Las fallas se ubican según las bases de las columnas; pueden diferir del 3D. Su manteo y la separación no se representan aquí.</div>}
          {cortes.some(l => l.length) && cotas.some(z => !isFinite(z)) && <div style={aviso}>⚠ Sin cota de base en {orden.filter((_, i) => !isFinite(cotas[i])).map(q => q.c.nombre).join(", ")}: la posición de las fallas es aproximada.</div>}
          {cruces.map((q, i) => <div key={i} style={aviso}>⚠ «{q.a.nombre}» y «{q.b.nombre}» se cruzan entre {q.cols.map(id => con.find(c => c.id === id).nombre).join(" y ")}: revisa los contactos. Entre correlaciones de distinto tipo puede ser válido (límites diacrónicos).</div>)}
        </div>

        <div style={{ flex: 1, overflow: "auto", padding: 14, minWidth: 0 }}>
          {!orden.length ? <p style={{ color: T.text2 }}>Ninguna columna del proyecto tiene unidades todavía.</p> : (
          <div id="printarea" style={{ background: T.card, border: `1px solid ${T.cardEdge}`, display: "inline-block" }}>
            <svg id="corrsvg" className="corrsvg" xmlns="http://www.w3.org/2000/svg" width={W} height={H} viewBox={`0 0 ${W} ${H}`}
              style={{ display: "block", fontFamily: SANS }}>
              <SvgDefs totalH={0} spx={1} pre="corr-" />
              <rect width={W} height={H} fill={T.card} />
              {marcas.map(z => (
                <g key={z}>
                  <line x1={IZQ - 22} x2={W - 30} y1={Y(z)} y2={Y(z)} stroke={T.border} strokeWidth="0.5" strokeDasharray="2,4" />
                  <text x={IZQ - 26} y={Y(z) + 3.5} textAnchor="end" style={{ fontSize: 11, fontFamily: MONO, fill: T.text2 }}>
                    {datum && z > 0 ? "+" : ""}{z}</text>
                </g>))}
              <text x={10} y={16} style={{ fontSize: 11, fontFamily: MONO, fill: T.text3 }}>
                {datum ? `m respecto de «${datum.nombre}»` : "m s.n.m. en la base; hacia arriba, espesor"}</text>
              {datum && <line x1={IZQ - 22} x2={W - 30} y1={Y(0)} y2={Y(0)} stroke={datum.color} strokeWidth="1" />}

              {v.relleno && orden.slice(1).map((_, i) => {
                if (cortes[i].length) return null;                 // no se rellena a través de una falla
                const q = corrs.map((k, j) => [k, pts[j][i], pts[j][i + 1]]).filter(t => t[1] && t[2]).sort((a, b) => a[1].h - b[1].h);
                return q.slice(1).map((t, j) => { const b = q[j];
                  return <path key={`r${i}-${j}`} fill={b[0].color} fillOpacity="0.16"
                    d={`M${X(i) + AC},${b[1].y} L${X(i + 1)},${b[2].y} L${X(i + 1)},${t[2].y} L${X(i) + AC},${t[1].y} Z`} />; });
              })}
              {corrs.map((k, j) => { const p = pts[j].filter(Boolean);
                return p.slice(1).flatMap((b, q) => { const a = p[q], x1 = X(a.i) + AC, x2 = X(b.i);
                  // se interrumpe 7 px a cada lado de las fallas que cruza
                  const fx = []; for (let n = a.i; n < b.i; n++) cortes[n].forEach(c => fx.push(X(n) + AC + (X(n + 1) - X(n) - AC) * c.t));
                  const tr = []; let s = x1; fx.sort((u, w) => u - w).forEach(x => { if (x - 7 > s) tr.push([s, x - 7]); s = Math.max(s, x + 7); }); if (s < x2) tr.push([s, x2]);
                  const ye = x => a.y + (b.y - a.y) * (x - x1) / (x2 - x1);
                  return tr.map(([u, w], n) => <line key={k.id + q + "-" + n} x1={u} y1={ye(u)} x2={w} y2={ye(w)} stroke={k.color}
                    strokeWidth={k.id === corrSel ? 3 : 1.8} strokeDasharray={k.certeza === "inferida" ? "7,5" : "none"} />); });
              })}

              {cortes.map((l, i) => l.map(({ f, t }) => {
                const x = X(i) + AC + (X(i + 1) - X(i) - AC) * t;
                return (
                  <g key={"f" + f.id + i}>
                    <line x1={x} x2={x} y1={ARR - 6} y2={ARR + altoDib + 8} stroke={f.color} strokeWidth="2.2"
                      strokeDasharray={f.certeza === "inferida" ? "9,5" : f.certeza === "cubierta" ? "2,5" : "none"} />
                    <text transform={`translate(${x - 5},${ARR + altoDib}) rotate(-90)`} style={{ fontSize: 11, fontFamily: SANS, fill: f.color }}>{f.nombre}</text>
                  </g>);
              }))}

              {orden.map(({ c }, i) => {
                const yt = Y(z0[i] + c.H), alto = c.H * spx, pre = `corr${i}-`;
                return (
                  <g key={c.id} opacity={bases[i] == null ? 0.75 : 1}>
                    <clipPath id={`${pre}colclip`}><rect x={CX} y={MT} width={AC} height={alto} /></clipPath>
                    <text x={X(i) + AC / 2} y={yt - 20} textAnchor="middle" style={{ fontSize: 13, fontFamily: SERIF,
                      fontWeight: 600, fill: T.text }}>{c.nombre.length > 32 ? c.nombre.slice(0, 31) + "…" : c.nombre}</text>
                    <text x={X(i) + AC / 2} y={yt - 8} textAnchor="middle" style={{ fontSize: 11, fontFamily: MONO, fill: T.text2 }}>
                      {c.H.toFixed(1)} m</text>
                    <g transform={`translate(${X(i) - CX},${yt - MT})`}>
                      <ColumnaLitologica units={c.units} spx={spx} edgeStyle={edgeStyle} pre={pre} sondaje={c.meta.modo === "sondaje"} />
                    </g>
                    {i < orden.length - 1 && ubicadas && (
                      <text x={(X(i) + AC + X(i + 1)) / 2} y={ARR + altoDib + 24} textAnchor="middle"
                        style={{ fontSize: 11, fontFamily: MONO, fill: T.text2 }}>
                        ↔ {saltos[i] >= 1000 ? (saltos[i] / 1000).toFixed(2) + " km" : Math.round(saltos[i]) + " m"}</text>)}
                  </g>);
              })}
              {corrs.map((k, j) => pts[j].filter(Boolean).map(p => (
                <line key={k.id + "t" + p.i} x1={X(p.i)} x2={X(p.i) + AC} y1={p.y} y2={p.y} stroke={k.color} strokeWidth="2" />)))}

              <g data-ui="1">
                {orden.map(({ c }, i) => Geo3D.contactos(c.units).map((q, j) => {
                  const cc = Geo3D.contactos(c.units), gap = Math.min(...[cc[j - 1], cc[j + 1]].filter(Boolean).map(n => Math.abs(n.h - q.h) * spx));
                  const mt = Math.max(3, Math.min(11, gap / 2)), r = Math.min(4.5, mt);   // sin tapar al contacto vecino
                  const y = Y(z0[i] + q.h), en = corrs.find((k, n) => pts[n][i] && Math.abs(pts[n][i].h - q.h) < 1e-9);
                  return (
                    <g key={c.id + j} style={{ cursor: "pointer" }} role="button" aria-label={`Contacto a ${q.h.toFixed(2)} m en ${c.nombre}`}
                      onClick={() => tocar(c.id, { uid: q.uid, lado: q.lado })}>
                      <rect x={X(i) - 24} y={y - mt} width={AC + 48} height={mt * 2} fill="transparent" />
                      {[X(i) - 10, X(i) + AC + 10].map(x => <circle key={x} cx={x} cy={y} r={r}
                        fill={en ? en.color : T.card} stroke={en ? en.color : T.text3} strokeWidth="1.3" />)}
                    </g>);
                }))}
              </g>

              <g transform={`translate(${IZQ},${ARR + altoDib + 58})`}>
                <text style={{ fontSize: 11, fontFamily: SERIF, fontStyle: "italic", fontWeight: 600, fill: T.text }}>
                  Correlaciones · {real ? "separación proporcional a la distancia proyectada" : "sin escala horizontal; distancias proyectadas"} · espesores estratigráficos</text>
                {corrs.map((k, i) => (
                  <g key={k.id} transform={`translate(0,${18 + i * 17})`}>
                    <line x1={0} x2={34} y1={-3} y2={-3} stroke={k.color} strokeWidth="2.4" strokeDasharray={k.certeza === "inferida" ? "7,5" : "none"} />
                    <text x={42} style={{ fontSize: 11, fill: T.text2 }}>{k.nombre} — {(Vista3D.TIPOS[k.tipo] || "").toLowerCase()}, {k.certeza}</text>
                  </g>))}
              </g>
            </svg>
          </div>)}
        </div>
      </div>
    </div>
  );
}

// ── Montaje en el navegador ──
ReactDOM.createRoot(document.getElementById("root")).render(<ColumnaEstratigrafica />);
