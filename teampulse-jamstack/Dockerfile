# syntax=docker/dockerfile:1
# Builds the TeamPulse frontend (static SPA) and serves it with nginx.
#
#   docker build \
#     --build-arg VITE_API_BASE_URL=https://api.example.com \
#     --build-arg VITE_WS_URL=wss://api.example.com/ws \
#     -t teampulse-frontend .
#   docker run --rm -p 8080:80 teampulse-frontend
#
# VITE_* values are baked into the JS bundle (and the CSP) at build time.

FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY backend/package.json backend/
COPY frontend/package.json frontend/
RUN npm ci
COPY frontend frontend
ARG VITE_API_BASE_URL
ARG VITE_WS_URL
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL \
    VITE_WS_URL=$VITE_WS_URL
RUN npm run build -w frontend

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/frontend/dist /usr/share/nginx/html
EXPOSE 80
