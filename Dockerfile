FROM node:22-trixie-slim

RUN apt-get update && apt-get install -y --no-install-recommends \
    ffmpeg \
    imagemagick \
    git \
    python3 \
    make \
    g++ \
    pkg-config \
    libvips-dev \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Rewrite SSH GitHub dependency URLs to HTTPS so public Git repositories
# can be installed in CI and on hosts without a configured SSH key.
RUN git config --global url."https://github.com/".insteadOf "ssh://git@github.com/" \
    && git config --global url."https://github.com/".insteadOf "git@github.com:"

COPY package*.json ./
ENV SHARP_IGNORE_GLOBAL_LIBVIPS=0
RUN npm install --omit=dev

COPY . .

EXPOSE 20084

CMD ["node", "index.js"]
