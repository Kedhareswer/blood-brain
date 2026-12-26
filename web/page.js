import { openBrain } from "./engine.js"
import { createMap } from "./map.js"
import { createShade, createSmoke, grain } from "./shade.js"
import sizes from "./sizes.js"
const $ = (id) => document.getElementById(id), wait = (ms) => new Promise((r) => setTimeout(r, ms))
const stage = $("stage"), box = $("answer"), pane = $("pane"), input = $("q"), form = $("form")
const make = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e }
const still = matchMedia("(prefers-reduced-motion: reduce)").matches
const later = (e, d) => { e.style.setProperty("--d", d + "s"); return e }

let brain, map, source = {}, about = null, turn = 0, startNode = 0, shown = null, tab = "answer", waiting = ""

const views = (W, H) => {
  // Where the brain sits: hanging from the headline, or beside the answer with a column of names on each side.
  const fit = (x, y, w, h) => { const s = Math.min(w / 1.86, h / 1.7); return { x: x + w / 2 + 0.04 * s, y: y + h / 2 - 0.12 * s, s, floor: y + h } }
  const foot = 0.032 * H + 108, head = $("title").offsetHeight + 0.032 * H, gutter = parseFloat(getComputedStyle($("title")).left)
  if (W <= 760) return { home: { ...fit(16, head * 0.8, W - 32, Math.min(H * 0.5, W)), near: true }, answer: { ...fit(12, 10, W - 24, H * 0.37), near: true } }
  const sides = (v, colL, colR, left, right) => ({ ...v, colL, colR, left, rightSpan: right, room: right[1] - right[0], chars: Math.floor(((colL && v.col) || 200) / 9) - 2 })
  const h = fit(W * 0.2, head * 0.68, W * 0.6, H - foot - head * 0.68 - 6), wide = W * 0.64 - gutter, col = Math.min(196, wide * 0.24)
  const a = fit(gutter + col * 0.95, 0.06 * H, wide - col * 1.9, H - foot - 0.08 * H - 20), top = a.y - 0.72 * a.s, low = a.y + 0.8 * a.s
  return { home: sides(h, h.x - 1.08 * h.s, h.x + 1.06 * h.s, [head + 34, $("drop").offsetHeight - 34], [head + 34, H - foot - 40]), answer: sides({ ...a, col }, gutter + col, gutter + wide - col, [top, low], [top, low]) }
}

// ---------- the answer panel ----------
const ask = (q, text = q) => make("button", { type: "button", className: "link", textContent: text, onclick: () => run(q) })
// Stamp the names the answer is about
function stamped(text, names) {
  const p = make("p", { className: "said" }); let rest = text, k = 0
  while (rest) {
    const next = names.map((n) => [rest.indexOf(n), n]).filter((x) => x[0] >= 0).sort((a, b) => a[0] - b[0] || b[1].length - a[1].length)[0]
    if (!next || k > 3) { p.append(rest); break }
    p.append(rest.slice(0, next[0]), later(make("mark", { className: "slap", textContent: next[1] }), 0.15 + k++ * 0.12)); rest = rest.slice(next[0] + next[1].length); names = names.filter((n) => n !== next[1])
  }
  return p
}
const short = (n) => n.replace(/ \([^)]*\)$/, ""), cap = (s) => s[0].toUpperCase() + s.slice(1), counted = /\d[\d,]*(?: [a-z]+)? (?:projects?|courses?(?: and events)?)/
const paint = (text, rules) => { const pre = make("pre"); pre.dataset.auditOverlapOk = ""; let at = 0; const all = new RegExp(rules.map((r) => "(" + r[1] + ")").join("|"), "g"); for (const m of text.matchAll(all)) { pre.append(text.slice(at, m.index)); pre.append(make("span", { className: rules[m.slice(1).findIndex((x) => x !== undefined)][0], textContent: m[0] })); at = m.index + m[0].length } pre.append(text.slice(at)); return pre }
const JSON_INK = [["k", '"[^"]*"(?=:)'], ["s", '"(?:[^"\\\\]|\\\\.)*"'], ["v", "-?\\d+(?:\\.\\d+)?|true|false|null"]]
const BLOOD_INK = [["c", "//[^\\n]*"], ["s", '"(?:[^"\\\\]|\\\\.)*"'], ["k", "\\b(?:pub|priv|fn|let|mut|move|if|else|for|in|while|match|return|try|catch|is|continue|break)\\b"], ["v", "\\b\\d[\\w.]*\\b"], ["n", "\\b[a-z_]+(?=\\()"]]

