// Records how big the engine files are, so the page can show true loading progress.
import { existsSync, statSync, writeFileSync } from "node:fs"
const web = (f) => new URL("../web/" + f, import.meta.url)
const sizes = Object.fromEntries(["brain.wasm", "brain.json"].filter((f) => existsSync(web(f))).map((f) => [f, statSync(web(f)).size]))
writeFileSync(web("sizes.js"), "export default " + JSON.stringify(sizes) + "\n")
