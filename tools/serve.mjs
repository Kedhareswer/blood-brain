// Serves web/ on http://localhost:4173. Any static host works too.
import { createServer } from "node:http"
import { readFile } from "node:fs/promises"
import { extname, join, normalize, sep } from "node:path"
import { fileURLToPath } from "node:url"
const root = fileURLToPath(new URL("../web/", import.meta.url)), port = Number(process.env.PORT) || 4173
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".wasm": "application/wasm", ".woff2": "font/woff2", ".svg": "image/svg+xml" }
createServer(async (req, res) => {
  try {
    const path = normalize(join(root, decodeURIComponent(new URL(req.url, "http://x").pathname)))
    if (path !== root && !path.startsWith(root.endsWith(sep) ? root : root + sep)) throw new Error("outside")
    const file = path.endsWith(sep) ? join(path, "index.html") : path, body = await readFile(file)
    res.writeHead(200, { "content-type": types[extname(file)] || "application/octet-stream", "cache-control": "no-cache" }).end(body)
  } catch { res.writeHead(404, { "content-type": "text/plain" }).end("Not found") }
}).listen(port, "127.0.0.1", () => console.log("http://localhost:" + port))