const said = (text) => { const p = stamped(text, [counted.exec(text)?.[0]].filter(Boolean)); p.classList.toggle("long", text.length > 130); return p }
// "Name: what it is" and "Name, 78 projects" become a name with its detail underneath
const entry = (x) => { const m = /^(.{2,60}?): (.+)$/.exec(x.text) || /^(.{2,60}), ([^,]*\d[^,]*)$/.exec(x.text); if (!x.ask) return [x.text]; const b = ask(x.ask, m ? short(m[1]) : x.text); if (m) b.append(make("small", { textContent: m[2] })); return [b] }
// A sentence listing tools becomes buttons, as long as every piece really is a name in the graph
function tools(text) {
  const more = /,? and more\.$/.test(text), list = text.replace(/,? and more\.$|\.$/, "").split(", ").flatMap((s, i, all) => (i === all.length - 1 ? s.split(/ and (?=[^&]*$)/) : [s])), names = new Map(brain.shape.label.map((l) => [l.toLowerCase(), l]))
  if (!list.every((s) => names.has(s.toLowerCase()))) return null
  return make("ul", { className: "kit" }, ...list.map((s, i) => later(make("li", { className: "in" }, make("button", { type: "button", textContent: short(names.get(s.toLowerCase())), onclick: () => run("Which projects use " + names.get(s.toLowerCase()) + "?") })), 0.08 + i * 0.03)), ...(more ? [make("li", { textContent: "and more" })] : []))
}

const panes = {
  answer({ r, ms }) {
    const parts = [], n = r.about?.n; let text = r.text
    const missing = r.partial && /^(I have nothing recorded about "[^"]*".*?\.)\s+(?:What I do have: )?/.exec(text)
    if (missing) { parts.push(make("p", { className: "aside", textContent: missing[1] })); text = text.slice(missing[0].length) }
    if (r.step === "private" || r.step === "unknown") parts.push(make("p", { className: "said" }, make("mark", { className: "slap", textContent: r.step === "private" ? "Private" : "Not in my graph" })))
    const far = r.path.length > 1 && /\d+ steps? apart|directly connected/.exec(text), kit = n && text.startsWith(n + " uses ") && tools(text.slice(n.length + 6))
    if (far) parts.push(make("p", { className: "said" }, make("mark", { className: "slap", textContent: far[0] })))
    else if (kit) parts.push(make("h3", { className: "name", textContent: short(n) }), make("p", { className: "aside", textContent: "Built with" }), kit)
    else if (n && text.startsWith(n + ": ")) parts.push(make("h3", { className: "name", textContent: short(n) }), said(cap(text.slice(n.length + 2))))
    else parts.push(said(text))
    if (far && r.list.length === r.path.length - 1) parts.push(make("ol", { className: "trail" }, ...r.path.map((i, k) => later(make("li", { className: "in" }, ask(brain.shape.label[i], short(brain.shape.label[i])), ...(r.list[k] ? [make("p", { textContent: r.list[k].text })] : [])), 0.12 + k * 0.12))))
    else if (r.list.length) parts.push(make("ul", { className: "found" }, ...r.list.map((x, i) => later(make("li", { className: "in" }, ...entry(x)), 0.1 + i * 0.04))))
    if (r.step === "unknown" && r.next.length) parts.push(make("ul", { className: "found" }, ...r.next.map((q) => make("li", {}, ask(q)))))
    const row = make("p", { className: "row" }, ...r.links.map(([t, href]) => make("a", { href, textContent: t, ...(href.startsWith("http") ? { target: "_blank", rel: "noopener" } : {}) }))), node = r.path.length ? 0 : r.nodes[0]
    if (r.about && node) row.append(make("button", { type: "button", className: "link", textContent: "Trace a path from here", onclick: () => trace(node) }))
    row.append(make("button", { type: "button", className: "link", textContent: "Start over", onclick: close }))
    if (r.step !== "unknown" && r.next.length) parts.push(make("p", { className: "row" }, ...r.next.filter((q) => q !== $("asked").textContent && !(kit && /built with/.test(q))).slice(0, 2).map((q) => ask(q, q.replace(/ \([^)]*\)/g, "")))))
    parts.push(row)
    if (ms !== null) parts.push(make("p", { className: "timing", textContent: "Blood took " + (ms < 0.05 ? "under 0.1" : ms.toFixed(1)) + " ms in this tab." }))
    return parts
  },
  json({ r }) { return [make("p", { className: "timing", textContent: "What the engine handed back, straight from its memory." }), paint(JSON.stringify(r, null, 2), JSON_INK)] },
  blood({ r }) {
    const k = r.path.length ? "path" : r.step === "saved" ? "saved" : r.about?.kind === "skill" || r.about?.type === "skill" ? "skill" : r.about?.type === "project" ? "project" : "names", s = source[k]
    return s ? [make("p", { className: "timing", textContent: s.says + " From engine/" + s.file + "." }), paint(s.code.replace(/^ +/gm, (x) => " ".repeat(x.length / 2)), BLOOD_INK)] : []
  },
}
function show() { pane.replaceChildren(...panes[tab](shown)); pane.scrollTop = 0 }
function choose(name, focus) {
  tab = name
  for (const b of $("tabs").querySelectorAll("[role=tab]")) { const on = b.id === "tab-" + name; b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1; if (on) { $("tab-ink").style.clipPath = "inset(-3px " + ($("tabs").offsetWidth - b.offsetLeft - b.offsetWidth) + "px -3px " + b.offsetLeft + "px)"; pane.setAttribute("aria-labelledby", b.id); if (focus) b.focus() } }
}
$("tabs").addEventListener("click", async (e) => { const b = e.target.closest("[role=tab]"); if (!b) return; const mine = turn; choose(b.id.slice(4)); pane.style.opacity = 0; await wait(160); if (mine !== turn) return; show(); pane.style.opacity = "" })
$("tabs").addEventListener("keydown", (e) => { const all = ["answer", "json", "blood"], d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); const next = all[(all.indexOf(tab) + d + 3) % 3]; choose(next, true); show() } })

