# Cómo publicar ocho mapas mentales

1. Abre [Subir evidencias · Mapas mentales](https://isaacjc120.github.io/portafolio-estadistica/editor.html?seccion=mapas-mentales). También puedes entrar por **Portafolio → Subir evidencias** y elegir el apartado.
2. Selecciona los ocho PDF juntos o arrástralos. Usa **Ver PDF** para comprobar cada uno. El editor los ordena por nombre y propone títulos y números. Corrige los datos para que coincidan con el portafolio físico.
3. Completa la fecha, la descripción y tu reflexión. En **Enlace de Drive** puedes pegar el enlace individual del mismo PDF. Para la rúbrica, conviene hacerlo en los ocho. El editor no copia archivos a Drive automáticamente.
4. Si solo tienes el enlace, pulsa **Añadir enlace de Drive**. Usa el enlace individual, evita enlaces a carpetas. Comprueba en una ventana privada que el archivo se abre sin solicitar acceso. [Ayuda sobre compartir archivos](https://support.google.com/drive/answer/2494822?hl=es).
5. Completa la reflexión general del apartado. Puedes cambiar de sección y preparar otros trabajos en la misma sesión. Los cambios sin publicar se pierden si cierras o recargas la página.
6. Autoriza la subida como se explica abajo. Revisa la casilla de publicación y pulsa **Publicar evidencias** una sola vez. El cambio se guarda en la rama principal. Cuando finalice [GitHub Pages](https://github.com/ISAACJC120/portafolio-estadistica/actions), abre [Mapas mentales](https://isaacjc120.github.io/portafolio-estadistica/#seccion-mapas-mentales).
7. Los trabajos ya publicados se pueden editar desde su apartado en el editor. Al añadir un enlace de Drive a una tarjeta que ya tiene PDF se conserva una única evidencia.

## Autorización del autor

GitHub Pages sirve archivos estáticos. El editor usa la API de GitHub para guardar los PDF y actualizar el índice. La sesión de github.com por sí sola no concede escritura a este sitio.

- Entra en [GitHub → Fine-grained personal access tokens](https://github.com/settings/personal-access-tokens/new) con la cuenta propietaria.
- Elige una caducidad breve y **Only select repositories → portafolio-estadistica**. En **Repository permissions → Contents** selecciona **Read and write**. No hace falta dar acceso al resto de la cuenta.
- Este permiso permite cambiar el contenido del repositorio. Pega el token solo en el campo de autorización del [editor oficial](https://isaacjc120.github.io/portafolio-estadistica/editor.html). El formulario lo usa para ese envío y no lo guarda en el navegador ni en el repositorio. No lo compartas en el chat, en capturas o en tus archivos. Puedes revocarlo al terminar.
- Si el índice cambió mientras editabas, el editor evita sobrescribirlo. Revisa lo publicado y vuelve a abrir el formulario con la nueva versión.

## Antes de entregar

Comprueba que cada PDF esté completo, recto y legible, con calificación y correcciones cuando correspondan. Conserva el orden de tu portafolio físico. La convención de nombres es `Sección_N°_Tema_Fecha_Apellido.pdf`. El editor genera el nombre con los datos de cada registro. Completa la fecha para que no aparezca `SinFecha`. El máximo de este formulario es de 20 MB por archivo y 60 MB por envío. Para lotes mayores, divide los archivos en dos o más envíos.

Los documentos y textos publicados son públicos, también en el historial del repositorio. Revisa cada página antes de publicar. El laboratorio interactivo es independiente del apartado de informes de Laboratorios.
