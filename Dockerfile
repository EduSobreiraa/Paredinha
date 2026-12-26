FROM node:24-bookworm-slim
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev && chown -R node:node .next
ENV NODE_ENV=production
USER node
CMD ["sh", "-c", "npm run migrate && exec npm start"]
