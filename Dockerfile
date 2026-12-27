FROM node:24-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production PORT=3000 MASJID_BIND_HOST=0.0.0.0 MASJID_DATA_DIR=/var/lib/masjid
COPY package.json server.mjs service-store.mjs data-model.mjs views.mjs prepare-assets.mjs ./
COPY public/ ./public/
COPY bundled-media/ ./bundled-media/
RUN node prepare-assets.mjs && rm -r bundled-media && install -d -o node -g node /var/lib/masjid
USER node
EXPOSE 3000
CMD ["node","server.mjs"]
