FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY tsconfig.json ./
COPY src ./src
RUN npm install -D typescript @types/node @types/express @types/cors @types/pg @types/bcryptjs @types/jsonwebtoken @types/multer && npm run build && npm prune --production
EXPOSE 5000
CMD ["node", "dist/index.js"]
