FROM node:22-alpine

RUN apk add --no-cache \
    ffmpeg \
    imagemagick \
    libwebp-tools \
    git \
    python3 \
    make \
    g++

WORKDIR /app

COPY package*.json ./
COPY scripts/clean-after-install.js ./scripts/
COPY UltraCore/libraries/cacheDirs.js ./UltraCore/libraries/
RUN npm install --omit=dev

COPY . .

EXPOSE 20084

CMD ["node", "index.js"]
