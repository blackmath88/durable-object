import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
export function serve(port = 4173) {
  return createServer(async (req, res) => {
    const path = new URL(req.url, "http://localhost").pathname;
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
