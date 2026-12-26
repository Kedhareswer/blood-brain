// Asks both engines every question in test/practice*.json, scores them the same way, and lists
// where they differ. Writes web/score.json for the page. Usage: node test/compare.mjs [--show] [--wrong]
import { readdirSync, readFileSync, writeFileSync } from "node:fs"
import { createAsk } from "../web/js-engine.js"
import original, { data as snapshot } from "../reference/ask-kedhar.js"
import { gzipSync } from "node:zlib"
import { openBrain } from "../web/engine.js"
const here = (p) => new URL(p, import.meta.url), show = process.argv.includes("--show"), showWrong = process.argv.includes("--wrong")
const old = createAsk(snapshot), js = createAsk(JSON.parse(readFileSync(here("../web/brain.json"), "utf8")))
const t0 = performance.now(), blood = await openBrain(readFileSync(here("../web/brain.wasm")), readFileSync(here("../web/brain.json"))), openMs = performance.now() - t0
const body = (r) => [r.text, ...r.list.map((x) => x.text), ...r.links.flat()].join(" ")
const judge = (r, want) => {
  const text = body(r).toLowerCase()
  const no = r.step === "unknown" || r.step === "private" || r.partial || /nothing recorded|no project recorded|no record of|haven't recorded|not recorded/.test(text)
  return want?.length ? (want.some((w) => text.includes(w.toLowerCase())) ? "right" : no ? "unsure" : "wrong") : no ? "right" : "wrong"
}
const sum = { blood: { right: 0, wrong: 0, unsure: 0 }, js: { right: 0, wrong: 0, unsure: 0 } }, ms = { blood: [], js: [] }
let total = 0, same = 0, crashed = 0
for (const f of readdirSync(here("./")).filter((f) => f.startsWith("practice"))) for (const t of JSON.parse(readFileSync(here(f), "utf8"))) {
  total++
  const a0 = t.before ? js(t.before).session : {}, x0 = performance.now(), a = js(t.q, a0), x1 = performance.now()
  let b
  const b0 = t.before ? blood.ask(t.before).about : null, y0 = performance.now()
  try { b = blood.ask(t.q, b0) } catch (e) { crashed++; console.log("CRASH", t.q, e.message); throw e }
  ms.js.push(x1 - x0); ms.blood.push(performance.now() - y0)
  const ja = judge(a, t.want), jb = judge(b, t.want)
  sum.js[ja]++; sum.blood[jb]++
  const first = original(t.q, t.before ? original(t.before).session : {})
  if (body(first) !== body(old(t.q, t.before ? old(t.before).session : {}))) throw new Error("the faster JavaScript engine changed an answer: " + t.q)
  if (body(a) === body(b)) same++
  else if (show) console.log("---", (t.before ? t.before + " > " : "") + t.q, "\n  js   ", ja, a.step, "~", a.matched, "|", body(a).slice(0, 170), "\n  blood", jb, b.step, "~", b.matched, "|", body(b).slice(0, 170))
  if (showWrong && jb !== "right") console.log(jb, "|", t.q, "|", body(b).slice(0, 120))
}
const add = (l) => Math.round(l.reduce((a, b) => a + b, 0))
const mid = (l) => { const s = [...l].sort((a, b) => a - b); return { all: add(l), median: +s[s.length >> 1].toFixed(2), p95: +s[Math.floor(s.length * 0.95)].toFixed(2) } }
const zipped = (f) => gzipSync(readFileSync(here(f))).length
const out = { questions: total, sameAnswer: same, blood: { ...sum.blood, ms: mid(ms.blood), gzip: zipped("../web/brain.wasm") }, js: { ...sum.js, ms: mid(ms.js), gzip: zipped("../web/js-engine.js") } }
writeFileSync(here("../web/score.json"), JSON.stringify(out, null, 2) + "\n")
console.log(JSON.stringify(out), "open", openMs.toFixed(0) + " ms")
if (process.argv.includes("--strict") && same !== total) { console.error(total - same, "answers differ"); process.exit(1) }
