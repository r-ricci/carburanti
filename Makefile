.POSIX:

PREFIX = ./dist
DOCKER = podman

all: dist

dist: backend frontend
	rm -rf ${PREFIX}
	mkdir -p ${PREFIX}
	cp -r ./backend/dist ${PREFIX}/bin
	cp ./backend/package.json ./backend/package-lock.json ${PREFIX}
	cp -r ./frontend/dist ${PREFIX}/public

dist-install: dist
	cd ${PREFIX} && NODE_ENV=production npm clean-install --omit=dev

image-build: dist
	${DOCKER} build --build-arg DIST=${PREFIX} .

backend: backend/node_modules
	cd ./backend && rm -rf ./dist && NODE_ENV=production npm run dist

frontend: frontend/node_modules
	cd ./frontend && rm -rf ./dist && NODE_ENV=production npm run dist

backend/node_modules:
	cd ./backend && npm clean-install

frontend/node_modules:
	cd ./frontend && npm clean-install

clean:
	rm -rf ${PREFIX} ./frontend/dist ./backend/dist

.PHONY: all dist dist-install image-build backend frontend clean
