FROM node:22-alpine
RUN apk add --no-cache openssl
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# prisma needs this only to generate code, the real one comes from docker-compose
ENV DATABASE_URL=postgresql://postgres:postgres@db:5432/loginapp
RUN npx prisma generate

EXPOSE 5000
CMD ["node", "server.js"]