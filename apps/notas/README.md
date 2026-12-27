# Notas y Análisis

Desde esta carpeta, usa Node 22, ejecuta `npm ci` y luego `npm run dev`.
Abre `http://localhost:4321/notas/` para previsualizar también los borradores.

## Publicar una nota

1. Duplica `src/posts/plantilla/` con un nombre como `vanguard-vs-ishares`. Usa minúsculas sin acentos, números y guiones. El nombre determina la URL y `en` está reservado.
2. Edita `es.mdx` y traduce el contenido en `en.mdx`. Puedes añadir la traducción más adelante. Conserva las claves de la cabecera y cambia el título, el resumen, la fecha (AAAA-MM-DD), la portada y su texto alternativo.
3. Guarda las imágenes junto al MDX. Usa `cover: ./portada.webp` para la cabecera y `![Descripción](./grafico.png)` para el cuerpo. Ambos idiomas pueden compartir los archivos.
4. Empieza los apartados con `##`. El índice aparece a partir de tres apartados de ese nivel. El título, la firma y el tiempo de lectura se añaden automáticamente.
5. Cambia a `draft: false` cada versión lista para publicar. La fecha ordena las notas, incluso si es futura. Los borradores siguen siendo visibles para quienes tengan acceso al repositorio.
6. Ejecuta `npm run build` y `npm run preview` para comprobar el resultado público. Si todo son borradores, Astro avisa de que la colección está vacía. Es normal.
7. Incluye la carpeta de la nota en Git. El siguiente despliegue de la imagen Docker generará las páginas en `/notas/vanguard-vs-ishares/` y `/notas/en/vanguard-vs-ishares/`.

El selector de idioma lleva a la lista si falta la traducción. MDX permite importar componentes Astro con scripts para añadir interactividad. Revisa los cambios antes de incorporarlos porque MDX puede ejecutar código durante la compilación.

`npm test` comprueba la publicación de una nota, su traducción y la retirada de ambas versiones en un directorio temporal.
