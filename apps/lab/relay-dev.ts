import { readFileSync } from "node:fs";
import { Readable } from "node:stream";
import type { Plugin } from "vite";
import { onRequest } from "@evetry/relay/server";

type RelayDatabase = NonNullable<Parameters<typeof onRequest>[0]["env"]["DB"]>;

/** Runs the same Relay handler in Vite with an isolated, temporary SQLite database. */
export function relayDev(): Plugin {
  return {
    name: "relay-local-api",
    apply: "serve",
    async configureServer(server) {
      const { DatabaseSync } = await import("node:sqlite");
      const sqlite = new DatabaseSync(":memory:");
      sqlite.exec(
        readFileSync(
          new URL("../../packages/relay/schema.sql", import.meta.url),
          "utf8",
        ),
      );
      server.httpServer?.once("close", () => sqlite.close());

      const DB: RelayDatabase = {
        prepare(sql) {
          const statement = sqlite.prepare(sql);
          return {
            bind(...values) {
              return {
                bind: this.bind,
                async first<T>() {
                  return (statement.get(...values) as T | undefined) ?? null;
                },
                async run() {
                  return statement.run(...values);
                },
              };
            },
            async first() {
              throw new Error("Bind parameters before executing.");
            },
            async run() {
              throw new Error("Bind parameters before executing.");
            },
          };
        },
        async batch(statements) {
          sqlite.exec("BEGIN");
          try {
            for (const statement of statements) await statement.run();
            sqlite.exec("COMMIT");
          } catch (error) {
            sqlite.exec("ROLLBACK");
            throw error;
          }
        },
      };

      server.middlewares.use(
        "/api/text-share",
        async (incoming, outgoing, next) => {
          try {
            const headers = new Headers();
            for (const [name, value] of Object.entries(incoming.headers)) {
              if (typeof value === "string") headers.set(name, value);
            }
            const init: RequestInit & { duplex?: "half" } = {
              method: incoming.method,
              headers,
            };
            if (incoming.method === "POST" || incoming.method === "PUT") {
              init.body = Readable.toWeb(
                incoming,
              ) as ReadableStream<Uint8Array>;
              init.duplex = "half";
            }
            const request = new Request(
              "http://" + incoming.headers.host + "/api/text-share",
              init,
            );
            const result = await onRequest({ request, env: { DB } });
            outgoing.writeHead(
              result.status,
              Object.fromEntries(result.headers),
            );
            outgoing.end(await result.text());
          } catch (error) {
            next(error);
          }
        },
      );
    },
  };
}
