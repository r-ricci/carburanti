import sqlite from "node:sqlite";

import { openDb } from "./dbutils.js";
import { importData } from "./importData.js";

importData("./db.sqlite3");
