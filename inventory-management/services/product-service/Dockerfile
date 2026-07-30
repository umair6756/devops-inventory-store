FROM node:20-alpine

WORKDIR /app
ENV NODE_ENV=production

COPY package*.json ./
RUN npm ci --omit=dev

COPY shared ./shared
COPY services/product-service/package*.json ./services/product-service/
WORKDIR /app/services/product-service
RUN npm ci --omit=dev

COPY services/product-service ./

EXPOSE 3002
CMD ["npm", "start"]
