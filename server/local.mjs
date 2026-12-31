import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import { api } from "./api.mjs";
export function database(file = ":memory:") {
  const sql = new DatabaseSync(file);
  sql.exec("CREATE TABLE IF NOT EXISTS applied (name TEXT PRIMARY KEY)");
  for (const name of fs
    .readdirSync("drizzle")
    .filter((n) => n.endsWith(".sql"))
    .sort()) {
    if (sql.prepare("SELECT name FROM applied WHERE name=?").get(name))
      continue;
    sql.exec("BEGIN");
    sql.exec(fs.readFileSync("drizzle/" + name, "utf8"));
    sql.prepare("INSERT INTO applied VALUES (?)").run(name);
    sql.exec("COMMIT");
  }
  return {
    prepare(s) {
      const q = sql.prepare(s);
      return {
        bind(...args) {
          return {
            first: () => q.get(...args),
            all: () => ({ results: q.all(...args) }),
            run: () => ({ meta: q.run(...args) }),
          };
        },
      };
    },
    batch(statements) {
      sql.exec("BEGIN");
      try {
        const out = statements.map((q) => q.all());
        sql.exec("COMMIT");
        return out;
      } catch (e) {
        sql.exec("ROLLBACK");
        throw e;
      }
    },
  };
}
function configure(server) {
  fs.mkdirSync(".local/uploads", { recursive: true });
  const env = {
    DB: database(".local/store.sqlite"),
    ADMIN_EMAIL: "dev@localhost",
    BUCKET: {
      put(id, bytes, { httpMetadata }) {
        fs.writeFileSync(".local/uploads/" + id, Buffer.from(bytes));
        fs.writeFileSync(
          ".local/uploads/" + id + ".type",
          httpMetadata.contentType,
        );
      },
      get(id) {
        const path = ".local/uploads/" + id;
        if (fs.existsSync(path))
          return {
            body: fs.readFileSync(path),
            httpMetadata: {
              contentType: fs.readFileSync(path + ".type", "utf8"),
            },
          };
      },
    },
  };
  server.middlewares.use(async (req, res, next) => {
    if (!req.url.startsWith("/api/")) return next();
    const url = new URL(req.url, "http://" + req.headers.host);
    const headers = new Headers(req.headers);
    headers.delete("oai-authenticated-user-id");
    headers.delete("oai-authenticated-user-email");
    if (
      ["127.0.0.1", "::1", "::ffff:127.0.0.1"].includes(
        req.socket.remoteAddress,
      ) &&
      ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
    ) {
      headers.set("oai-authenticated-user-id", "developer");
      headers.set("oai-authenticated-user-email", env.ADMIN_EMAIL);
    }
    const response = await api(
      new Request(url, {
        method: req.method,
        headers,
        body: ["GET", "HEAD"].includes(req.method) ? undefined : req,
        duplex: "half",
      }),
      env,
    );
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  });
}
export const localApi = {
  name: "first-foods-local",
  configureServer: configure,
  configurePreviewServer: configure,
};
