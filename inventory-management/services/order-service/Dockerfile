FROM node:20-alpine

RUN apk update && apk upgrade --no-cache

WORKDIR /app
ENV NODE_ENV=production

COPY package*.json ./
RUN npm ci --omit=dev

COPY shared ./shared
COPY services/order-service/package*.json ./services/order-service/
WORKDIR /app/services/order-service
RUN npm ci --omit=dev

COPY services/order-service ./

EXPOSE 3004
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack

CMD ["node", "src/app.js"]
