FROM node:20-alpine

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
CMD ["npm", "start"]
