// Writes the files the page loads from the pinned, leak-checked snapshot in reference/.
import { readdirSync, readFileSync, writeFileSync } from "node:fs"
import { data } from "../reference/ask-kedhar.js"
const here = (p) => new URL(p, import.meta.url), src = readFileSync(here("../reference/ask-kedhar.js"), "utf8")
// This project isn't in the snapshot, so it's added here.
const wasm = data.topics.find((t) => /^(wasm|webassembly)$/i.test(t.n))?.n
data.topics.push({ n: "Blood", a: "Programming languages", l: "", m: 0, i: 0, also: ["blood lang", "blood language"] })
if (!wasm) data.topics.push({ n: "WebAssembly", a: "Programming languages", l: "", m: 0, i: 0, also: ["wasm"] })
data.projects.push({
  n: "Blood Brain", d: "My second brain, running on this page: a knowledge graph of my projects and skills, rewritten from JavaScript in the Blood language",
  f: ["Answers questions without a server or a language model", "Finds the path between any two things", "Draws the graph as a brain you can click", "Races Blood against the JavaScript it was ported from"],
  t: ["Blood", wasm || "WebAssembly", "JavaScript", "HTML", "CSS", "Graph databases"].filter((n) => data.topics.some((t) => t.n === n)),
  live: "https://kedhar-brain.pages.dev", code: ["https://github.com/Kedhareswer/blood-brain"], k: "own", s: "Live", from: "Dec 2026", done: "", y: "2026-12-26",
  also: ["bloodbrain", "this page", "this project", "this demo"], say: ["the page you are looking at", "graph of skills drawn as a brain with vessels", "engine ported from JavaScript to a new language"],
})
const site = data.projects.find((p) => p.live === "https://kedhar.pages.dev")
site.also.push("your portfolio", "my portfolio", "kedhar portfolio", "main portfolio")
writeFileSync(here("../web/brain.json"), JSON.stringify(data))
// The JavaScript engine on its own, for the race on the page: both engines then read the same brain.json.
// One change: its misspelt-name search sorted the letters of every name before checking the first letter.
// Checking that first gives the same answers about seven times faster, and Blood's version already does it.
const slow = '[...x].sort().join("") === [...k].sort().join("") && x[0] === k[0]', quick = 'x[0] === k[0] && x.length === k.length && [...x].sort().join("") === [...k].sort().join("")'
if (src.split(slow).length !== 2) throw new Error("the snapshot changed: check the name search again")
writeFileSync(here("../web/js-engine.js"), src.slice(0, src.indexOf("\nexport const data = ")).replace(slow, () => quick) + "\n")
const questions = readdirSync(here("../test/")).filter((f) => f.startsWith("practice")).flatMap((f) => JSON.parse(readFileSync(here("../test/" + f), "utf8")).map((t) => (t.before ? [t.q, t.before] : [t.q])))
writeFileSync(here("../web/questions.json"), JSON.stringify(questions))
console.log("web/brain.json", data.projects.length, "projects,", data.topics.length, "topics,", questions.length, "questions")

// The lines of Blood shown beside each kind of answer, cut from the source so they can't drift from it.
const cut = (file, name) => { const s = readFileSync(here("../engine/" + file), "utf8"), at = s.search(new RegExp("^(pub |priv )?fn " + name.replace(".", "\\.") + "\\(", "m")), end = s.indexOf("\n}\n", at); if (at < 0 || end < 0) throw new Error("no " + name); return s.slice(at, end + 2) }
const spelling = cut("ask.blood", "Brain.spell"), loop = spelling.slice(spelling.indexOf("        for k in list {"), spelling.indexOf("\n        }\n", spelling.indexOf("        for k in list {")) + 10).replace(/^ {8}/gm, "")
const code = {
  spell: { file: "ask.blood", says: "How it finds the closest word it knows.", mark: "apart(w, k, max)", code: loop },
  toll: { file: "net.blood", says: "The more links a thing has, the more it costs to pass through.", mark: "std.f64.ln(1.0 + busy[i])", code: cut("net.blood", "Net.tolls") },
  path: { file: "net.blood", says: "How it finds the most telling path.", code: cut("net.blood", "Net.route") },
  skill: { file: "say.blood", says: "How it finds every project under a skill.", code: cut("say.blood", "Brain.gather") + "\n\n" + cut("say.blood", "Brain.wide") },
  project: { file: "say.blood", says: "How it describes a project and gathers its links.", code: cut("say.blood", "Project.about") + "\n" + cut("say.blood", "Project.links") },
  saved: { file: "ask.blood", says: "How it finds the closest answer I've written.", code: cut("ask.blood", "Brain.closest") },
  names: { file: "ask.blood", says: "How it finds names in your question.", code: cut("ask.blood", "Brain.spot") },
}
writeFileSync(here("../web/source.json"), JSON.stringify(code))
await import("./sizes.mjs")
