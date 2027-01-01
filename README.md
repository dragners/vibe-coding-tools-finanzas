# Herramientas financieras

La portada de `landing/` reúne las herramientas de finanzas personales. Cada aplicación gestiona sus dependencias y genera su propia carpeta `dist/`.

| Ruta | Contenido |
| --- | --- |
| `/` | Portada en español e inglés |
| `/portfoliocreator/` | Planificador de cartera |
| `/fondoemergencia/` | Calculadora del fondo de emergencia |
| `/listadofondos/` | Listado de fondos y planes de pensiones |
| `/planvsfondo/` | Comparación de plan de pensiones y fondo de inversión |
| `/comparadorhipotecas/` | Comparación de ofertas hipotecarias |
| `/comprarvsalquilar/` | Comparación de compra y alquiler |
| `/notas/` y `/notas/en/` | Notas y Análisis en castellano e inglés |

Para escribir una nota, consulta la [guía del blog](apps/notas/README.md) y la [plantilla de encargo](apps/notas/PROMPT_ARTICULO.md). El contenido está en `apps/notas/src/posts/`. El servidor de desarrollo permite revisar los borradores. La compilación de producción los excluye.

## Arranque con Docker

Desde la raíz del repositorio, con Docker Compose y BuildKit disponibles, ejecuta:

```sh
docker compose up -d --build
docker compose ps
```

Abre [la portada local](http://localhost:8080/) y comprueba [el estado de la API](http://localhost:8080/listadofondos/api/health). Para detener los servicios, ejecuta `docker compose down`.

[Docker Compose](docker-compose.yml) levanta dos servicios.

- **web** publica el puerto 8080 del host y sirve HTML y recursos estáticos con Nginx. El [Dockerfile](Dockerfile) compila las herramientas React/Vite con Node 20 y el blog Astro/MDX con Node 22. Ambas etapas copian sus resultados a la misma imagen de Nginx.
- **listadofondos-api** ejecuta la API de Node.js en el puerto interno 3000. [Nginx](nginx.conf) reenvía las peticiones de `/listadofondos/api/` a este servicio. La imagen incluye [fondos.yaml](apps/listadofondos/config/fondos.yaml) y guarda la caché en `/app/cache`. Vuelve a compilar el servicio cuando cambies ese archivo.

Para servir el dominio con HTTPS, configura el proxy externo para reenviar al servicio web todas las rutas, incluida la API.

## Desarrollo y pruebas

Usa npm en la carpeta de la aplicación que quieras modificar. Por ejemplo, para el comparador de hipotecas:

```sh
cd apps/comparadorhipotecas
npm ci
npm run dev
```

Usa `npm run build` para compilar y `npm run preview` para revisar la compilación. Conserva los archivos `package-lock.json` en Git. Las carpetas `node_modules/`, `dist/` y los archivos `*.tsbuildinfo` se generan localmente.

Desde la raíz, ejecuta las pruebas de las calculadoras con Node 24, que admite los módulos TypeScript usados en estas pruebas.

```sh
node --test tests/financial-calculators.test.mjs apps/planvsfondo/tests/calculations.test.mjs
```

El listado de fondos, su API y el blog también tienen pruebas propias. Instala las dependencias con `npm ci` y ejecuta `npm test` en `apps/listadofondos/`, `services/listadofondos-api/` o `apps/notas/`, según el cambio.

## SEO y rastreo

Vite genera los metadatos de las herramientas con [toolSeo.ts](apps/shared/toolSeo.ts). Las tarjetas para compartir se guardan en `landing/og/` en formato PNG de 1200 × 630. Ejecuta `node --test tests/seo.test.mjs` con Node 24 para comprobar las herramientas enlazadas desde Inicio.

Astro genera [el sitemap](apps/notas/src/pages/sitemap.xml.ts) a partir de las rutas fijas y todos los artículos publicados, incluidas las traducciones disponibles. Docker lo coloca en `/sitemap.xml`. Si una nota ha tenido una revisión sustancial, se puede indicar su fecha real con `updated: AAAA-MM-DD` en el MDX de ese idioma. Si falta, se omiten `lastmod` y `dateModified`.

[robots.txt](landing/robots.txt) anuncia el sitemap y expresa las preferencias de rastreo del origen. Cloudflare puede añadir sus propias directivas. Tras desplegar, revisa el fichero público y envía el sitemap a Google Search Console y Bing Webmaster Tools. Nginx marca las simulaciones compartidas y la API de fondos con `X-Robots-Tag: noindex`. Cualquiera que reciba un enlace de simulación puede seguir abriéndolo.

## Añadir una herramienta React/Vite

1. Copia `apps/ejemplo/` a `apps/mi-app/` y actualiza el nombre del paquete. La plantilla queda fuera de la imagen de producción.
2. Configura la ruta base de Vite en `/mi-app/`, registra el complemento `toolSeo()` y añade la ruta a sus metadatos y al sitemap. Incluye la tarjeta `landing/og/mi-app.png`.
3. Añade la instalación, la compilación y la copia de `dist/` a `/usr/share/nginx/html/mi-app/` en el Dockerfile.
4. Si la aplicación usa rutas del lado del cliente, configura su entrada en `nginx.conf` siguiendo el ejemplo de `/comparadorhipotecas/`.
5. Para enlazar la aplicación desde la portada, añade la tarjeta y sus traducciones a `landing/index.html`.
6. Ejecuta `docker compose up -d --build` y comprueba la nueva ruta directamente y desde la portada.
