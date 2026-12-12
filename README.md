# Portafolio de Estadística — Isaac Chávez

Versión 3: una calculadora como entrada al portafolio. ON acerca la cámara a su pantalla y abre un menú con cuatro módulos independientes. Sitio estático en HTML, CSS y JavaScript, compatible con GitHub Pages. No necesita compilación ni dependencias para funcionar.

## Abrir

Abre `index.html` en el navegador o inicia un servidor desde esta carpeta:

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

Visita http://127.0.0.1:8000. La copia local no modifica el sitio publicado.

## La experiencia

- **Entrada:** calculadora con relieve, pantalla LCD y botón ON. El zoom dura menos de un segundo y conserva las proporciones de la pantalla. Escape lo cancela.
- **Menú:** cuatro opciones, sin mostrar todos los contenidos a la vez.
- **Portafolio:** cuaderno de Notion y los nueve apartados de evidencias.
- **Laboratorio:** cálculos, ejemplos y gráficos. La distribución normal está dentro de un desplegable adicional.
- **Documentos:** hoja de vida, certificado y acceso a Notion.
- **Perfil:** presentación, fotografía y GitHub.

Las teclas PORT, LAB, DOC e INFO permiten entrar directamente a cada módulo. Las teclas numéricas de la portada son parte de la ilustración; los cálculos se realizan en el Laboratorio. Se puede saltar la animación desde el enlace de entrada. La preferencia de movimiento reducido también omite el zoom.

Cada módulo tiene una URL propia: `#panel`, `#evidencias`, `#laboratorio`, `#documentos` y `#perfil`. Las pantallas cambian sin recargar los formularios. Atrás y Adelante del navegador funcionan, y cambiar de sección no borra los datos del laboratorio. `#inicio` vuelve a la calculadora. Se conserva el acceso directo a `#seccion-glosario` y al resto de apartados.

## Contenido pendiente

El ZIP recibido no incluía evidencias en `datos.js`. Por eso esta versión muestra nueve apartados preparados, con estados explícitos de contenido pendiente. No se han inventado trabajos, notas, reflexiones ni enlaces. El enlace actual de Notion se conserva por indicación del autor, aunque su URL menciona Matemáticas. Los dos documentos de Drive también se conservan.

El período se presenta como 2026–2027, según la rúbrica adjunta. Revisa el texto si necesitas otro formato.

## Añadir evidencias

La guía [Cómo subir tus trabajos](GUIA-EVIDENCIAS.md) explica el proceso desde Drive y GitHub, con el ejemplo de ocho PDF de mapas mentales.

Edita `datos.js`. Todas las secciones usan un identificador: `laboratorios`, `mapas-mentales`, `deberes`, `lecciones`, `ensayos`, `examenes`, `dramatizacion`, `glosario`, `otros`.

Ejemplo de estructura, para reemplazar con un trabajo real:

```js
evidencias: [
  {
    seccion: "deberes",
    numero: "01",
    titulo: "Título real del trabajo",
    fecha: "2026-12-11",
    descripcion: "Descripción breve de lo que contiene el documento.",
    url: "https://drive.google.com/file/d/ID_REAL/view",
    reflexion: "Qué aprendí, qué dificultad corregí y cómo lo puedo aplicar."
  }
]
```

No copies `ID_REAL` como enlace final. Usa la URL de cada PDF, no solamente la carpeta de Drive. La búsqueda y el filtro aparecen al añadir el primer registro. El contador cuenta URL HTTPS con formato válido; **no certifica que el documento exista o tenga permisos públicos**. Las URL vacías o no válidas se muestran como pendientes. Un identificador de sección desconocido se agrupa en Otros trabajos.

En `secciones`, completa `reflexion` con una reflexión propia de cada apartado. La sección Dramatización queda preparada para cuando el docente asigne esa actividad. Glosario y Otros trabajos tienen apartados propios.

Los enlaces `#seccion-deberes`, `#seccion-glosario`, etc. abren directamente su apartado. Las evidencias se insertan como texto seguro, sin interpretar HTML del archivo de datos.

## Antes de entregar

1. Compara el número, la numeración y la clasificación de trabajos con el portafolio físico.
2. Incorpora PDF completos, rectos y legibles, con calificación, retroalimentación y correcciones cuando correspondan.
3. Conserva la convención de nombres de la rúbrica: `Sección_N°_Tema_Fecha_Apellido`.
4. Organiza Drive con las mismas secciones y comprueba **cada enlace desde una sesión sin acceso a tu cuenta**.
5. Añade las reflexiones personales; la aplicación no puede redactar como hechos aprendizajes que no se han aportado.
6. Actualiza el enlace de Notion cuando tengas el definitivo.

## Interacción y accesibilidad

