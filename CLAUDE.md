# Columna estratigráfica — notas para Claude

Editor React → HTML único offline (`dist/Columna_Estratigrafica.html`) + PWA.
Repo `cvenegas-sernageomin/columna-estratigrafica` → https://cvenegas-sernageomin.github.io/columna-estratigrafica/
Ficha en memoria: `proyecto-columna-estratigrafica`.

## Reglas
- **`src/app.jsx` es la fuente del editor**; `src/3d/*.js` la del 3D (JS clásico, sin JSX); `src/template.html` la cáscara; `src/pwa/` manifest + `sw.js` con `__BUILDID__`.
- `.\build.ps1` (PowerShell, sin Node) genera `dist/` y estampa la versión del SW. No editar `dist/` a mano.
- Valores viejos de ambientes se mapean con `LEGACY_ENV_ALIAS`: no romper columnas ya guardadas.
- Convenciones geológicas que el usuario corrige (gradación, contactos, cubierto): memoria `feedback-diseno-columna-geologico`.

## Dibujo de la columna y portada (v5.2)
- `CX` es fija; `pistas(units, samples)` ubica las pistas a ambos lados (solo las que tienen datos) y da el `viewBox`. No volver a constantes por pista.
- `etiquetas()` arma y separa los textos; la leyenda es un arreglo de datos (`leyenda`), su alto se calcula solo.
- Texto del dibujo: mínimo 10 px. Criterios y pendientes en `AUDITORIA-GRAFICA-2026-12-28.md`.
- Versión: `$version` en `build.ps1` (reemplaza `__VERSION__` en portada y barra). Portada en `src/portada.html`; `?sinportada` la omite en pruebas.
- PDF: `#printarea` es lo único con `display` al imprimir; probar que no salgan hojas en blanco.

## Sedimentos no litificados (v5.3)
- Términos de las listas `__simplificado.csv` del CDC 2016 (`GB_SED_*NOLITIF`), agrupados por clase; `fill` (relleno antrópico) está fuera de la norma. Los `id` `gravel`, `sand`, `silt`, `clay`, `mud`, `boulders` son la clase siliciclástica: no cambiarlos (columnas guardadas). `findL` cae en `LITH[2]`: agregar litologías al final, antes de `covered`.

## Pumicita en rosado (v5.15, pedido de Carlos)
- `pumicita(u)` la detecta en `notes`; no cambia datos ni litología. Se dibuja en `ColumnaLitologica` (editor, 3D, panel 2D) y sale en la leyenda.
- v5.16: origen piroclástico declarado sin nombrar pumicita va en un rosado intermedio con su propia entrada.
- v5.17: lo mismo si la nota parte con «MATERIAL VOLCÁNICO: …» (lo escribe `final.py` en los sondajes de Metro). «Roca volcánica» suelta en el texto no basta: puede ser de los clastos. `conPomez` agrega fragmentos blancos (`p-pomez`) solo sobre niveles ya rosados. Tamaños en mm y cm, no en pulgadas.

## Modo sondaje (v5.5, pedido de Carlos)
- El sondaje se dibuja con el ancho según el grano: editor, SVG y PDF con la escala arriba (v5.13) y 3D con fondo transparente (v5.14), ambos pedidos por Carlos.
- `meta.modo="sondaje"`: las unidades se guardan igual (base → techo); cambian escala, rótulos, lista y dónde se agregan. `meta.cotaBoca` deriva `meta.elevation` (la que usan 3D y KMZ). `meta.napa`/`napaFecha` dibujan el nivel de agua. Las muestras guardan `prof` y `height` se recalcula.

