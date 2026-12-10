FROM node:22-trixie-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates \
    ffmpeg \
    imagemagick \
    git \
    python3 \
    make \
    g++ \
    pkg-config \
    libvips-dev \
    && update-ca-certificates \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Rewrite both common GitHub SSH URL forms to HTTPS.
# --add preserves both insteadOf rules for the same key.
RUN git config --global --add url."https://github.com/".insteadOf "ssh://git@github.com/" \
    && git config --global --add url."https://github.com/".insteadOf "git@github.com:"

COPY package*.json ./
ENV SHARP_IGNORE_GLOBAL_LIBVIPS=0
RUN npm install --omit=dev

COPY . .

EXPOSE 20084

CMD ["node", "index.js"]