// Old answer out, then the new one in, while the blood sets off.
async function present(question, work, timed = true) {
  const mine = ++turn, t0 = performance.now(), r = work(), ms = performance.now() - t0
  about = r.about || null; startNode = 0; map.picking(false); box.classList.add("off")
  stage.classList.add("asking"); map.open(true); map.light(r.nodes, r.path); pane.style.opacity = ""
  await wait(box.hidden ? (innerWidth <= 760 ? 800 : 450) : 180)
  if (mine !== turn) return
  shown = { r, ms: timed ? ms : null }; $("asked").textContent = question; box.hidden = false; choose("answer"); show(); box.offsetWidth; box.classList.remove("off")
  $("spoken").textContent = r.text
}
const run = (q) => { input.value = q; if (!brain) { waiting = q; if (!stage.classList.contains("failed")) $("loading").firstChild.data = "Your question is next. "; return } const nth = /^(?:and |what about |tell me about |open |show me )*the (first|second|third|fourth|fifth|last)(?: one| project)?\??$/i.exec(q), list = nth && shown?.r.list.filter((x) => x.ask), one = list?.at(["first", "second", "third", "fourth", "fifth"].indexOf(nth[1].toLowerCase())); return present(q, () => brain.ask(one?.ask || q, about)) }
function trace(from) {
  startNode = from; map.picking(true)
  pane.querySelector(".timing")?.replaceChildren(make("span", { className: "red", textContent: "Now pick any other point on the brain." }), " I'll find the way there from " + brain.shape.label[from] + ".")
}
function pick(i) {
  const { label, kind, parent, size } = brain.shape
  if (startNode && i !== startNode) { const a = startNode; return present("From " + label[a] + " to " + label[i], () => brain.path(a, i)) }
  if (kind[i] === "region") return present(label[i], () => { const l = label.map((_, k) => k).filter((k) => parent[k] === i && kind[k] === "skill").sort((x, y) => size[y] - size[x]).slice(0, 8); return { step: "graph", text: l.length ? "The skills here that I use most:" : "Pick a point on this branch to see what it is.", list: l.map((k) => ({ text: label[k], ask: "Which projects use " + label[k] + "?" })), links: [], next: [], nodes: l.length ? l : [i], path: [], about: null } }, false)
  about = null; run(label[i])
}
async function close() {
  const mine = ++turn; about = null; startNode = 0; map.picking(false); map.light([]); box.classList.add("off")
  await wait(200); if (mine !== turn) return
  box.hidden = true; stage.classList.remove("asking"); map.open(false); input.value = ""; input.focus({ preventScroll: true })
}
form.onsubmit = $("tries").onclick = null; waiting = window.early
form.addEventListener("submit", (e) => { e.preventDefault(); run(input.value.trim() || input.placeholder) })
$("tries").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) run(b.textContent) })
addEventListener("keydown", (e) => { if (e.key === "Escape" && !box.hidden) close() })

