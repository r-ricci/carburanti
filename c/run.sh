#!/bin/sh

[ -e ./build ] || meson setup ./build
meson compile -C ./build

#exec valgrind --trace-children=yes --track-fds=yes --track-origins=yes --quiet ./build/carburanti_backend
exec ./build/carburanti_backend
