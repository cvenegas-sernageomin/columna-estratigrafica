# Columna estratigráfica — notas para Claude

Editor React → HTML único offline (`dist/Columna_Estratigrafica.html`) + PWA.
Repo `cvenegas-sernageomin/columna-estratigrafica` → https://cvenegas-sernageomin.github.io/columna-estratigrafica/
Ficha en memoria: `proyecto-columna-estratigrafica`.

## Reglas
- **`src/app.jsx` es la fuente del editor**; `src/3d/*.js` la del 3D (JS clásico, sin JSX); `src/template.html` la cáscara; `src/pwa/` manifest + `sw.js` con `__BUILDID__`.
- `.\build.ps1` (PowerShell, sin Node) genera `dist/` y estampa la versión del SW. No editar `dist/` a mano.
- Valores viejos de ambientes se mapean con `LEGACY_ENV_ALIAS`: no romper columnas ya guardadas.
- Convenciones geológicas que el usuario corrige (gradación, contactos, cubierto): memoria `feedback-diseno-columna-geologico`.

## Proyecto, correlaciones y 3D (v5)
- Proyecto = varias columnas + `ext {correlaciones, planos, fallas, vista}`. IndexedDB `columna-estratigrafica`/`estado`: claves `proyecto`, `col:<id>`, `demPropio`; `actual` es la de v4.5 (se migra y no se borra).
- **`uid` de unidad es permanente** (el `id` se regenera al abrir). Una correlación guarda `{uid, lado}` por columna, nunca una altura. Toda unidad nueva o importada necesita `uid`.
- `src/3d/geo3d.js`: cálculo puro (`node test/test-geo3d.js`). `dem.js`: relieve global, GeoTIFF propio, zona sin señal. `vista3d.js`: escena y panel; habla con React solo por `Vista3D.host`, que se repone en cada render (no parcharlo en pruebas).
- `ColumnaLitologica` dibuja en el editor, la textura 3D y el panel 2D: el prefijo `pre` evita choques de `id` del SVG.
- Three.js y geotiff van en el HTML como texto inerte y se ejecutan al abrir el 3D.
- Teselas en la caché `colest-teselas-v1`. El origen github.io es COMPARTIDO: `sw.js` solo borra cachés `columna-*`.
- `fallas` está reservado para la fase 4 (traza, tipo, manteo; corte de planos y correlaciones).
- Al recompilar, el SW sirve la versión anterior: `registration.update()` y recargar.

## Ramas y publicación
Un solo repo en GitHub con dos ramas: **`fuente`** (código; aquí es `master` siguiendo `origin/fuente`) y **`main`**
(lo publicado en Pages). **`dist/` es un clon aparte en la rama `main`** (ignorado por la raíz).
Publicar = `.\build.ps1` → commit + push de la fuente en la raíz → `cd dist` → commit + `git push origin main`.
Verificar con `curl` que `sw.js` publicado tenga el `columna-<timestamp>` del build.