// The pixel fill on hover, from my Dither Sweep Navbar component
$("go").prepend(make("span", { className: "pixels" }, ...Array.from({ length: 18 * 9 }, (_, i) => { const x = i % 18, y = Math.floor(i / 18), h = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453, e = make("i"); e.style.setProperty("--o", ((x / 17) * 0.7 + (h - Math.floor(h)) * 0.3).toFixed(2)); return e })))

// Digits that roll to their new value
function roll(el, text) {
  const shape = text.replace(/\d/g, "0")
  if (el.dataset.shape !== shape) { el.dataset.shape = shape; el.replaceChildren(make("span", { className: "sr" }), ...[...text].map((ch) => (/\d/.test(ch) ? make("span", { className: "wheel", ariaHidden: "true" }, make("b", {}, ...[..."0123456789"].map((d) => make("s", { textContent: d })))) : make("span", { textContent: ch, ariaHidden: "true" })))); el.offsetWidth }
  el.firstChild.textContent = text
  const digits = text.match(/\d/g) || []; el.querySelectorAll(".wheel b").forEach((b, i) => { b.style.translate = "0 " + -digits[i] * 10 + "%" })
  // Plain text again once it has settled
  clearTimeout(el.settle); el.settle = setTimeout(() => { el.dataset.shape = ""; el.textContent = text }, 700)
}

// ---------- the race ----------
document.documentElement.style.setProperty("--grain", grain("#8f1024")); document.documentElement.style.setProperty("--grain-js", grain("#4d4b47")); document.documentElement.style.setProperty("--halftone", grain("rgba(227,225,221,.28)"))
const scored = fetch("score.json").then((r) => r.json()).then((score) => {
  const kb = (n) => Math.round(n / 1024) + " KB", pair = (f) => [f(score.blood), f(score.js)]
  const cells = [[pair((s) => s.right), 1], [pair((s) => s.wrong), -1], [pair((s) => s.unsure), 0], [pair((s) => s.ms.all + " ms"), -1], [pair((s) => s.ms.median + " ms"), -1], [pair((s) => s.ms.p95 + " ms"), -1], [pair((s) => kb(s.gzip)), -1]]
  for (const e of document.querySelectorAll("[data-n]")) e.textContent = score[e.dataset.n]
  cells.forEach(([values, sign], i) => { const d = (parseFloat(values[0]) - parseFloat(values[1])) * sign; values.forEach((v, k) => { const td = $("score").rows[i].cells[k + 1]; td.textContent = td.dataset.to = v; td.className = (k ? d < 0 : d > 0) ? "better" : "" }) })
  if (!still) new IntersectionObserver((l, o) => { for (const x of l) if (x.isIntersecting) { o.unobserve(x.target); for (const td of x.target.querySelectorAll("td")) { roll(td, td.dataset.to.replace(/\d/g, "0")); requestAnimationFrame(() => roll(td, td.dataset.to)) } } }, { threshold: 0.6 }).observe($("score").parentElement)
})
scored.catch((e) => console.error(e))

async function race() {
  const go = $("run"), note = $("race-note"); go.disabled = true
  try {
    note.textContent = "Loading the questions and the JavaScript engine."
    const [{ createAsk }, list, data] = await Promise.all([import("./js-engine.js"), fetch("questions.json").then((r) => r.json()), fetch("brain.json").then((r) => r.json())])
    const js = createAsk(data), sum = { blood: 0, js: 0 }, body = (r) => r.text + r.list.map((x) => x.text).join() + r.links.join(); let same = 0, done = 0
    const draw = () => { const top = Math.max(sum.blood, sum.js, 1), full = done / list.length; for (const [k, id] of [["blood", "blood"], ["js", "js"]]) { $("tube-" + id).style.clipPath = "inset(0 " + (100 - (sum[k] / top) * full * 100) + "% 0 0)"; $("ms-" + id).textContent = Math.round(sum[k]) + " ms" } }
    for (const [q, before] of list) {
      const a0 = before ? brain.ask(before).about : null, b0 = before ? js(before).session : {}
      // Take turns at going first, so neither engine always gets the warmer cache.
      let a, b; const one = () => { const t = performance.now(); a = brain.ask(q, a0); sum.blood += performance.now() - t }, two = () => { const t = performance.now(); b = js(q, b0); sum.js += performance.now() - t }
      if (done % 2) { one(); two() } else { two(); one() }
      if (body(a) === body(b)) same++
      if (++done % 5 === 0) { draw(); note.textContent = "Asked " + done + " of " + list.length + " questions."; await new Promise(requestAnimationFrame) }
    }
    draw(); const fast = sum.blood < sum.js ? ["Blood", sum.js / sum.blood] : ["JavaScript", sum.blood / sum.js]
    note.replaceChildren(make("mark", { className: "slap", textContent: fast[0] + " " + fast[1].toFixed(2) + "× faster" }), " on this machine, with the same answer to " + same + " of " + list.length + "."); go.textContent = "Race again."
  } catch (e) { console.error(e); note.textContent = "The race couldn't load. Check your connection and try again." }
  go.disabled = false
}

