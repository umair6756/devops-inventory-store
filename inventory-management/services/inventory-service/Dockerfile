FROM node:20-alpine

WORKDIR /app
ENV NODE_ENV=production

COPY package*.json ./
RUN npm ci --omit=dev

COPY shared ./shared
COPY services/inventory-service/package*.json ./services/inventory-service/
WORKDIR /app/services/inventory-service
RUN npm ci --omit=dev

COPY services/inventory-service ./

EXPOSE 3003
CMD ["npm", "start"]
