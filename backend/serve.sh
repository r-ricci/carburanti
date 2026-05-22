#!/bin/sh

exec ./pocketbase serve \
    --dev \
    --http=127.0.0.1:8080 \
    --dir=./pb_data \
    --hooksDir=./pb_bin/pb_hooks \
    --migrationsDir=./pb_bin/pb_migrations --automigrate=false
