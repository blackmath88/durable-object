// Operator opt-in only. Neither the path nor Worker source crosses HTTP.
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { stripTypeScriptTypes } from "node:module";
import { Miniflare } from "miniflare";

export async function counter(source, routes) {
  const text = await readFile(source, "utf8");
  if (
    createHash("sha256").update(text).digest("hex") !==
    "f41d19248022042e81b171d02a88b79fab2b900b8e7303f143da6adb2c4b1e02"
  )
    throw Error("Unexpected counter revision");
  const mf = new Miniflare({
    host: "127.0.0.1",
    port: 0,
    modules: true,
    script: stripTypeScriptTypes(text),
    compatibilityDate: "2025-04-01",
    durableObjects: { COUNTERS: { className: "Counter", useSQLite: true } },
    outboundService: () => new Response(null, { status: 403 }),
  });
  try {
    const replies = [];
    for (const name of routes) {
      const path = name === "stateless" ? name : "counter/" + name;
      const response = await mf.dispatchFetch("http://local/" + path, {
        method: "POST",
      });
      const { count } = await response.json();
      if (!response.ok || !Number.isSafeInteger(count))
        throw Error("Unexpected reply");
      replies.push(count);
    }
    return replies;
  } finally {
    await mf.dispose();
  }
}
