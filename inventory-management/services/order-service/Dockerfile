FROM node:20-alpine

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
CMD ["npm", "start"]
