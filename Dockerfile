# --- Build stage: install everything and build the app ---
FROM node:22-bookworm-slim AS build
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ \
	&& rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

# --- Runtime stage: only what is needed to run ---
FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production \
	PORT=3000 \
	DATABASE_PATH=/data/stap.db
COPY --from=build /app/build ./build
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/drizzle ./drizzle
COPY --from=build /app/package.json ./
COPY stap-entrypoint.sh /usr/local/bin/
RUN chmod 755 /usr/local/bin/stap-entrypoint.sh
VOLUME /data
EXPOSE 3000
# The entrypoint fixes /data permissions as root and then runs the app as "node".
ENTRYPOINT ["stap-entrypoint.sh"]
CMD ["node", "build"]
