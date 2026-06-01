FROM alpine:latest


ARG PB_VERSION=0.39.0
ARG PB_SHA256=5053263d0c8d58fa0ea67e746bc7506d7f42f1a1e206f68302c33f09f38b4267

RUN apk --cache=no --update-cache add libspatialite libspatialite-dev go patch

ADD --checksum=sha256:${PB_SHA256} https://github.com/pocketbase/pocketbase/archive/refs/tags/v${PB_VERSION}.tar.gz /tmp/pb/pb.tar.gz
WORKDIR /tmp/pb
RUN tar x -z -f pb.tar.gz
WORKDIR ./pocketbase-${PB_VERSION}
COPY ./spatialite.patch .
RUN patch -p1 <./spatialite.patch
RUN GOCACHE=/tmp/pb/gocache GOMODCACHE=/tmp/pb/gomodcache go build -tags no_default_driver ./examples/base
COPY ./pb_bin/ /pb_bin/
RUN mv ./base /pb_bin/pocketbase

WORKDIR /
RUN rm -rf /tmp/pb
RUN apk del go patch

RUN adduser -S -h /pb_home pocketbase
USER pocketbase
WORKDIR /pb_home
ENTRYPOINT [ \
    "/pb_bin/pocketbase", "serve", \
    "--http=0.0.0.0:8080", \
    "--dir=./pb_data", \
    "--hooksDir=/pb_bin/pb_hooks", "--hooksWatch=false", \
    "--migrationsDir=/pb_bin/pb_migrations", "--automigrate=false" \
    ]

EXPOSE 8080
