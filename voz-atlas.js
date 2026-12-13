/* Portafolio académico de Isaac Chávez. Narración sintética de Atlas en español latino
   generada con Fish Audio. Los visitantes reproducen estos MP3 desde el propio sitio. */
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
    ],
    "mapas": [
      "Abriendo Mapas mentales."
    ],
    "media": [
      "La media es la suma de todos los valores dividida entre la cantidad de datos. Para 2, 4 y 9, la media es 5."
    ],
    "mediana": [
      "La mediana es el valor central de los datos ordenados. Cuando hay dos valores centrales, se calcula su promedio. Para 2, 4 y 9, la mediana es 4."
    ],
    "moda": [
      "La moda es el valor más frecuente. Si 2 y 6 aparecen dos veces y los demás solo una, hay dos modas, 2 y 6."
    ],
    "rango": [
      "El rango es la diferencia entre el mayor y el menor dato. Si el mínimo es 2 y el máximo es 9, el rango es 7."
    ],
    "carga": [
      "Ve a Portafolio y elige Subir evidencias. Selecciona la sección y añade tus PDF o los enlaces de Drive. Solo el autor puede publicarlos."
    ]
  };
  const audios = {
    "bienvenida": "atlas-bienvenida.mp3",
    "evidencias": "atlas-evidencias.mp3",
    "laboratorio": "atlas-laboratorio.mp3",
    "documentos": "atlas-documentos.mp3",
    "perfil": "atlas-perfil.mp3",
    "base": "atlas-base.mp3",
    "extremo": "atlas-extremo.mp3",
    "bimodal": "atlas-bimodal.mp3",
    "presentacion": "atlas-presentacion.mp3",
    "prueba": "atlas-prueba.mp3",
    "mapas": "atlas-mapas.mp3",
    "media": "atlas-media.mp3",
    "mediana": "atlas-mediana.mp3",
    "moda": "atlas-moda.mp3",
    "rango": "atlas-rango.mp3",
    "carga": "atlas-carga.mp3"
  };
  // Segundos de inicio de cada paso, medidos en las pausas de estas tres tomas.
  const marcas = {
    base: [0, 9.32, 14.46, 20.92],
    extremo: [0, 6.24, 11.76, 18.53],
    bimodal: [0, 7.10, 11.85]
  };
  const atlas = {frases,audios,marcas};
  if (typeof module!=="undefined" && module.exports) module.exports=atlas;
  else root.AtlasVoz=atlas;
})(globalThis);
