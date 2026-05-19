FROM alpine:3.23

ARG PB_VERSION=0.38.1

RUN apk --cache=no --update-cache add libspatialite libspatialite-dev go patch

ADD https://github.com/pocketbase/pocketbase/archive/refs/tags/v${PB_VERSION}.tar.gz /tmp/pb/pb.tar.gz
COPY spatialite.patch /tmp/pb/spatialite.patch
WORKDIR /tmp/pb
RUN printf '%s pb.tar.gz\n' '74f500147d8e41047e5c7ac8127e8e7abc2acc38dd176334fe50b8cf91099495' > checksum
RUN sha256sum -c checksum
RUN tar x -z -f pb.tar.gz
WORKDIR /tmp/pb/pocketbase-${PB_VERSION}
RUN patch -p1 <../spatialite.patch
RUN GOCACHE=/tmp/pb/gocache GOMODCACHE=/tmp/pb/gomodcache go build -tags no_default_driver ./examples/base
RUN mkdir /pb_bin
RUN mv ./base /pb_bin/pocketbase
WORKDIR /
RUN rm -rf /tmp/pb
RUN apk del go patch

COPY pb_hooks/cron.pb.js /pb_bin/pb_hooks/cron.pb.js
COPY pb_hooks/api.pb.js /pb_bin/pb_hooks/api.pb.js

RUN adduser -S -h /pb_home pocketbase
USER pocketbase
WORKDIR /pb_home
CMD ["/pb_bin/pocketbase", "serve", "--dir=./pb_data", "--hooksDir=/pb_bin/pb_hooks", "--http=0.0.0.0:8080"]

EXPOSE 8080
