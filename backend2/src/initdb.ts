import * as dbutils from "./dbutils.js";

const db = dbutils.openDb("./db.sqlite3", { readOnly: false });

db.exec("BEGIN TRANSACTION;");
db.exec("DROP TABLE IF EXISTS ciao;");
db.exec("CREATE TABLE ciao (id INTEGER PRIMARY KEY) STRICT;");
db.exec("COMMIT TRANSACTION;");
db.close();
