#!/bin/sh

set -e

export CC=clang

[ -e ./build ] || meson setup --buildtype=debug ./builddir
meson compile -C ./builddir

#valgrind --trace-children=yes --track-fds=yes --track-origins=yes --quiet carburanti_backend

printf 'start haproxy with:\nhaproxy -f ./haproxy.cfg\n' 1>&2

exec doas kfcgi -d -v -n "$(nproc)" -s ./kfcgi.sock -u "$(id -nu)" -U "$(id -nu)" -p / "${PWD}/build/carburanti_backend"
