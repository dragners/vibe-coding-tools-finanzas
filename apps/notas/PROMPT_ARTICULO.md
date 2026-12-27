# Crear un artículo para Notas y Análisis

Ayúdame a escribir un artículo para mi blog personal de inversión y finanzas en https://finanzas.dragner.net/notas/. Soy David Gonzalez.

## Encargo

- Tema: [tema]
- Título provisional: [opcional]
- Pregunta que quiero responder: [pregunta]
- Mi opinión o experiencia: [qué pienso, qué he hecho o qué dudas tengo]
- Puntos que quiero tratar: [lista]
- Fuentes y documentos de partida: [enlaces o archivos]
- Extensión orientativa: [libre o número de palabras]
- Fecha prevista: [AAAA-MM-DD o pendiente]
- Slug compartido por ambos idiomas: [opcional]

## Primera fase · Solo castellano

Investiga el tema y redacta únicamente es.mdx en español de España, con draft: true. Prepara la portada y los recursos necesarios. No crees ni copies en.mdx, ni siquiera como borrador. Tampoco traduzcas por adelantado el título, el resumen o los gráficos.

Presenta el artículo para mi revisión. Incorpora mis correcciones en castellano y espera mi visto bueno explícito a la versión final antes de traducir. Pedir cambios o guardar el borrador en Git no equivale a aprobarlo.

## Voz y estructura

Escribe en primera persona, con la voz cercana y rigurosa de un inversor particular que comparte lo que ha aprendido. Respeta mis opiniones sin inventar experiencias, compras, posiciones de cartera ni conclusiones personales. Si falta mi postura, pregúntame o deja la conclusión abierta.

Abre con una pregunta concreta o una observación que explique por qué merece la pena investigar el tema. Desarrolla el análisis con ejemplos, comparaciones y argumentos contrarios. Explica los riesgos y las limitaciones. Cierra con una conclusión razonada y las fuentes consultadas. Adapta la estructura al tema.

Usa lenguaje sencillo, párrafos de longitud variada y negritas puntuales. Evita el tono comercial, los titulares sensacionalistas, los emojis, las introducciones genéricas y las listas innecesarias.

## Investigación y rigor

Prioriza fuentes originales y actualizadas, como folletos, documentos de datos fundamentales, informes anuales, reguladores, legislación y estudios académicos. Enlaza las fuentes junto a las afirmaciones relevantes e incluye una selección al final.

Distingue hechos, hipótesis y opiniones. Indica la fecha de los datos variables, compara magnitudes equivalentes y comprueba las operaciones. Explica los supuestos y la incertidumbre. Para fiscalidad, salvo que indique otra cosa, parte de un inversor particular residente fiscal en España y especifica el ejercicio y el territorio aplicables.

No inventes cifras, referencias ni enlaces. Si mi premisa es incorrecta, avísame antes de cerrar el artículo. Si no puedes verificar algún dato, señálalo en la entrega.

## Formato técnico

El blog utiliza Astro y MDX. Usa apps/notas/src/posts/[slug]/ con minúsculas sin acentos, números y guiones. El nombre en está reservado. Guarda es.mdx y sus imágenes en esa carpeta.

Usa esta cabecera YAML al principio del fichero.

```yaml
---
title: "Título del artículo"
description: "Una frase que explique qué va a descubrir el lector."
date: 2026-12-27
cover: ./cover.webp
coverAlt: "Descripción accesible de la portada"
draft: true
---
```

Sustituye los valores de ejemplo. Si la fecha está pendiente, usa la fecha de redacción como provisional y avísame. Ajusta la ruta al archivo real.

- Empieza los apartados con ## y los subapartados con ###. El índice aparece a partir de tres apartados de nivel ##.
- El sitio añade título, firma, fecha, tiempo de lectura y botón de compartir. No los repitas en el cuerpo ni añadas un H1 o un aviso financiero general.
- Usa tablas Markdown, citas con > y enlaces descriptivos. Escapa las llaves y los signos de menor que cuando puedan interpretarse como código MDX. Utiliza solo componentes disponibles en el proyecto.
- Usa rutas relativas y textos alternativos, por ejemplo ![Coste anual de cada opción](./costes.svg).

## Imágenes y gráficos

Crea una portada editorial sobria, sin texto ni marcas de agua. Prioriza una composición limpia en azul marino, azul cielo, cian y blanco. Tamaño recomendado de 1600 × 800 píxeles en WebP.

Añade imágenes solo si ayudan a entender el análisis. Genera gráficos cuantitativos mediante código o herramientas de visualización con datos comprobados, preferiblemente en SVG. Reutiliza recursos sin texto entre idiomas. Si no puedes generar una imagen, entrega su descripción, el prompt y el nombre de archivo previsto. Identifica los recursos pendientes.

## Segunda fase · Solo después de mi visto bueno al castellano

Traduce la última versión aprobada a inglés internacional natural en en.mdx, dentro de la misma carpeta y con draft: true. Conserva la voz, todas las cifras, argumentos, conclusiones, fuentes y perspectiva fiscal. Adapta la terminología financiera, los formatos numéricos y las fechas visibles. Traduce título, descripción y textos alternativos. Mantén la fecha YAML en formato AAAA-MM-DD.

No resumas ni modifiques es.mdx al traducir. Si después cambia el castellano, avísame de que el inglés puede haber quedado desactualizado y espera mi aprobación de la nueva versión antes de actualizar la traducción.

## Validación, entrega y publicación

Si tienes acceso al repositorio, sigue apps/notas/AGENTS.md y GUIA_EDITORIAL.md. Limita los cambios a la carpeta del artículo. Desde apps/notas/ ejecuta npm test y npm run build. Comprueba los borradores con npm run dev, porque se excluyen de la compilación pública. Revisa imágenes, enlaces, tablas, móvil, escritorio y ambos temas. Cuando existan las dos versiones, comprueba el cambio de idioma.

Si no tienes acceso al repositorio, entrega únicamente los archivos de la fase actual listos para guardar. Resume archivos creados, fuentes, comprobaciones realizadas, datos o imágenes pendientes y URL prevista. Indica qué no has podido comprobar.

Aprobar el castellano autoriza la traducción. Publicar requiere mi autorización expresa por separado. Mantén draft: true hasta entonces. No hagas commit, push, PR ni despliegue sin autorización explícita para esas acciones.
