# Cómo subir tus trabajos

Los PDF se guardan en Google Drive. El archivo `datos.js` de GitHub contiene el título, el apartado y el enlace de cada trabajo. La página crea automáticamente una tarjeta por registro. Subir algo a Drive o a Notion no lo añade automáticamente a la página.

## Ejemplo: tienes ocho PDF de mapas mentales

1. En Drive, crea una carpeta **Mapas mentales** dentro de tu portafolio. Sube los ocho PDF por separado, completos y legibles.
2. Nómbralos siguiendo la rúbrica: `Sección_N°_Tema_Fecha_Apellido.pdf`. Por ejemplo, usando el tema y la fecha reales de cada trabajo: `MapasMentales_01_Tema_Fecha_Chavez.pdf`. Mantén la misma numeración que en tu portafolio físico, del 01 al 08.
3. En **Compartir → Acceso general**, selecciona **Cualquier persona con el enlace → Lector**. Puedes compartir esa carpeta y los archivos heredarán sus permisos; revisa que los ocho se puedan abrir. Copia el enlace de **cada PDF**, no solo el enlace de la carpeta. [Ayuda de Google Drive](https://support.google.com/drive/answer/2494822?hl=es).
4. Abre [datos.js en GitHub](https://github.com/ISAACJC120/portafolio-estadistica/blob/main/datos.js), pulsa el lápiz **Edit this file** y busca `evidencias: []` al final.
5. Sustituye los corchetes vacíos por tus registros. Cada PDF lleva `seccion: "mapas-mentales"`, un número distinto y su propio enlace. Este ejemplo muestra dos registros; repite la estructura hasta tener ocho y reemplaza los textos y enlaces por los reales:

```js
evidencias: [
  {
    seccion: "mapas-mentales",
    numero: "01",
    titulo: "Título real del primer mapa mental",
    descripcion: "Describe brevemente el contenido de este PDF.",
    url: "https://drive.google.com/file/d/ID_REAL_DEL_PRIMER_PDF/view",
    reflexion: "Escribe qué aprendiste y qué mejorarías de este trabajo."
  },
  {
    seccion: "mapas-mentales",
    numero: "02",
    titulo: "Título real del segundo mapa mental",
    descripcion: "Describe brevemente el contenido de este PDF.",
    url: "https://drive.google.com/file/d/ID_REAL_DEL_SEGUNDO_PDF/view",
    reflexion: "Escribe tu reflexión sobre este segundo trabajo."
  }
]
```

6. Pulsa **Commit changes**, escribe una descripción como `Añadir ocho mapas mentales` y guarda en `main`. Si GitHub ofrece una rama nueva, para este cambio directo en tu propio repositorio elige guardar en `main`.
7. Espera a que termine **pages build and deployment** en [Actions](https://github.com/ISAACJC120/portafolio-estadistica/actions). Abre [Portafolio → Mapas mentales](https://isaacjc120.github.io/portafolio-estadistica/#seccion-mapas-mentales): aparecerán las ocho tarjetas.
8. Prueba cada enlace en una ventana privada sin iniciar sesión en Google. Si pide acceso, corrige los permisos en Drive.

Los enlaces del ejemplo no son documentos reales: pega los que te da Drive. Conserva las comillas y separa cada objeto con una coma: `}, {`. Si ya hay trabajos en `evidencias`, añade los nuevos dentro de la lista existente sin borrar los anteriores. No crees una segunda propiedad `evidencias`.

Puedes añadir `fecha: "AAAA-MM-DD"` a cada registro usando su fecha real, por ejemplo el formato `2026-12-11`. La fecha es opcional. El número debe ir entre comillas para conservar el cero inicial.

## Qué valor usar para cada apartado

Todos los trabajos se añaden a la misma lista `evidencias`; el campo `seccion` decide dónde aparecen.

| Apartado | Valor de `seccion` |
| --- | --- |
| Laboratorios | `laboratorios` |
| Mapas mentales | `mapas-mentales` |
| Deberes | `deberes` |
| Lecciones grupales | `lecciones` |
| Ensayos | `ensayos` |
| Exámenes escritos | `examenes` |
| Dramatización | `dramatizacion` |
| Glosario | `glosario` |
| Otros trabajos | `otros` |

Los PDF de laboratorios van en **Portafolio → Laboratorios**. El módulo **Laboratorio** del menú es la herramienta interactiva de cálculos y gráficos.

En la lista `secciones` al principio de `datos.js`, cada apartado tiene su propia `reflexion: ""`. Completa esa reflexión general con lo que aprendiste en el conjunto de trabajos. Es independiente de la reflexión de cada PDF.

## Notion, hoja de vida y certificado

En el mismo archivo `datos.js`, modifica estas propiedades para reemplazar sus enlaces:

| Documento | Propiedad |
| --- | --- |
| Cuaderno de Notion | `notionUrl` |
| Hoja de vida | `hojaDeVidaUrl` |
| Certificado actual | `certificadoUrl` |

Esta versión muestra una tarjeta de certificado. Cambiar `certificadoUrl` reemplaza su enlace; para añadir varios certificados con sus propios títulos habría que ampliar ese módulo. El nombre y los datos visibles del certificado y del perfil se editan en `index.html`.

## Comprobación antes de entregar

- Mismo número y clasificación de evidencias que el portafolio físico.
- PDF completos y legibles, con calificación y correcciones cuando correspondan.
- Cada tarjeta abre su propio PDF y funciona sin solicitar acceso.
- Reflexiones personales completadas por apartado y por trabajo cuando sea pertinente.

El contador de la página cuenta enlaces con formato válido; no comprueba por sí solo los permisos ni el contenido de los documentos.
