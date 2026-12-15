FROM node:24-alpine AS client-build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:24-alpine AS ssr
WORKDIR /app
ENV NODE_ENV=production
COPY --from=client-build /app/package*.json ./
COPY --from=client-build /app/node_modules ./node_modules
COPY --from=client-build /app/dist ./dist
COPY --from=client-build /app/dist-ssr ./dist-ssr
COPY server.js ./
EXPOSE 3000
CMD ["node", "server.js"]

FROM nginx:stable-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=client-build /app/dist /usr/share/nginx/html
EXPOSE 80
