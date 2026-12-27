# Notas y Análisis

Desde esta carpeta, usa Node 22, ejecuta `npm ci` y luego `npm run dev`.
Abre `http://localhost:4321/notas/` para previsualizar también los borradores.

## Preparar y publicar una nota

Consulta la [plantilla del prompt](PROMPT_ARTICULO.md), la [guía editorial](GUIA_EDITORIAL.md) y las [instrucciones para la IA](AGENTS.md).

1. Crea una carpeta como `src/posts/vanguard-vs-ishares/`. Usa minúsculas sin acentos, números y guiones. El nombre determina la URL y `en` está reservado.
2. Copia únicamente `es.mdx` y `cover.svg` de `src/posts/plantilla/`. Mantén `draft: true`. Actualiza el título, el resumen, la fecha (AAAA-MM-DD), la portada y su texto alternativo.
3. Guarda las imágenes junto al MDX. Usa `cover: ./portada.webp` para la cabecera y `![Descripción](./grafico.png)` para el cuerpo. Ambos idiomas pueden compartir los archivos.
4. Empieza los apartados con `##`. El índice aparece a partir de tres apartados de ese nivel. El título, la firma y el tiempo de lectura se añaden automáticamente.
5. Solo tras la aprobación explícita de David del texto en castellano, crea `en.mdx` a partir de la versión aprobada, con `draft: true`. Comprueba ambas versiones en desarrollo.
6. Con autorización expresa de publicación, cambia a `draft: false` las versiones autorizadas. La fecha ordena las notas, incluso si es futura. Los borradores siguen siendo visibles para quienes tengan acceso al repositorio.
7. Ejecuta `npm run build` y `npm run preview` para comprobar el resultado público. Si todo son borradores, Astro avisa de que la colección está vacía. Es normal.
8. Con autorización, incorpora la carpeta de la nota a Git. El siguiente despliegue de la imagen Docker generará las páginas en `/notas/vanguard-vs-ishares/` y `/notas/en/vanguard-vs-ishares/`.

El selector de idioma lleva a la lista si falta la traducción. MDX permite importar componentes Astro con scripts para añadir interactividad. Revisa los cambios antes de incorporarlos porque MDX puede ejecutar código durante la compilación.

`npm test` comprueba la publicación de una nota, su traducción y la retirada de ambas versiones en un directorio temporal.