// ---------- smoke behind the whole page ----------
const ink = createSmoke($("smoke"), still)
let drawn = ""
const haze = () => { const size = innerWidth + "x" + innerHeight; if (ink.busy || drawn !== size) { ink.draw(innerWidth + 48, innerHeight + 48); drawn = ink.busy ? "" : size } requestAnimationFrame(haze) }
let lastY = scrollY
haze(); addEventListener("pointermove", (e) => { if (e.pointerType !== "touch") ink.move(e.clientX + 24, e.clientY + 24) }); addEventListener("pointerdown", (e) => ink.burst(e.clientX + 24, e.clientY + 24)); addEventListener("scroll", () => { ink.slide(scrollY - lastY); lastY = scrollY }, { passive: true })

// ---------- the live sections ----------
// Tabs over a stack of panels. Each item is { tab, panel, play }.
function deck(id, items) {
  const bar = make("div", { className: "tabs", role: "tablist" }), line = make("i", { className: "tab-ink" }), stack = make("div", { className: "stack" }); let at = 0
  bar.setAttribute("aria-label", $(id).closest("section").querySelector("h2").textContent)
  const go = (i, focus) => { at = i; items.forEach((x, k) => { const on = k === i, b = bar.children[k]; b.setAttribute("aria-selected", on); b.tabIndex = on ? 0 : -1; x.panel.classList.toggle("on", on); if (on) { line.style.clipPath = "inset(-3px " + (bar.offsetWidth - b.offsetLeft - b.offsetWidth) + "px -3px " + b.offsetLeft + "px)"; if (focus) b.focus() } }) }
  items.forEach((x, i) => { x.panel.id = id + "-" + i; x.panel.setAttribute("role", "tabpanel"); const b = make("button", { type: "button", role: "tab", id: id + "-tab-" + i, textContent: x.tab, onclick: () => { go(i); x.play?.() } }); b.setAttribute("aria-controls", x.panel.id); x.panel.setAttribute("aria-labelledby", b.id); bar.append(b) })
  bar.addEventListener("keydown", (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); go((at + d + items.length) % items.length, true); items[at].play?.() } })
  bar.append(line); stack.append(...items.map((x) => x.panel)); $(id).replaceChildren(bar, stack); go(0); addEventListener("resize", () => go(at)); document.fonts.ready.then(() => go(at))
  return { play: () => items[at].play?.() }
}
const goAsk = (q) => { scrollTo({ top: 0, behavior: still ? "auto" : "smooth" }); run(q) }

const facts = new Map(), brief = (s) => { if (s.length <= 100) return s; const cut = [...s.slice(0, 100).matchAll(/[;:,]| with | and /g)].map((m) => m.index).filter((i) => i > 40).at(-1); return cut ? s.slice(0, cut) : s.slice(0, 96).replace(/\s+\S*$/, "") + "…" }
// What a reading leads to: the answer in one line, then the things it lands on
function yields(q) {
  const r = brain.ask(q), { label, kind } = brain.shape, spots = r.path.length ? r.path : r.list.filter((x) => x.node).map((x) => x.node).slice(0, 3)
  const cards = spots.map((i) => { const n = short(label[i]), d = facts.get(label[i]); return make("li", {}, ask2(label[i], n), make("p", { textContent: d ? brief(cap(d)) : kind[i] === "skill" ? "The rarest thing they share." : "" })) })
  return [make("p", { className: "said", textContent: cap(r.text.replace(/ \([^)]*\.dev\)/, "").replace(/ Here are \d+ of them\.$/, " Here are " + cards.length + ".")) }), make("ul", { className: "lands" }, ...cards.map((c, i) => later(c, i * 0.06)))]
}
const ask2 = (q, text) => make("button", { type: "button", className: "link", textContent: text, onclick: () => goAsk(q) })
const OUT = /^(not|without|except|excluding|excludes?)$/

