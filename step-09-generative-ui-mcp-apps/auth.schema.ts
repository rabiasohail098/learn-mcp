// Used only by the schema generator. No deployed credentials or remote database.
import { DatabaseSync } from "node:sqlite";
import { randomBytes } from "node:crypto";
import { createAuth } from "./src/auth";

export const auth = createAuth("http://127.0.0.1:8787", randomBytes(36).toString("hex"), new DatabaseSync(":memory:"));
