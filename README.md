# Fiesta Hulk de Tomás Ignacio

Abre `dist/index.html` en tu navegador. La invitación presenta a Tomás vestido de Hulk en la portada, una segunda escena en la ciudad, cuenta regresiva, dedicatoria, calendario, ubicación, datos de Tomás, lista de deseos y confirmación de asistencia.

## Completar los datos

Usa el editor local generado con `python build.py --editor editar-invitacion.html`, o edita `evento.json` y ejecuta `python build.py` desde esta carpeta. Python requiere la zona horaria `America/Santiago`. Si tu instalación en Windows no incluye zonas horarias, instala `tzdata` con `python -m pip install tzdata`.

- `start_time` y `end_time` usan formato de 24 horas, por ejemplo `15:00`. Si el horario está por definir, la invitación cuenta hasta el comienzo del día de la fiesta y guarda la fecha como evento de día completo.
- Escribe la dirección en `address`. La página genera un enlace de Google Maps a partir del texto. Puedes proporcionar el enlace exacto en `maps_url`.
- Completa `height_cm` y `shoe_size`. Cambia las sugerencias de regalo en `gifts`.
- La portada usa la imagen facilitada por la familia, ampliada de 1024 × 1536 a 1280 × 1920 px. La ilustración de Hulk de la ciudad es de [PNGimg](https://pngimg.com/image/63442), [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/), convertida a WebP sin pérdida.

- Los recortes transparentes de Tomás en el anuncio de los 4 años y en la despedida parten de las imágenes facilitadas por la familia.

## Conectar confirmaciones a Google Drive

1. Si ya tienes un Google Form enlazado a una hoja de respuestas, ve al paso 4.
2. Desde tu cuenta, crea un proyecto en [Google Apps Script](https://script.google.com/). Pega `crear-formulario-drive.gs`, ejecuta `crearFormularioCumpleanos` y autoriza el acceso. Crea el formulario y su hoja de respuestas en tu Drive.
3. Abre el enlace de edición del registro de ejecución. Publica el formulario y revisa su acceso para que los invitados puedan responder. La hoja de respuestas se mantiene en tu Drive.
4. Pega el enlace largo para responder, terminado en `/viewform`, en `google_form_url` de `evento.json`. Ejecuta `python build.py`. La invitación mostrará el formulario de Google con los campos de nombres, apellidos, asistencia y acompañantes.
5. Antes de compartir la invitación, envía una respuesta de prueba desde el enlace de invitados y comprueba que llegó a la hoja.

## Música y publicación

El botón de música reproduce y pausa el audio del video facilitado por la familia. La pista está en `assets/musica.mp3` y queda incorporada al generar el HTML. Se reproduce al tocar el botón y vuelve al inicio al terminar. Para reemplazarla, cambia `assets/musica.mp3` y ejecuta `python build.py`. Publica `dist/` si quieres distribuir la invitación como página web.

Código en HTML, CSS, JavaScript y Python. Licencia de la tipografía en `assets/licencia-fuente.txt`.

## Publicar en GitHub Pages

1. Sube los archivos a la rama `main` de tu repositorio. Incluye la carpeta `.github`.
2. En **Settings → Pages**, selecciona **GitHub Actions** como origen.
3. En **Actions**, ejecuta **Publicar invitación en GitHub Pages** si la primera publicación no arrancó por sí sola. En esa ejecución aparece el enlace publicado.
4. Para cambiar fecha, dirección o lista de deseos, edita `evento.json` en `main`. El sitio se vuelve a generar al guardar el cambio.

La portada está configurada como vista previa para el enlace. En GitHub Pages la invitación y su contenido se comparten con la audiencia que tenga acceso al sitio. El archivo `evento.json` queda en el repositorio y la página renderizada muestra los datos de la fiesta.
