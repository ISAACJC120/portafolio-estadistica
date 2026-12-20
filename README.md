# Portafolio de Estadística de Isaac Chávez

[Entrar al portafolio](https://isaacjc120.github.io/portafolio-estadistica/)

El botón **ON** abre el panel con un acercamiento a la pantalla. Las teclas numéricas sirven para operaciones sencillas. Arrastra la carcasa o usa las flechas para girar el modelo. La calculadora gira como una sola superficie en perspectiva. El grosor se dibuja con sombras exteriores detrás de la pantalla y las teclas. La pausa y la preferencia de movimiento reducido detienen la animación y omiten el zoom.

- **Portafolio** reúne nueve apartados con vista previa de PDF, enlaces de Drive, búsqueda y reflexiones.
- **Laboratorio** incluye media, mediana, moda, frecuencias y un explorador de dispersión.
- **Documentos** da acceso a la hoja de vida y al certificado de Power BI.
- **Perfil** presenta al autor y su trayectoria académica.

## Jarvis · Versión 5

En **Portafolio** elige una de las cuatro unidades. **Todo el curso** restablece la búsqueda y los filtros y despliega los apartados con evidencias, incluidas las que aún no tienen unidad. Los apartados vacíos se quedan plegados.

En **Laboratorio** puedes alternar entre **Por valor** e **Histograma**. Toca una barra o enfócala con Tab para ver sus límites, frecuencia y porcentaje. Cada valor se cuenta una vez. En **Modo desafío**, Entrenamiento cubre cinco preguntas de la unidad elegida, Contrarreloj propone cinco en un minuto y Desafío final mezcla dos de cada unidad. El reloj corre también durante las explicaciones. Salir de Contrarreloj cancela esa ronda. La mejor marca por modalidad y las insignias se guardan en el navegador.

En **Jarvis** puedes escribir «unidad dos», «todo el curso», «histograma» o «modo desafío». Los nombres internos de archivos y preferencias de voz se conservan por compatibilidad.

## Buscar y consultar trabajos

Jarvis busca en el índice publicado, incluso cuando se ha filtrado otra unidad. Prueba «Busca dispersión en la unidad 1», «Abre el PDF del mapa 1» o «¿Qué aprendí sobre tendencia central?». Las coincidencias se calculan en el dispositivo usando el título, la sección, el número, la unidad, la descripción y la reflexión. Dentro del visor, pulsa **Jarvis** para buscar dentro del PDF, escuchar el texto con una voz local en español o leer una selección de fragmentos por página. También puedes escribir «Resume el sílabo». Los documentos escaneados se reconocen en el dispositivo, página por página, con un botón para cancelar. Los tres mapas manuscritos iniciales tienen guías descriptivas vinculadas a sus miniaturas. El panel permite guardar un borrador en el navegador y recuperar fichas eliminadas desde versiones anteriores.

Al publicar o reemplazar un PDF, el administrador genera una miniatura WebP de la primera página con [PDF.js de Mozilla](https://github.com/mozilla/pdf.js) 6.5.438 (archivos de distribución pdf.min.mjs y pdf.worker.min.mjs servidos como .js, [licencia Apache 2.0](LICENSE-pdfjs.txt)). El lector público solo descarga la miniatura hasta que se abre el PDF. El editor permite publicar sin miniatura si la primera página no es legible.

Cada destino tiene una animación de entrada. La pausa de la cabecera y la preferencia de movimiento reducido del dispositivo la desactivan.

## Lectura y navegación

En el panel y en cada sección, **A+** amplía los textos un 15 %. Pulsa **A−** para volver al tamaño habitual. El navegador recuerda la elección. Para regresar al inicio usa **Volver a la calculadora**. Puedes omitir el encendido con **Ir al menú** o desactivar las animaciones con la pausa de la barra superior.

## Voz de Jarvis

Jarvis te da la bienvenida al pulsar **ON** o **Encender**. Anuncia los cuatro módulos cuando los eliges y explica el procedimiento al seleccionar un ejemplo o pulsar **Analizar datos**. Pulsa **Ver explicación** para seguir cada paso por escrito. Puedes detener la voz con Escape, repetir la explicación o silenciar la narración automática con el altavoz de la barra superior.

### Narración en español latino

La selección inicial **Jarvis · Español latino** reproduce 16 grabaciones fijas y una pista de segmentos de voz sintética de [Fish Audio](https://fish.audio/es/m/21adf3cda02a4aa88dc593353cc9d715/) para este portafolio académico personal. Incluyen la bienvenida, cuatro módulos, los tres ejemplos, las definiciones de media, mediana, moda y rango, los accesos a mapas mentales y carga de evidencias, la presentación y la prueba de voz. Los ejemplos resaltan el paso correspondiente según las pausas de cada grabación.

En **Jarvis** pulsa **Escuchar** para oír la presentación. Elige **Original**, **Ágil** o **Pausado** para cambiar el ritmo. Si eliges una voz española del navegador, esta leerá también los textos fijos. El navegador recuerda la selección y el silencio.

### Explicaciones con tus propios datos

En **Laboratorio** introduce una lista, por ejemplo `2,5 3,5 4 10`, y pulsa **Analizar datos**. Jarvis lee la suma y la media, explica qué datos determinan la mediana, identifica la moda o su ausencia y calcula el rango. **Ver explicación** muestra el paso que está sonando. Si silencias el altavoz puedes pedir la lectura manual con **Escuchar a Jarvis**. También puedes abrir el asistente y elegir **Leer resultados**.

`narracion.js` arma el texto y el audio a partir del mismo cálculo. La pista `atlas-cifras.mp3` contiene 83 fragmentos de frases y números. Se carga al solicitar la primera explicación personalizada y se reutiliza mientras la página siga abierta. Se leen hasta seis decimales y se avisa del redondeo. Las pausas entre números pueden notarse más que en las grabaciones de los tres ejemplos.

La voz de Jarvis se combina en el navegador con Web Audio. No se incluyen credenciales ni se envían las cifras a Fish Audio. Cada nueva lectura consume cero créditos. Si la pista falla, se intenta leer el informe con una voz local del navegador o se muestra por escrito. Para usar esta función abre la página publicada o un servidor HTTP local.

Para actualizar una grabación, revisa el texto de `frases` y el nombre de archivo de `audios` en `voz-atlas.js`. En los ejemplos, actualiza también `marcas` con el segundo de inicio de cada paso. Si la nueva grabación no tiene marcas, elimina su entrada de `marcas` para usar el resaltado aproximado.

Jarvis reconoce consultas breves con un clasificador local de intención. Prueba “abrir mapas mentales”, “leer resultados” o “qué es la mediana”. Algunas voces en línea envían el texto al proveedor para sintetizarlo. El micrófono es opcional y el reconocimiento puede procesar audio en los servidores del proveedor del navegador. El sitio no guarda grabaciones ni conversaciones.

## Edición y despliegue

Sitio estático, publicado en GitHub Pages desde la raíz de `main`. Conserva `.nojekyll`. En futuras actualizaciones del diseño conserva el archivo vigente `archivo.json` y la carpeta `pdf/` con los trabajos publicados. Los enlaces de la hoja de vida y el certificado se configuran en `datos.js`.

En **Portafolio → Modo admin** el titular puede subir, editar o eliminar evidencias. El editor comprueba el índice y publica los cambios en una sola actualización de la rama. El acceso con contraseña es opcional por navegador personal. Consulta la [guía de administración](GUIA-EVIDENCIAS.md) para la primera activación. GitHub autoriza cada escritura.

## Pruebas locales

En el proyecto completo abre **Abrir portafolio.py** o ejecuta `python -m http.server 8000 --bind 127.0.0.1` y abre http://127.0.0.1:8000/. El índice requiere un servidor HTTP. Para los cálculos ejecuta `npm test`. Para la interfaz instala las dependencias de desarrollo con `npm ci` y ejecuta `npm run test:browser` con Edge instalado. Las pruebas de publicación simulan las respuestas de GitHub y no usan credenciales reales.

## Laboratorio

Acepta hasta 2000 números entre −10¹² y 10¹². Separa con espacios, saltos de línea o punto y coma. El punto y la coma sirven como separador decimal, **no** como separador de observaciones. `1,2` es un dato decimal; `1; 2` son dos datos. No acepta separadores de miles ni notación científica.

La suma usa compensación para reducir errores de coma flotante. Los resultados se muestran con hasta seis decimales; la tabla conserva los valores interpretados. Una edición invalida los resultados anteriores. Si ningún valor se repite, se indica Sin moda; si varios valores comparten la mayor frecuencia mayor que uno, se muestran todas las modas. Esto incluye la convención elegida para series uniformes con repeticiones.

Con más de 30 valores distintos se grafican los 30 más frecuentes, ordenados numéricamente. La tabla conserva todos. El explorador adicional del laboratorio es un modelo matemático ilustrativo de densidad normal con media cero, no un gráfico de calificaciones.

## Créditos

Reconocimiento en español mediante [Tesseract.js](https://github.com/naptha/tesseract.js) 6.0.1, tesseract.js-core 6.0.0 ([Apache 2.0](ocr-tesseract.js-core-LICENSE.txt)) y [datos en español](https://github.com/tesseract-ocr/tessdata_fast) distribuidos por @tesseract.js-data/spa 1.0.0. Se incluyen el intérprete y los datos locales. La lectura no usa claves de IA ni servicios de análisis externos.

Space Grotesk se distribuye localmente con la [licencia SIL Open Font License](LICENSE-Space-Grotesk.txt). Los archivos históricos de QR se conservan con su licencia original y no se cargan en la página.

## Referencias de diseño

- [Seeing Theory](https://github.com/seeingtheory/Seeing-Theory): exploración visual de conceptos estadísticos.
- [Brittany Chiang v4](https://github.com/bchiang7/v4): referencia de jerarquía y navegación de un portafolio oscuro.
- [Discusión en r/webdev](https://www.reddit.com/r/webdev/comments/1f1ltsx/): comentarios sobre movimiento, tiempos de interacción y experiencia móvil.

Son referencias conceptuales: no se ha copiado código, marca ni material gráfico de esos proyectos. El código estadístico parte del archivo ya incluido en el portafolio original.