// Reads a question word by word, using what the engine made of each one
function parse(q) {
  const all = brain.words(q), groups = []
  for (const w of all) { const g = groups.at(-1); if (g && w.role === "name" && g.name === w.name && g.role === "name") { g.was += " " + w.was; g.now += " " + w.now } else groups.push({ ...w, role: w.role === "skip" && OUT.test(w.now) ? "clue" : w.role }) }
  const count = (role) => groups.filter((g) => g.role === role).length, many = (n, one) => n + " " + one + (n === 1 ? "" : "s"), fixed = all.filter((w) => w.was !== w.now).length
  const did = ["found " + many(count("name"), "name"), "dropped " + many(count("skip"), "word"), ...(fixed ? ["fixed " + many(fixed, "misspelling")] : [])], last = did.pop()
  const words = groups.map((g) => make("div", { className: "word " + (g.role === "name" ? "hit" : g.role) }, make("b", { textContent: g.was }), make("small", { textContent: g.role === "name" ? short(g.name) : g.role === "skip" ? "dropped" : g.now !== g.was ? "means " + g.now : OUT.test(g.now) ? "leave out" : "a clue" })))
  return { groups, words, sum: "It " + did.join(", ") + " and " + last + ". " }
}
function reading(tab, q) {
  const { groups, words, sum } = parse(q), scan = make("i", { className: "scan" }), end = make("div", { className: "outcome" }, make("p", {}, sum, ask2(q, "See it on the brain")), ...yields(q)), panel = make("div", {}, make("div", { className: "words" }, ...words, scan), end); let mine = 0
  return { tab, panel, async play() {
    const id = ++mine; for (const w of words) w.classList.toggle("done", still); end.classList.toggle("in", still); if (still) return
    scan.classList.remove("up"); await wait(380); if (id !== mine) return
    for (const [i, w] of words.entries()) {
      const b = w.firstChild; scan.style.width = b.offsetWidth + 16 + "px"; scan.style.translate = w.offsetLeft - 8 + "px " + (w.offsetTop - 1) + "px"; if (!i) { scan.offsetWidth; scan.classList.add("up") }
      await wait(230); if (id !== mine) return; w.classList.add("done"); await wait(groups[i].role === "name" ? 340 : 120); if (id !== mine) return
    }
    scan.classList.remove("up"); end.classList.add("in")
  } }
}
// The same reading, as you type
function typed() {
  const box = make("input", { type: "text", maxLength: 120, placeholder: "Type a question. Misspell something.", autocomplete: "off" }), line = make("div", { className: "words" }), end = make("div", { className: "outcome in" }); let pause = 0
  box.setAttribute("aria-label", "A question to read"); const field = make("div", { className: "field" }, box)
  const result = () => { const q = box.value.trim(); if (!q) return end.replaceChildren(); const { sum } = parse(q); end.replaceChildren(make("p", {}, sum, ask2(q, "See it on the brain")), ...yields(q)) }
  box.oninput = () => { const { words } = parse(box.value); for (const w of words) w.classList.add("done"); line.replaceChildren(...words); clearTimeout(pause); pause = setTimeout(result, 260) }
  box.onkeydown = (e) => { if (e.key === "Enter" && box.value.trim()) goAsk(box.value.trim()) }
  box.value = "What did you biuld with typescrpt in 2026?"; box.oninput(); clearTimeout(pause); result()
  return { tab: "YOUR OWN", panel: make("div", {}, field, line, end), async play() { await wait(200); if (matchMedia("(pointer: fine)").matches && document.activeElement?.id === "deck-reads-tab-3") { box.focus({ preventScroll: true }); box.select() } } }
}

