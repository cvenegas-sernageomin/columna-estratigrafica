# Auditoría gráfica — 28-12-2026 (v5.1 → v5.2)

## Corregido
| Hallazgo en v5.1 | Cambio en v5.2 |
|---|---|
| Textos de la columna entre 6,2 y 9,5 px; ejes y encabezados ilegibles impresos | Mínimo 10 px; litología 13, detalle 11, ejes 11 |
| Rótulos de granulometría encimados entre sí y con «estruct.» | Rótulos verticales con nombre completo y corchete «arena» |
| Espesor escrito sobre la trama, ilegible | Pasa al texto: «Caliza 5.10–6.90 m · 1.80 m» |
| Capas delgadas: solo mostraban el tramo, sin litología, y se pisaban | Siempre muestran la litología; los textos se separan con línea guía |
| Perfil granulométrico sin contorno y encerrado en una caja negra | Perfil en tinta, pista en gris, guías fango / arena / grava |
| Tramas de caliza, dolomita, caliza arenosa, oolítica y marga: ladrillos que no calzaban | Redibujadas a junta trabada |
| Contacto erosivo comprimido como resorte en capas angostas | Misma longitud de onda en cualquier ancho; el trazo se afina en capas delgadas |
| Triángulo de gradación tapaba los otros símbolos | Se reparten el ancho de la pista |
| Pistas vacías siempre dibujadas | Solo aparecen las que tienen datos |
| Leyenda en dos columnas, corrida a la derecha; «cubierto» con una trama distinta a la dibujada | Tres columnas a todo el ancho; mismo símbolo que en la columna |
| Bioturbación: 7 valores con 4 colores | Un tono por valor |
| PDF: página inicial en blanco y leyenda cortada | Una hoja Carta en escala «Auto», sin hojas en blanco |
| Interfaz: texto de 8 a 11,5 px, contraste 3,4–4,2:1 | 11 a 14 px, contraste ≥ 4,9:1 en textos secundarios |
| Botones en mayúsculas monoespaciadas, pestaña «Muestras» en dos líneas, mezcla de «tú» y «vos» | Tipografía sans, pestañas en una línea, «tú» |

Nuevo: portada animada (`src/portada.html`), en el estilo de Geonotas.

## Por decidir
- **Porcentajes del índice de bioturbación.** La app cita a Droser y Bottjer (1986) con una escala 0–6. Esa escala suele
  atribuirse a Taylor y Goldring (1993), con otros intervalos (1: 1–4 %, 2: 5–30 %, 3: 31–60 %, 4: 61–90 %, 5: 91–99 %, 6: 100 %).
  No se cambió: hay que contrastarlo con la fuente.
- En «Auto» una columna larga se reduce hasta caber en una hoja y el texto menor baja a ~5 pt; para imprimir grande, usar escala fija.
