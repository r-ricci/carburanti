.POSIX:

all: pb_hooks/cron.pb.js

clean:
	rm -f ./pb_hooks/*.js

pb_hooks/cron.pb.js: cron.pb.ts
	tsc --strict --removeComments --outDir ./pb_hooks ./cron.pb.ts || true

.PHONY: all clean
