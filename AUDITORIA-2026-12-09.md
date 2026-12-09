# Auditoría de código — Columna estratigráfica (2026-12-09)

Alcance: `src/app.jsx` (3.968 líneas), `src/template.html`, `src/pwa/` (sw.js, manifest), `build.ps1`, estado de git y sitio publicado.
Revisión a fondo de: utilidades (CSV, UTM, Badgley, KMZ, fotos), manejadores, formularios y PWA. El dibujo SVG (≈ l. 2700–3700) se revisó por encima.

Estado: la fuente coincide con `origin/fuente`; `dist/` está construido con el `app.jsx` actual; el `sw.js` publicado lleva el mismo `columna-20260626150155` que el local.

## Críticos — CORREGIDOS el 2026-12-09 (sin publicar)

- 1 → autoguardado en IndexedDB (600 ms tras cada cambio + al pasar a segundo plano), restaura al abrir, pide almacenamiento persistente.
- 2 → `doAdd`/`doSave` rechazan Badgley < 0; chip y caja de resultado en rojo.
- 3 → `utmToWgs84`/`wgs84ToUtm` con los juegos EPSG chilenos por franja (PSAD56 15/16/17, SAD69 17–20); KMZ y GPS respetan el datum. Verificado contra pyproj: < 3 cm donde EPSG tiene juego chileno.

1. **No hay guardado automático.** Todo vive en memoria de React (sin `localStorage`/IndexedDB). Cerrar la PWA, recargar, que el SO mate la pestaña en el celular o que entre una actualización del SW → se pierde la columna completa sin aviso. Para una libreta de terreno es el riesgo principal.
   *Arreglo:* autoguardar `{meta, units, samples}` en IndexedDB (las fotos pesan) con debounce, restaurar al abrir y aviso `beforeunload` si hay cambios sin exportar.

2. **Espesor Badgley negativo se acepta como positivo.** `realFor` (l. 1791) devuelve `Math.abs(r.espesor)`. El panel muestra "⚠ Valor negativo", pero `doAdd`/`doSave` igual agregan la unidad con el valor absoluto. Un signo pendiente/buzamiento mal elegido genera un espesor plausible pero falso.
   *Arreglo:* bloquear agregar/guardar si `espesor < 0` (o pedir confirmación explícita).

3. **Datum ignorado en la conversión.** El formulario ofrece PSAD56, SAD69 y SIRGAS, pero `utmToLatLon` siempre usa el elipsoide WGS84 sin transformación. Con coordenadas PSAD56 el KMZ queda desplazado ~200–300 m en Chile. Además el GPS (siempre WGS84) escribe en el formulario aunque el datum elegido sea PSAD56.
   *Arreglo:* aplicar la transformación PSAD56/SAD69 → WGS84 (Molodensky o 7 parámetros) antes de generar el KMZ, o advertir y restringir a WGS84/SIRGAS.

## Importantes

4. **CSV: notas con saltos de línea rompen la reimportación.** `generateCsv` entrecomilla campos con `\n` (bien), pero `parseCsv` corta primero por líneas (l. 604) y después parsea comillas → una nota multilínea parte la fila en dos. Exportar → importar no es ida y vuelta. Tampoco se entrecomilla `\r`.

5. **GPS fuerza el huso del formulario.** `requestGpsUtm` usa `meta.utmZone` (por defecto "19") aunque el punto esté en el huso 18 (Chile al oeste de 72° O) → coordenadas en huso extendido, inconsistentes con la cartografía. Conviene calcular el huso desde la longitud y avisar si difiere del cargado.

6. **Toques accidentales en móvil.** Los botones de BI (l. 2638) y los grupos de icnofósiles (l. 2671) usan `onPointerDown` + `preventDefault`: al empezar a desplazar el panel con el dedo sobre ellos se cambia el valor. Tampoco responden a teclado. Usar `onClick`.

7. **Importar CSV conserva la metadata del proyecto anterior** si el CSV no trae líneas `#clave=valor` (l. 1916): la columna nueva queda con la localidad y UTM de la vieja.

8. **Reabrir el mismo archivo no hace nada** tras un error: en `onCsvChosen` y `onJsonChosen` los `return` tempranos no limpian `e.target.value`.

## Menores

9. **Versión visible desactualizada:** la barra dice "v4.2" y el último commit es v4.4.2.
10. **Import `.col.json` sin validar códigos:** `structSymbols` y `lithoId` no se filtran contra los catálogos (el CSV sí lo hace); un código desconocido se dibuja como `LITH[2]` y se reexporta tal cual.
11. **Toasts que se pisan:** `showToast` no cancela el `setTimeout` anterior; un toast nuevo puede borrarse antes de tiempo.
12. **KMZ sin imagen con escalas grandes:** escala manual alta × columna larga × `scale=2` supera el límite de canvas (sobre todo en iOS); el error se traga y el KMZ sale sin `column.png` sin avisar.
13. **Service worker:**
    - Cachea cualquier GET, incluidas respuestas de error (404) y opacas de terceros. Guardar solo `resp.ok`.
    - Cache-first sin aviso de actualización: la versión nueva se ve recién en la segunda apertura. Un banner "hay versión nueva — recargar" ayudaría (ver memoria `feedback-pwa-mapas-funciones-base`).
14. **Arranque lento en móvil:** Babel transpila 4.000 líneas de JSX en cada carga (HTML de 3,3 MB). Precompilar el JSX en `build.ps1` (por ejemplo con el mismo `babel.min.js` vía un motor JS) eliminaría Babel del HTML final.

## Repositorio y publicación

15. **`dist/` está versionado en ambas ramas.** `CLAUDE.md` dice que la raíz lo ignora, pero `.gitignore` no incluye `dist/` y `git ls-files` lista `dist/*` en `fuente`. Además `dist/` tiene su propio `.git` (repo anidado) → git deja de ver sus cambios desde la raíz. Agregar `dist/` a `.gitignore` y `git rm -r --cached dist`.
16. **El clon `dist/` (rama `main`) está detrás de `origin/main`:** en GitHub `main` tiene `LICENSE`, `README.md`, `CITATION.cff` y `.zenodo.json` que no están en la copia local. **Hacer `git pull` en `dist/` antes del próximo deploy**, o el push será rechazado (o, forzado, borraría la licencia y los metadatos de Zenodo).
17. **Archivo basura versionado:** `.superpowers/brainstorm/.../server.pid`.

## Lo que está bien

- Fórmulas UTM↔geográficas (WGS84, Snyder) verificadas término a término.
- Badgley/Ragan: `e = dh·sinδ·|cosγ| ± Δh·cosδ` correcta para traza en planta y desnivel.
- ZIP/KMZ propio (store + CRC32) con encabezados correctos.
- Retrocompatibilidad: `LITHO_ALIAS`, `LEGACY_ENV_ALIAS` y `CONTACT_ALIAS` se aplican en CSV y JSON.
- `build.ps1` protege `</script` y usa reemplazo literal; el SW se versiona por build.

## Prioridad sugerida

1 (autoguardado) → 2 (espesor negativo) → 16 (pull de `dist` antes de publicar) → 3 (datum) → 4–8 → resto.
