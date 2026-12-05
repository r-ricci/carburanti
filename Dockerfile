FROM alpine:3.25

ARG DIST=./dist

RUN apk --cache=no --update-cache add libspatialite libspatialite-dev nodejs npm

COPY --exclude=node_modules ${DIST} /app
WORKDIR /app

RUN adduser -S -h /app app
RUN chown app:nogroup .

USER app
RUN npm clean-install --omit=dev
RUN rm -rf .npm

USER root
RUN apk del npm

RUN mkdir ./db
RUN chown -R root:root .
RUN chmod -R a-w .
RUN chmod -R a+r .
RUN chown app:nogroup ./db
RUN chmod 755 ./db

USER app

ENTRYPOINT [ \
            "node", \
            "./bin/index.js", \
            "0.0.0.0", \
            "8080", \
            "./db/db.sqlite3" ]

EXPOSE 8080
