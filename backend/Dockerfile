FROM alpine:latest

RUN apk --cache=no --update-cache add libspatialite libspatialite-dev nodejs pnpm

RUN adduser -S -h /app carburanti
COPY --exclude=dist --exclude=db --exclude=node_modules ./ /app
WORKDIR /app
RUN chown -R carburanti:nogroup .
USER carburanti
RUN pnpm install
RUN pnpm exec tsc
RUN mkdir ./db

ENTRYPOINT [ \
    "node", \
    "./dist/index.js", \
    "0.0.0.0", \
    "8080", \
    "./carburanti.sqlite3", \
    "carburanti-production.up.railway.app" ]

EXPOSE 8080
