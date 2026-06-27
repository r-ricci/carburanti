#!/bin/sh

set -e

export CC=clang

[ -e ./build ] || meson setup --buildtype=debug ./build
meson compile -C ./build

#exec valgrind --trace-children=yes --track-fds=yes --track-origins=yes --quiet ./build/carburanti_backend
exec ./build/carburanti_backend
