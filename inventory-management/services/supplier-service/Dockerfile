FROM node:20-alpine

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
CMD ["npm", "start"]
