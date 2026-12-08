FROM node:22-alpine

WORKDIR /app

# Спочатку лише файли залежностей: цей шар кешується і не перезбирається,
# поки package.json / package-lock.json не змінились
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# Потім код і специфікація (Swagger UI читає openapi.yaml під час запуску)
COPY src ./src
COPY openapi.yaml ./

ENV NODE_ENV=production
# Сервер не працює від root
USER node

EXPOSE 8080
CMD ["node", "src/server.js"]
