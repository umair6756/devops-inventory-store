FROM node:20-alpine

RUN apk update && apk upgrade --no-cache

WORKDIR /app
ENV NODE_ENV=production

COPY package*.json ./
RUN npm ci --omit=dev

COPY shared ./shared
COPY services/file-service/package*.json ./services/file-service/
WORKDIR /app/services/file-service
RUN npm ci --omit=dev

COPY services/file-service ./

RUN mkdir -p uploads logs

EXPOSE 3008
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack

CMD ["node", "src/app.js"]