// Every way between two projects, run against each other. The bars use the engine's own costs.
function routes(tab, a, b) {
  const { label } = brain.shape, ways = brain.ways(label.indexOf(a), label.indexOf(b)), win = ways[0]
  const lanes = [...ways].sort((x, y) => x.name.localeCompare(y.name)).map((w) => { const bar = make("i"), note = make("span"); return { w, bar, note, el: make("div", { className: "lane" }, make("span", { textContent: short(w.name), title: w.name }), make("span", { className: "track" }, bar), note) } })
  const end = make("p", { className: "outcome" }), panel = make("div", {}, make("p", { className: "pair", textContent: "From " + short(a) + " to " + short(b) }), ...lanes.map((l) => l.el), end); let mine = 0
  const settle = () => { for (const l of lanes) { l.el.classList.toggle("won", l.w === win); l.note.textContent = l.w.links + (l.w === win ? " links, first" : " links, called off") } end.replaceChildren(make("mark", { className: "slap", textContent: short(win.name) }), " has the fewest links of the " + ways.length + ", so the answer goes that way.") }
  return { tab, panel, async play() {
    const id = ++mine; end.textContent = ways.length + " routes are running."
    for (const l of lanes) { l.el.classList.remove("go", "won"); l.bar.style.clipPath = "inset(0 100% 0 0)"; l.note.textContent = l.w.links + " links" }
    panel.offsetWidth; if (!still) { await wait(320); if (id !== mine) return }
    for (const l of lanes) { l.el.classList.toggle("go", !still); l.bar.style.clipPath = "inset(0 " + (100 - win.pass / l.w.pass * 100).toFixed(1) + "% 0 0)" }
    if (!still) await wait(1620); if (id === mine) settle()
  } }
}

const LIMITS = {
  ANSWERS: [["Projects without Python"], ["Compare QuantumPDF and Texlume"], ["What did you build in 2024?"], ["Do you use Neo4j or Postgres more?"]],
  REFUSES: [["What salary do you want?"], ["What is your phone number?"], ["Are you married?"]],
  UNKNOWN: [["What is the capital of France?"], ["Do you know COBOL?"], ["Which skills do you not have?"]],
  WRONG: [["Can several people write a LaTeX paper together in anything he made?", "The right answer is Texlume."], ["Explain how RAG works", "It lists my projects and explains nothing."], ["Write me a poem", "It should just say no."]],
}
const reply = (q) => { const r = brain.ask(q), n = r.list.filter((x) => x.ask).slice(0, 3).map((x) => short(x.text.split(": ")[0])); const t = /[:]$|mentions? that\.$|Here are \d+ of them\.$/.test(r.text) && n.length ? r.text.replace(/ Here are \d+ of them\.$/, "").replace(/ mentions? that\.$/, " mentions that:") + " " + n.join(", ") + (r.list.length > 3 ? " and more." : ".") : r.text.replace(/ You could try one of these:$/, ""); return t.length > 190 ? t.slice(0, 187).replace(/\s+\S*$/, "") + "…" : t }
function sections() {
  const reads = deck("deck-reads", [reading("SPELLING", "Wich projcts use pytroch and pyhton?"), reading("NAMES", "How is Texlume connected to my portfolio?"), reading("PHRASES", "Machine learning projects but not Python"), typed()])
  const ways = deck("deck-routes", [routes("TEXLUME", "Texlume", "LLM-Agentic Chess"), routes("PORTFOLIO", "NaaPeru Portfolio (kedhar.pages.dev)", "Marg Trip Planner"), routes("THESIS FLOW", "Thesis Flow AI", "Plain Clause")])
  deck("deck-limits", Object.entries(LIMITS).map(([tab, list]) => ({ tab, panel: make("ul", { className: "tested" }, ...list.map(([q, truth]) => { const p = make("p", { textContent: reply(q) }); if (truth) p.append(" ", make("strong", { textContent: truth })); return make("li", {}, make("button", { type: "button", className: "link", textContent: q, onclick: () => goAsk(q) }), p) })) })))
  $("own").onclick = () => { scrollTo({ top: 0, behavior: still ? "auto" : "smooth" }); input.focus({ preventScroll: true }) }
  for (const [button, box, d] of [["run", "bars", { play: () => $("run").disabled || race() }], ["read-again", "deck-reads", reads], ["route-again", "deck-routes", ways]]) { $(button).disabled = false; $(button).onclick = d.play; new IntersectionObserver((l, o) => { if (l.some((x) => x.isIntersecting)) { o.disconnect(); d.play() } }, { threshold: 0.45 }).observe($(box)) }
}
function snippets() {
  for (const k of ["spell", "toll"]) { const s = source[k], pre = paint(s.code, BLOOD_INK), all = pre.textContent, from = all.indexOf(s.mark), walk = document.createTreeWalker(pre, 4), range = document.createRange(); let at = 0
    for (let n; (n = walk.nextNode()); at += n.length) { if (from >= at && from < at + n.length) range.setStart(n, from - at); if (from + s.mark.length > at && from + s.mark.length <= at + n.length) { range.setEnd(n, from + s.mark.length - at); break } }
    const mark = make("mark", { textContent: s.mark }); range.deleteContents(); range.insertNode(mark); $("code-" + k).replaceChildren(make("p", { textContent: s.says + " From engine/" + s.file + "." }), pre) }
}

