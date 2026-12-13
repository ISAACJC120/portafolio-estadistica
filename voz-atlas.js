/* Frases académicas fijas. No se envían datos de los visitantes al proveedor.
   El inventario contiene exclusivamente los MP3 producidos y verificados. */
(function(root){
  const frases = {
  "bienvenida": [
    "Sistema en línea. Bienvenido al portafolio de estadística. ¿Por dónde empezamos?"
  ],
  "evidencias": [
    "Portafolio abierto. Nueve apartados a su disposición."
  ],
  "laboratorio": [
    "Laboratorio en línea. ¿Qué datos analizamos hoy?"
  ],
  "documentos": [
    "Documentos listos. Hoja de vida y certificado de Power BI."
  ],
  "perfil": [
    "Perfil de Isaac Chávez. Formación y trayectoria."
  ],
  "base": [
    "Análisis completo. Los cinco datos suman 35. Si repartimos ese total en cinco partes iguales, obtenemos una media de 7.",
    "En la lista ordenada, el tercer dato es 6. Esa es la mediana.",
    "El 6 también es la moda porque aparece dos veces. Su barra es la más larga.",
    "Pruebe ahora con el valor extremo. Observe qué le ocurre a la media."
  ],
  "extremo": [
    "Fíjese en el último dato. Al sustituir el 11 por el 41, la suma aumenta en 30.",
    "Como hay cinco datos, la media sube seis puntos. Pasa de 7 a 13.",
    "El 6 sigue en el centro de la lista ordenada. La mediana se mantiene en 6, igual que la moda.",
    "En este caso, la mediana describe mejor el centro del grupo de valores bajos."
  ],
  "bimodal": [
    "Observe las dos barras más largas. Tanto el 2 como el 6 aparecen dos veces. Por eso tenemos dos modas.",
    "La suma es 20. Al dividir entre cinco obtenemos una media de 4.",
    "El 4 también ocupa la posición central. Aunque coincide con la media y la mediana, solo aparece una vez."
  ],
  "presentacion": [
    "Soy Atlas. Puedo abrir el portafolio, localizar un trabajo o explicar los cálculos del laboratorio."
  ],
  "prueba": [
    "A su disposición. Sistemas en línea. El laboratorio está listo para el análisis."
  ]
};
  const audios = {};
  const atlas = {frases,audios};
  if (typeof module!=="undefined" && module.exports) module.exports=atlas;
  else root.AtlasVoz=atlas;
})(globalThis);
