FROM node:22-alpine AS notes
WORKDIR /build
ENV ASTRO_TELEMETRY_DISABLED=1
COPY apps/notas/package*.json ./
RUN --mount=type=cache,target=/root/.npm npm ci
COPY apps/notas/ ./
RUN npm run build && mv dist/sitemap.xml /build/sitemap.xml

# --- Builder de herramientas ---
FROM node:20-alpine AS builder
WORKDIR /build

# Instala deps por app (mejor caché)
COPY apps/planvsfondo/package.json apps/planvsfondo/package-lock.json* ./apps/planvsfondo/
COPY apps/comparadorhipotecas/package.json apps/comparadorhipotecas/package-lock.json* ./apps/comparadorhipotecas/
COPY apps/listadofondos/package.json apps/listadofondos/package-lock.json* ./apps/listadofondos/
COPY apps/portfoliocreator/package.json apps/portfoliocreator/package-lock.json* ./apps/portfoliocreator/
COPY apps/comprarvsalquilar/package.json apps/comprarvsalquilar/package-lock.json* ./apps/comprarvsalquilar/
COPY apps/fondoemergencia/package.json apps/fondoemergencia/package-lock.json* ./apps/fondoemergencia/
RUN --mount=type=cache,target=/root/.npm \
    (cd apps/planvsfondo && npm ci) && \
    (cd apps/comparadorhipotecas && npm ci) && \
    (cd apps/listadofondos && npm ci) && \
    (cd apps/portfoliocreator && npm ci) && \
    (cd apps/comprarvsalquilar && npm ci) && \
    (cd apps/fondoemergencia && npm ci)

# Copia fuentes y build
COPY apps/shared/ ./apps/shared/
COPY apps/planvsfondo/ ./apps/planvsfondo/
COPY apps/comparadorhipotecas/ ./apps/comparadorhipotecas/
COPY apps/listadofondos/ ./apps/listadofondos/
COPY apps/portfoliocreator/ ./apps/portfoliocreator/
COPY apps/comprarvsalquilar/ ./apps/comprarvsalquilar/
COPY apps/fondoemergencia/ ./apps/fondoemergencia/
RUN --mount=type=cache,target=/root/.npm \
    (cd apps/planvsfondo && npm run build) && \
    (cd apps/comparadorhipotecas && npm run build) && \
    (cd apps/listadofondos && npm run build) && \
    (cd apps/portfoliocreator && npm run build) && \
    (cd apps/comprarvsalquilar && npm run build) && \
    (cd apps/fondoemergencia && npm run build)

# --- Runtime: Nginx sirviendo landing + apps ---
FROM nginx:alpine AS runtime
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Landing en la raíz
COPY landing/ /usr/share/nginx/html/
COPY --from=notes /build/sitemap.xml /usr/share/nginx/html/sitemap.xml

COPY --from=notes /build/dist/ /usr/share/nginx/html/notas/

# Copia los dist de cada app a su subcarpeta
COPY --from=builder /build/apps/planvsfondo/dist/ /usr/share/nginx/html/planvsfondo/
COPY --from=builder /build/apps/comparadorhipotecas/dist/ /usr/share/nginx/html/comparadorhipotecas/
COPY --from=builder /build/apps/listadofondos/dist/ /usr/share/nginx/html/listadofondos/
COPY --from=builder /build/apps/portfoliocreator/dist/ /usr/share/nginx/html/portfoliocreator/
COPY --from=builder /build/apps/comprarvsalquilar/dist/ /usr/share/nginx/html/comprarvsalquilar/
COPY --from=builder /build/apps/fondoemergencia/dist/ /usr/share/nginx/html/fondoemergencia/

RUN chmod -R 755 /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
