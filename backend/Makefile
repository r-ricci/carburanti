.POSIX:

all: pb_hooks/cron.pb.js pb_hooks/api.pb.js

pb_hooks/cron.pb.js: cron.pb.ts
	tsc --strict --removeComments --outDir ./pb_hooks ./cron.pb.ts || true

pb_hooks/api.pb.js: api.pb.ts
	tsc --strict --removeComments --outDir ./pb_hooks ./api.pb.ts || true

clean:
	rm -f ./pb_hooks/*.js

serve: pb_hooks/cron.pb.js pb_hooks/api.pb.js
	./pocketbase serve --dev --dir=./pb_data --hooksDir=./pb_hooks --http=127.0.0.1:8080

.PHONY: all clean serve
