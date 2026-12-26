// Copies the word lists of the pinned JavaScript engine into Blood source.
import { readFileSync, writeFileSync } from "node:fs"
import { data } from "../reference/ask-kedhar.js"
const here = (p) => new URL(p, import.meta.url)
const src = readFileSync(here("../reference/ask-kedhar.js"), "utf8")
const engine = src.slice(0, src.indexOf("\nexport const data = ")).replace("export function createAsk", "return function createAsk")
const at = engine.lastIndexOf("  return function ask(")
const lists = new Function(engine.slice(0, at) + "  return { ALIAS, STOP, SAME, PLAIN, FILL, COMMON, TALK, LIKE }\n}")()(data)
const extra = /for \(const w of "(world class[^"]+)"/.exec(engine)[1]
const set = (s) => [...s].join(" "), map = (o) => Object.entries(o).map(([k, v]) => k + "=" + (Array.isArray(v) ? v.join(" ") : v)).join("|")
const out = { STOP: set(lists.STOP), PLAIN: set(lists.PLAIN), FILL: set(lists.FILL), COMMON: set(lists.COMMON), TALK: set(lists.TALK), EXTRA: extra, ALIAS: map(lists.ALIAS), SAME: map(lists.SAME), LIKE: map(lists.LIKE) }
writeFileSync(here("../engine/lexicon.blood"), "/// Word lists copied from the JavaScript engine by tools/lexicon.mjs. Don't edit by hand.\nnamespace brain\n\n" + Object.entries(out).map(([k, v]) => { if (/["\\$]/.test(v)) throw new Error("needs escaping: " + k); return "pub fn list_" + k.toLowerCase() + "() -> str { \"" + v + "\" }" }).join("\n") + "\n")
