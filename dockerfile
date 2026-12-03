FROM node:24-alpine3.22 as build
COPY package.json package-lock.json ./
RUN npm ci && npm cache clean --force
COPY . .
USER root
RUN npm run build

FROM node:24-alpine3.22 as run

WORKDIR /app
COPY --from=build . .

RUN mkdir -p logs && chmod 755 logs

RUN chmod +x entrypoint.sh

EXPOSE 9091
CMD ["sh", "./entrypoint.sh"]
