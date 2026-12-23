FROM node:24-slim AS web
WORKDIR /app
COPY package.json package-lock.json ./
COPY alpham-api-v1/package.json alpham-api-v1/
COPY alpham-web-v1/package.json alpham-web-v1/
RUN npm ci -w alpham-web-v1
COPY alpham-web-v1 ./alpham-web-v1
RUN npm run build

FROM node:24-slim
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
COPY alpham-api-v1/package.json alpham-api-v1/
COPY alpham-web-v1/package.json alpham-web-v1/
RUN npm ci --omit=dev -w alpham-api-v1 && npm cache clean --force && install -d -o node -g node /data
COPY alpham-api-v1/src ./alpham-api-v1/src
COPY --from=web /app/alpham-web-v1/dist ./alpham-web-v1/dist
# release.json do CI tạo, không có khi build trên máy dev
COPY package.json release.json* ./
USER node
EXPOSE 3000
CMD ["node", "alpham-api-v1/src/server.ts"]
