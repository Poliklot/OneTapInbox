FROM node:24-alpine
WORKDIR /app
COPY package.json server.js index.html ./
COPY src ./src
COPY demo ./demo
ENV HOST=0.0.0.0
USER node
EXPOSE 3000
CMD ["node","server.js"]
