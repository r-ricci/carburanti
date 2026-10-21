import sqlite from "node:sqlite";

export function openSpatialiteDb(
    path: string,
    options: sqlite.DatabaseSyncOptions = {},
): sqlite.DatabaseSync {
    const fallbackOpts: sqlite.DatabaseSyncOptions = {
        readOnly: true,
        allowUnknownNamedParameters: false,
    };
    const forceOpts: sqlite.DatabaseSyncOptions = {
        allowExtension: true,
        defensive: true,
        enableForeignKeyConstraints: true,
    };

    const db = new sqlite.DatabaseSync(path, {
        ...fallbackOpts,
        ...options,
        ...forceOpts,
    });
    db.exec(
        "PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON; PRAGMA ignore_check_constraints=OFF;",
    );
    db.loadExtension("mod_spatialite");
    db.enableLoadExtension(false);

    return db;
}

export function writeMetadata(
    db: sqlite.DatabaseSync,
    key: string,
    value: sqlite.SQLInputValue,
): void {
    db.prepare(
        "INSERT OR REPLACE INTO metadata (key, value) VALUES (?, ?);",
    ).run(key, value);
}

export function readMetadata(
    db: sqlite.DatabaseSync,
    key: string,
): sqlite.SQLOutputValue | undefined {
    const result = db
        .prepare("SELECT value FROM metadata WHERE key = ?;")
        .get(key);
    return result === undefined ? undefined : result.value;
}

export class lineIterator {
    reader: ReadableStreamDefaultReader<Uint8Array>;
    delimiter: string;
    private readerDone: boolean = false;
    private lines: string[] = [];
    private partial: string = "";
    private decoder: TextDecoder;

    constructor(reader: typeof this.reader, delimiter: typeof this.delimiter) {
        this.reader = reader;
        this.delimiter = delimiter;
        this.decoder = new TextDecoder("utf-8", { fatal: true });
    }

    private async cleanup(): Promise<void> {
        await this.reader.cancel();
        await this.reader.closed;
    }

    async next(_?: unknown): Promise<IteratorResult<string>> {
        for (;;) {
            // if there's a line available, return it
            if (this.lines.length > 0) {
                return { done: false, value: this.lines.shift()! };
            }

            // no line is available, try to read more data
            if (!this.readerDone) {
                const readResult = await this.reader.read();
                if (readResult.done) {
                    this.readerDone = true;
                }
                this.partial += this.decoder.decode(readResult.value, {
                    stream: !this.readerDone,
                });
            } else {
                // no line and no new data available, iteration stops
                break;
            }

            this.lines = this.partial.split(this.delimiter);
            this.partial = this.lines.pop() ?? "";

            // it is not guaranteed that we have a line now
            // (the new data might not contain the delimiter),
            // so restart the loop to check if there's a line or get more data
        }

        // return the current partial as the last line,
        // but only the first time. subsequent calls return ""

        if (this.partial) {
            await this.cleanup();
            const ret = this.partial;
            this.partial = "";
            return { done: false, value: ret };
        }

        return { done: true, value: "" };
    }

    async return(_?: unknown): Promise<IteratorReturnResult<string>> {
        await this.cleanup();
        return { done: true, value: "" };
    }

    [Symbol.asyncIterator]() {
        return this;
    }
}
