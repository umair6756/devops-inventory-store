FROM node:20-alpine

WORKDIR /app
ENV NODE_ENV=production

COPY package*.json ./
RUN npm ci --omit=dev

COPY shared ./shared
COPY services/analytics-service/package*.json ./services/analytics-service/
WORKDIR /app/services/analytics-service
RUN npm ci --omit=dev

COPY services/analytics-service ./

EXPOSE 3006
CMD ["npm", "start"]