## Proporción de grava, arena y finos (v5.11, pedido de Carlos)
- Campo opcional por unidad `granulo {bol, grava, arena, fino, tmaxGrava, tmaxBolon, origen, fuente}`; pista `gran` solo si hay datos, color claro = sin ensayo. Porcentajes de la fracción bajo 3"; bolones aparte. Avisa si no suma 100, no corrige.
- «Matriz (arena + finos)» es calculada y solo se muestra en gravas, conglomerados, brechas y megaclástico. No deducir clasto o matriz soportado.
- Litología `rock_undiff` («Roca sin diferenciar», pedida por Carlos el 29-12-2026): roca reconocida sin tipo determinado; distinta de `covered`. Las versiones anteriores a la 5.11 no la conocen.
- CSV: 8 columnas `gran…` al final. Una columna sin `granulo` debe dibujarse igual que en v5.10.

## Proyecto, correlaciones y 3D (v5)
- Proyecto = varias columnas + `ext {correlaciones, planos, fallas, vista}`. IndexedDB `columna-estratigrafica`/`estado`: claves `proyecto`, `col:<id>`, `demPropio`; `actual` es la de v4.5 (se migra y no se borra).
- **`uid` de unidad es permanente** (el `id` se regenera al abrir). Una correlación guarda `{uid, lado}` por columna, nunca una altura. Toda unidad nueva o importada necesita `uid`.
- `src/3d/geo3d.js`: cálculo puro (`node test/test-geo3d.js`). `dem.js`: relieve global, GeoTIFF propio, zona sin señal. `vista3d.js`: escena y panel; habla con React solo por `Vista3D.host`, que se repone en cada render (no parcharlo en pruebas).
- `ColumnaLitologica` dibuja en el editor, la textura 3D y el panel 2D: el prefijo `pre` evita choques de `id` del SVG.
- Three.js y geotiff van en el HTML como texto inerte y se ejecutan al abrir el 3D.
- Teselas en la caché `colest-teselas-v1`. El origen github.io es COMPARTIDO: `sw.js` solo borra cachés `columna-*`.
- Fallas (v5.1): `{origen:"traza", pts:[[lat,lon,z]], dip|null, dir|null, lado}` o `{origen:"punto", lat,lon,z,dip,dir}`, más `tipo` y `certeza`. En `Vista3D` usar siempre `this.sup(f)` (densifica la traza sobre el relieve), no `Geo3D.superficie` directo. `ladoFalla().s > 0` = colgante; sin manteo corta como vertical.
- Separación entre bloques: estratigráfica (perpendicular a las capas) con su error (relieve + diferencia de manteos + 5° supuestos). No llamarla «salto»; el sentido normal/inverso se decide con el manteo de la falla, no con el signo a secas.
- El lado de los símbolos se decide con el terreno: en laderas más empinadas que la falla, ladera abajo aflora el yacente.
- Al recompilar, el SW sirve la versión anterior: `registration.update()` y recargar.

## Ramas y publicación
Un solo repo en GitHub con dos ramas: **`fuente`** (código; aquí es `master` siguiendo `origin/fuente`) y **`main`**
(lo publicado en Pages). **`dist/` es un clon aparte en la rama `main`** (ignorado por la raíz).
Publicar = `.\build.ps1` → commit + push de la fuente en la raíz → `cd dist` → commit + `git push origin main`.
Verificar con `curl` que `sw.js` publicado tenga el `columna-<timestamp>` del build.

## Sondajes en 3D (v5.7: bajo el relieve translúcido)
En `vista3d.js` las columnas con `meta.modo="sondaje"` cuelgan desde `cotaBoca`: `c.b[2]` sigue siendo la base real y `c.dz` es el alza solo de dibujo.

## Navegación 3D como Google Earth
Antes de acercar, `apuntar()` lleva el centro de giro a la profundidad de la columna (o terreno) bajo el cursor, y `recorte()` ajusta `cam.near` a la distancia: sin eso, con decenas de km de recuadro (Metro) no se llega al detalle.
`Vista3D.navegar()` configura OrbitControls (izquierdo desplaza, rueda apretada o Mayús gira, derecho zoom) y reemplaza métodos internos (`_panUp`, `_handleMouse*Dolly`): revisarlos si se actualiza Three.js. `ir()` anima la cámara. OrbitControls pone `cursor:auto` en línea: el cursor necesita `!important`.
