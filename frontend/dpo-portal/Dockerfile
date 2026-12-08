# --- build -------------------------------------------------------------------
FROM --platform=$BUILDPLATFORM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci --legacy-peer-deps --no-audit --no-fund
COPY . .
ENV CI=false GENERATE_SOURCEMAP=false NODE_OPTIONS=--max-old-space-size=4096
# Empty = same-origin requests, proxied by nginx to the API container.
ARG REACT_APP_API_URL=
ENV REACT_APP_API_URL=$REACT_APP_API_URL
RUN npm run build

# --- serve -------------------------------------------------------------------
FROM nginx:1.27-alpine
RUN apk upgrade --no-cache
ENV API_UPSTREAM=http://api:8000
COPY --from=builder /app/build /usr/share/nginx/html
COPY nginx.conf /etc/nginx/templates/default.conf.template
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s CMD wget -qO- http://127.0.0.1:3000/ >/dev/null || exit 1
