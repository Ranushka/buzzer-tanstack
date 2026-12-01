FROM node:22-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production PORT=3100 DATA_DIR=/data
COPY --from=build /app/.output ./.output
VOLUME /data
EXPOSE 3100
CMD ["node", ".output/server/index.mjs"]