- Tema oscuro inicial y alternativa clara. Se recuerda la preferencia.
- Pausa de animaciones y respeto a `prefers-reduced-motion` del sistema.
- Animación de encendido con zoom, entrada de pantallas, curva y barras; desplazamiento nativo dentro de cada apartado.
- Navegación por teclado, enlace para saltar contenido, menú móvil con Escape y foco visible.
- Con JavaScript se muestra solo el módulo elegido. Sin JavaScript, todos los contenidos estáticos permanecen disponibles como una página con enlaces.
- Enlaces principales disponibles sin JavaScript. El índice y los cálculos necesitan JavaScript.
- Tabla textual como alternativa al gráfico de frecuencias.
- Sin CDN, fuentes externas, rastreadores, claves ni backend. Los datos del laboratorio no se transmiten ni se guardan.

## Laboratorio

Acepta hasta 2000 números entre −10¹² y 10¹². Separa con espacios, saltos de línea o punto y coma. El punto y la coma sirven como separador decimal, **no** como separador de observaciones. `1,2` es un dato decimal; `1; 2` son dos datos. No acepta separadores de miles ni notación científica.

La suma usa compensación para reducir errores de coma flotante. Los resultados se muestran con hasta seis decimales; la tabla conserva los valores interpretados. Una edición invalida los resultados anteriores. Si ningún valor se repite, se indica Sin moda; si varios valores comparten la mayor frecuencia mayor que uno, se muestran todas las modas. Esto incluye la convención elegida para series uniformes con repeticiones.

Con más de 30 valores distintos se grafican los 30 más frecuentes, ordenados numéricamente. La tabla conserva todos. El explorador adicional del laboratorio es un modelo matemático ilustrativo de densidad normal con media cero, no un gráfico de calificaciones.

## Archivos

| Archivo | Función |
| --- | --- |
| `index.html` | Estructura, contenido y enlaces de respaldo |
| `styles.css` | Diseño, adaptación, temas y movimiento reducido |
| `datos.js` | Enlaces, secciones y evidencias editables |
| `estadistica.js` | Validación y cálculos puros |
| `app.js` | Navegación, gráfica, archivo y laboratorio |
| `experience.js` | Encendido, transición con zoom y navegación entre pantallas |
| `experience.css` | Calculadora, pantalla del menú y disposición de los módulos |
| `recursos/foto-isaac.png` | Fotografía original proporcionada |
| `tests/` | Pruebas de cálculos, interfaz y accesibilidad automática |

La fotografía original se conserva. Los archivos históricos `qrcode.min.js` y su licencia se conservan del ZIP pero no se cargan: el certificado se abre mediante su enlace directo, sin presentarlo como verificación de autenticidad.

## Comprobar cambios

Para los cálculos, basta Node.js:

```powershell
npm test
```

Para las pruebas en navegador, instala las dependencias de desarrollo y utiliza Microsoft Edge instalado:

```powershell
npm ci
npm run test:browser
```

La prueba levanta su propio servidor local y lo cierra al terminar. Guarda capturas e informe en `../revision-portafolio/validacion-calculadora/`. Incluye encendido, cancelación del zoom, movimiento reducido, navegación por pantallas, conservación de datos, pruebas adaptables y auditoría de accesibilidad. No usa tus sesiones de navegador ni publica datos. Los casos de evidencia de prueba se inyectan solo en la sesión de prueba y nunca modifican `datos.js`. Una auditoría automática de accesibilidad no sustituye una revisión humana completa.

## Publicar en el repositorio existente

Repositorio: [ISAACJC120/portafolio-estadistica](https://github.com/ISAACJC120/portafolio-estadistica). Sitio: [Portafolio de Estadística](https://isaacjc120.github.io/portafolio-estadistica/).

Los archivos web y `recursos/` se encuentran en la raíz, junto con `.nojekyll`. Con Pages configurado desde `main` y `/(root)`, cada commit en esa rama actualiza el sitio. Para añadir trabajos basta editar `datos.js` y guardar con **Commit changes**. Conserva el historial; no uses force push. No subas `node_modules/`, capturas de prueba o el ZIP.

## Referencias de diseño

- [Seeing Theory](https://github.com/seeingtheory/Seeing-Theory): exploración visual de conceptos estadísticos.
- [Brittany Chiang v4](https://github.com/bchiang7/v4): referencia de jerarquía y navegación de un portafolio oscuro.
- [Discusión en r/webdev](https://www.reddit.com/r/webdev/comments/1f1ltsx/): comentarios sobre movimiento, tiempos de interacción y experiencia móvil.

Son referencias conceptuales: no se ha copiado código, marca ni material gráfico de esos proyectos. El código estadístico parte del archivo ya incluido en el portafolio original.
