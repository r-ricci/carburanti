#include <stdio.h>
#include <string.h>
#include <sys/types.h>
#include <stdarg.h>
#include <stdint.h>
#include <err.h>

#include <kcgi.h>

void handle_request(struct kreq *req) {
    int i;

    if (req->method != KMETHOD_GET) {
        // error 405
    }

    for (i = 0; i < req->fieldsz; i++) {
    }
}

int main(void) {
    struct kfcgi *fcgi;
    enum kcgi_err err;
    struct kreq req;

    //err = khttp_fcgi_initx(&fcgi, NULL, 0, NULL, 0, NULL, 0, NULL, 0, 0, NULL, NULL, 0, NULL);
    err = khttp_fcgi_init(&fcgi, NULL, 0, NULL, 0, 0);
    if (err != KCGI_OK) {
        errx(1, "failed to initialize fcgi context: %s", kcgi_strerror(err));
    }

    for (;;) {
        err = khttp_fcgi_parse(fcgi, &req);
        if (err == KCGI_EXIT) {
            warnx("exiting: %s", kcgi_strerror(err));
            break;
        }
        if (err != KCGI_OK) {
            warnx("failed to parse request: %s", kcgi_strerror(err));
            continue;
        }

        handle_request(&req);

        khttp_free(&req);
    }

    err = khttp_fcgi_free(fcgi);
    if (err != KCGI_OK) {
        errx(1, "failed to finalize fcgi context: %s", kcgi_strerror(err));
    }

    return 0;
}
