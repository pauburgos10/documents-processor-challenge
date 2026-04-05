FROM node:20-alpine

RUN apk add --no-cache wget

WORKDIR /app

COPY package*.json ./

RUN npm ci --only=production

COPY src/ ./src/
COPY data/ ./data/
COPY public/ ./public/
COPY docs/ ./docs/

RUN mkdir -p logs

EXPOSE 3000

ENV NODE_ENV=production
ENV PORT=3000
ENV DATA_FOLDER=./data
ENV DB_PATH=./data/processes.db
ENV LOG_PATH=./logs/app.log

CMD ["node", "src/index.js"]
