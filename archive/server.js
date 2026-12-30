import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
export function serve(port = 4173, source = process.env.LESSON_COUNTER) {
  let busy = false;
  return createServer(async (req, res) => {
    const path = new URL(req.url, "http://localhost").pathname;
    if (path.startsWith("/run/")) {
      const host = "127.0.0.1:" + req.socket.localPort;
      if (
        req.method !== "POST" ||
        req.headers.host !== host ||
        req.headers.origin !== "http://" + host ||
        req.headers["x-lesson"] !== "1"
      )
        return res.writeHead(403).end();
      if (
        !/^\/run\/(stateless|alpha|beta)(\/(stateless|alpha|beta)){1,2}$/.test(
          path,
        )
      )
        return res.writeHead(400).end();
      if (!source || busy) return res.writeHead(503).end();
      busy = true;
      try {
        const { counter } = await import("./counter.mjs");
        const counts = await counter(source, path.split("/").slice(2));
        res.writeHead(200, {
          "Content-Type": "application/json",
          "Cache-Control": "no-store",
        });
        res.end(JSON.stringify(counts));
      } catch {
        res.writeHead(503).end();
      } finally {
        busy = false;
      }
      return;
    }
    const file = path === "/" ? "index.html" : path.slice(1);
    if (
      !/^(design\/(north-star|atlas|catalogue)\/index\.html|lab\.html|living\.css|sw\.js|index\.html|story\.html|style\.css|src\/[a-z]+\.js|prototype\/index\.html)$/.test(
        file,
      )
    ) {
      res.writeHead(404).end();
      return;
    }
    try {
      const data = await readFile(new URL(file, import.meta.url));
      res.setHeader(
        "Content-Type",
        { js: "text/javascript", html: "text/html", css: "text/css" }[
          file.split(".").at(-1)
        ] + "; charset=utf-8",
      );
      res.end(data);
    } catch {
      res.writeHead(404).end();
    }
  }).listen(port, "127.0.0.1");
}
if (process.argv[1] === new URL(import.meta.url).pathname)
  serve().on("listening", () => console.log("http://127.0.0.1:4173"));
