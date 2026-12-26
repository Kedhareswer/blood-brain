// Builds the Blood engine to web/brain.wasm. Set BLOOD to the compiler if it isn't on your PATH.
import { execFileSync } from "node:child_process"
import { readFileSync } from "node:fs"
import { gzipSync } from "node:zlib"
import { fileURLToPath } from "node:url"
await import("./patterns.mjs")
const blood = process.env.BLOOD || "blood", engine = fileURLToPath(new URL("../engine", import.meta.url)), out = fileURLToPath(new URL("../web/brain.wasm", import.meta.url))
execFileSync(blood, ["build", ".", "--target", "wasm32-unknown-unknown", "--emit", "cdylib", "--opt", process.env.OPT || "3", "-o", out], { cwd: engine, stdio: "inherit" })
const b = readFileSync(out)
console.log("web/brain.wasm", b.length, "bytes,", gzipSync(b).length, "gzipped")
await import("./sizes.mjs")
