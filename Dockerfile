# syntax=docker/dockerfile:1
# --- Build ---
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .

# Surcharges optionnelles des valeurs du .env (docker build --build-arg ...).
ARG DISCOGS_BASE_URL
ARG DISCOGS_COLLECTIONS

# Le token Discogs passe par un secret BuildKit (ou par .env.local) : il n'est
# ni gardé dans les couches de l'image, ni copié dans l'image finale.
#   docker build --secret id=discogs_token,env=DISCOGS_TOKEN ...
# Les build args vides sont retirés pour ne pas écraser les valeurs du .env
RUN --mount=type=secret,id=discogs_token,env=DISCOGS_TOKEN \
    for v in DISCOGS_BASE_URL DISCOGS_COLLECTIONS; do \
      eval "[ -z \"\$$v\" ] && unset $v"; \
    done; \
    npm run build

# --- Runtime ---
# Tag "stable" maintenu + mise à jour des paquets Alpine (correctifs de sécurité).
FROM nginx:stable-alpine
RUN apk upgrade --no-cache
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
