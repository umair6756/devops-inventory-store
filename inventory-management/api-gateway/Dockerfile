FROM node:20-alpine

WORKDIR /app
ENV NODE_ENV=production

COPY package*.json ./
RUN npm ci --omit=dev

COPY shared ./shared
COPY api-gateway/package*.json ./api-gateway/
WORKDIR /app/api-gateway
RUN npm ci --omit=dev

COPY api-gateway ./

EXPOSE 3000
CMD ["npm", "start"]