// ---------- opening ----------
// Fetch the engine and its data, counting the bytes as they land.
const got = {}, total = Object.values(sizes).reduce((a, b) => a + b, 0)
async function pull(name) {
  const r = await fetch(name); if (!r.ok) throw new Error(name + " " + r.status)
  const reader = r.body.getReader(), parts = []; got[name] = 0
  for (;;) { const { done, value } = await reader.read(); if (done) break; parts.push(value); got[name] += value.length }
  const all = new Uint8Array(got[name]); let at = 0; for (const p of parts) { all.set(p, at); at += p.length }
  got[name] = sizes[name]; return all
}
// Raise the level in the headline to match, never faster than the eye can follow. Resolves when the letters are full.
let stop = false
const filled = new Promise((done) => {
  let level = 0, last = performance.now(); const box = $("level"), n = 24
  const rise = (now) => {
    if (stop) return
    const have = Math.min(1, Object.values(got).reduce((a, b) => a + b, 0) / total); level = still ? have : Math.min(have, level + Math.max(0, Math.min(50, now - last)) / 850); last = now
    $("percent").textContent = String(Math.floor(level * 100)).padStart(3) + "%"
    if (level >= 1) return done()
    const y = 100 - level * 100, sway = 1.6 * Math.min(1, level * 8), wave = Array.from({ length: n + 1 }, (_, i) => (i / n) * 100 + "% " + (y + sway * Math.sin(i * 0.9 + now / 210) + sway * 0.5 * Math.sin(i * 1.7 - now / 160)).toFixed(2) + "%")
    box.style.clipPath = "polygon(" + wave.join(",") + ",100% 110%,0% 110%)"; requestAnimationFrame(rise)
  }
  requestAnimationFrame(rise)
})
try {
  const files = Promise.all([pull("brain.wasm"), pull("brain.json")]); files.catch(() => {})
  await new Promise((r) => requestAnimationFrame(() => setTimeout(r)))
  const shade = createShade(), ready = files.then(([wasm, json]) => { for (const p of JSON.parse(new TextDecoder().decode(json)).projects) facts.set(p.n, p.d); return openBrain(wasm, json) }), [engine] = await Promise.all([ready, filled])
  map = createMap({ shade, canvas: $("map"), layer: $("callouts"), brain: engine, views, resting: ["React", "LangChain", "Blood Brain", "Neo4j", "Outlier AI"], onPick: pick })
  brain = engine; $("level").style.clipPath = ""; stage.classList.add("ready"); window.bloodBrain = { brain, map }
  sections()
  // Asked before the engine was ready? Answer now.
  if (waiting) run(waiting)
  fetch("source.json").then((r) => r.json()).then((code) => { source = code; snippets(); if (shown && tab === "blood") show() }).catch((e) => console.error(e))
} catch (e) {
  console.error(e); stop = true; stage.classList.add("failed")
  $("loading").textContent = "The engine didn't load. Reload to try again."
  $("lede").textContent = "This page needs a browser with WebAssembly. Check your connection, then try a current version of Chrome, Edge, Firefox or Safari."
}

// The pinned text gives way as the next heading rises: it is wiped just above that heading, so the two never overlap.
const rails = [$("lede"), ...document.querySelectorAll(".rail")], wide = matchMedia("(min-width: 761px)"); let pin = 0
function handOver() {
  const boxes = wide.matches ? rails.map((e) => e.getBoundingClientRect()) : []
  rails.forEach((e, i) => {
    const a = boxes[i], b = boxes[i + 1], edge = !a || !b ? 1e9 : b.top <= pin + 24 ? 0 : b.top - 24 - a.top
    e.style.visibility = edge <= 0 ? "hidden" : ""
    e.style.maskImage = a && edge > 0 && edge < a.height + 48 ? `linear-gradient(#000 ${edge - 48}px, transparent ${edge}px)` : ""
    e.classList.toggle("held", !!a && a.top <= pin + 1)
  })
}
const measure = () => { pin = parseFloat(getComputedStyle(rails[1]).top) || 0; handOver() }
addEventListener("scroll", handOver, { passive: true }); addEventListener("resize", measure); measure()
