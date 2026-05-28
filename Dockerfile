# Remotion needs Chromium + system libs to render headlessly.
# This base image bundles them so renders work out of the box on Render.com.
FROM node:20-bookworm-slim

# Install Chrome dependencies (matches Remotion's requirements)
RUN apt-get update && apt-get install -y --no-install-recommends \
    ca-certificates fonts-liberation libasound2 libatk-bridge2.0-0 libatk1.0-0 \
    libc6 libcairo2 libcups2 libdbus-1-3 libexpat1 libfontconfig1 libgbm1 \
    libgcc-s1 libglib2.0-0 libgtk-3-0 libnspr4 libnss3 libpango-1.0-0 \
    libpangocairo-1.0-0 libstdc++6 libx11-6 libx11-xcb1 libxcb1 libxcomposite1 \
    libxcursor1 libxdamage1 libxext6 libxfixes3 libxi6 libxrandr2 libxrender1 \
    libxss1 libxtst6 lsb-release wget xdg-utils chromium ffmpeg \
  && rm -rf /var/lib/apt/lists/*

# Tell Remotion to use the system Chromium (don't download a separate one)
ENV PUPPETEER_EXECUTABLE_PATH=/usr/bin/chromium
ENV REMOTION_CHROME_MODE=chrome-for-testing

WORKDIR /app

# Install deps first (better Docker layer cache)
COPY package.json package-lock.json* ./
RUN npm install --omit=dev || npm install

# Copy source
COPY . .

# Render.com sets PORT — Express reads it.
EXPOSE 3000
CMD ["node", "server.js"]
