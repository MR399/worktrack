FROM node:20-alpine

WORKDIR /app

# Install dependencies first (layer caching)
COPY package.json .
RUN npm install

# Copy source (overridden by volume mount in dev)
COPY . .

EXPOSE 5000

CMD ["npm", "run", "dev"]
