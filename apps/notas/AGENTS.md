# Trabajo editorial en Notas y Análisis

Al crear o revisar artículos, lee la [guía editorial](GUIA_EDITORIAL.md) y el [README](README.md). Usa la [plantilla de encargo](PROMPT_ARTICULO.md) como referencia. Aprovecha los datos que ya haya dado David.

1. Trabaja primero en castellano. Para una nota nueva crea solo `src/posts/<slug>/es.mdx` y los recursos necesarios. Copia únicamente la plantilla española y las imágenes que vayas a utilizar. Escribe explícitamente `draft: true`, ya que omitirlo permite publicar.
2. Presenta el borrador y aplica las correcciones en castellano. Espera la aprobación explícita de David de la última versión. Hasta entonces no generes contenido en inglés ni crees o copies `en.mdx`.
3. Tras el visto bueno, traduce la versión aprobada a `en.mdx` con `draft: true`. Conserva `es.mdx` intacto. Si cambia el original, avisa del posible desfase y espera el visto bueno a la revisión antes de sincronizar el inglés.
4. La aprobación editorial permite traducir. Para cambiar a `draft: false` hace falta autorización expresa de publicación. Para commit, push, PR y despliegue sigue las autorizaciones explícitas del usuario. Mantén el estado de otras versiones y artículos.
5. Para cambios de contenido, ejecuta `npm test` y `npm run build` desde esta carpeta. Verifica los borradores con `npm run dev`, incluidos recursos, tablas, enlaces, móvil, escritorio, ambos temas y, cuando proceda, el selector de idioma. Informa de cualquier comprobación pendiente.

En un encargo editorial limita los cambios al artículo y sus recursos. No cambies el diseño ni otras notas salvo que se solicite.
