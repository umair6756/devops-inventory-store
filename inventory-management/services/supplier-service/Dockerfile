FROM node:20-alpine

RUN apk update && apk upgrade --no-cache

WORKDIR /app
ENV NODE_ENV=production

COPY package*.json ./
RUN npm ci --omit=dev

COPY shared ./shared
COPY services/supplier-service/package*.json ./services/supplier-service/
WORKDIR /app/services/supplier-service
RUN npm ci --omit=dev

COPY services/supplier-service ./

EXPOSE 3005
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack

CMD ["node", "src/app.js"]
