// Answers questions from Kedhar's own data. No model, no server, no network calls.
//   const ask = createAsk(data);  const reply = ask("Which projects use React?", session)
// reply = { step, text, list, links, next, matched, score, session }
//   step: "saved" (a stored answer), "graph" (built from the facts), "private" or "unknown"
export function createAsk(data) {
  const ALIAS = { whn: "when", hw: "how", wich: "which", abt: "about", youve: "you have", youd: "you would", youll: "you will", theyre: "they are", weve: "we have", were: "were", id: "i would", ill: "i will", youre: "you are", hes: "he is", ive: "i have", havnt: "have not", u: "you", edu: "education", wrk: "work", nw: "now", wher: "where", y: "why", abt: "about", ppl: "people", ur: "your", pls: "please", plz: "please", im: "i am", whats: "what is", wht: "what", wat: "what", waht: "what", hows: "how is", whos: "who is", wheres: "where is", wanna: "want to", dont: "do not", doesnt: "does not", didnt: "did not", isnt: "is not", havent: "have not", hasnt: "has not", wasnt: "was not", arent: "are not", wouldnt: "would not", cant: "can not", fav: "favourite", favorite: "favourite", color: "colour", colors: "colours", behavior: "behaviour", specialize: "specialise", specialization: "specialisation", proj: "project", projs: "projects", tech: "technology", techs: "technologies", uni: "university", info: "information", hii: "hi", helo: "hello", thx: "thanks", ty: "thanks" }
  const STOP = new Set("a an the is are was were be been being am do does did done have has had having will would could can may might shall should to of in on at for from with by as into about and or but if then than so i me my mine you your yours yourself he him his she her they them their it its this that these those there here we us our what which who whom whose when where why how please tell show give list name say let know kedhar kedhareswer hey hi just really actually ever any some all every each much many more most lot also too very kind sort type stuff thing things something anything everything one ones get got go going want need like see find out up not no yes ok okay now currently today bit quick quickly detail details explain describe information mean using through honestly exactly usually normally lately ever never ago else another other others over new few several bit pretty quite maybe perhaps basically generally typically yet somewhere anywhere someone somebody anyone people person us guys sir madam happened happen cover covers covering involve involves support supports help helps look looks looking sound sounds seem seems heard wondering wonder curious interested please currently recently specifically especially around under before after again already still even though while because during without within away along across behind really kinda sorta hello dear thanks good great nice cool well sure okay away take takes come comes put keep try tried use uses used day days time times year years whole actual exact certain various different same particular possible able ability way ways part parts lot".split(" ").filter((w) => !"good great nice cool well sure hello thanks people person time try tried use uses used day days year years recently interested curious ability different help looking new".split(" ").includes(w)))
  const SAME = {}
  for (const [root, list] of Object.entries({ build: "built made make create created develop developed wrote ship shipped", project: "app apps application applications", work: "job career employment employer company experience", study: "studied degree education university college graduate graduated graduation school qualification", resume: "cv", email: "mail", hobby: "pastime", contact: "reach connect", hire: "recruit", skill: "skilled ability talent strength expertise", stack: "technology framework tool library", course: "certificate certification certified training cert class", speak: "spoken talk", start: "begin began started", finish: "finished complete completed", goal: "aim ambition aspiration plan", personality: "trait character", joke: "funny", hometown: "", age: "old", recent: "latest newest", favourite: "best greatest top", hard: "toughest difficult challenging hardest", code: "repo repository source", live: "demo", site: "website", link: "url", achievement: "accomplishment award proud proudest", colour: "" })) for (const w of [root, ...list.split(" ")]) if (w) SAME[w] = root
  const PLAIN = new Set("world would first second third class table order white black green water light match price stock covers cover count house place point right wrong small large group human space north south paper money power women study watch white whose worth write years young today night month hours heart hello happy front floor field event early earth dream drive doubt death child chain cause carry bring break brand block begin beach basic aware avoid apply angle allow agree again above about spend sport stage stand state steel stick still store storm style sugar thank their theme there these think those three throw title total touch tough tower track trade train treat trend trial trust truth twice until upper usual value video visit voice waste weird whole wider candidate customer doctor friend future ground market member minute mother moment nature office parent people period person public reason record result return school season second secret series server should simple single sister social source spring square street strong summer switch system taught travel twenty weight window winter within wonder better bigger faster cheaper weather recipe capital country president football cricket coffee dinner lunch movie movies hospital drone delivery music camera screen button thoughts thought taking talking math maths sports phone laptop driver driving flight hotel".split(" "))
  const FILL = new Set("compare compared seriously tweak ran place option options taken formal formally couple lines line sentence sentences short brief bother bothered hate run running own small bigger straight actual thingy whatever called name somewhere related combine combining combined both together worth proves prove proof anywhere overall roughly btw bro bruh dude stuff sort main another every sit sits shelf tend usual myself hoping wants wanted looking new good great nice people person day days year years recently interested curious different help looking friend friends team anything candidate lately genre student starting thing quick quickly simple simply own personal real really".split(" "))
  const has = (o, k) => Object.prototype.hasOwnProperty.call(o, k)
  const stem = (w) => {
    if (has(SAME, w)) return SAME[w]
    let s = w; if (s.length > 4 && s.endsWith("ies")) s = s.slice(0, -3) + "y"; else if (s.length > 3 && s.endsWith("s") && !/(ss|us|is)$/.test(s)) s = s.slice(0, -1)
    if (has(SAME, s)) return SAME[s]
    if (s.length > 5 && s.endsWith("ing")) { s = s.slice(0, -3); if (has(SAME, s)) return SAME[s]; if (has(SAME, s + "e")) return SAME[s + "e"] } else if (s.length > 5 && s.endsWith("ed")) s = s.slice(0, -2)
    return has(SAME, s) ? SAME[s] : s.replace(/e$/, "")
  }
  // Set phrases whose words mean something else one by one
  const PHRASES = [[/\b(tech|technical) fest\b/g, "codefest"], [/\b(team lead|team leader|led a team|leadership role)\b/g, "aiesec"], [/\bbrag about\b/g, "biggest achievement"], [/\bin the first place\b/g, ""], [/\b(top|main|strongest|key) areas\b/g, "skills"], [/\b(put together|put this together)\b/g, "built with"], [/\bthis (portfolio|site|website)( site)?( itself)?\b|\b(the )?kedhar\.pages\.dev( one)?\b/g, "naaperu"], [/\b(best|good) at(?=[, ]*(overall|honestly)?[?.! ]*$)/g, "strengths"], [/\b(get up to )?(when|while) (you're|you are|he's|he is|youre) not (coding|working|building)\b/g, "hobbies"], [/\boriginally from\b/g, "hometown"], [/\bproject ideas?\b/g, "ideas"], [/\bfav(ou?rite)? lang\b/g, "favourite language"]]
  for (const w of [...FILL, "want"]) { FILL.add(w); FILL.add(stem(w)) }
  const words = (t) => PHRASES.reduce((x, [a, b]) => x.replace(a, b), String(t).normalize("NFKC").toLowerCase().replace(/[‘’]/g, "'")).replace(/\b(what|how|who|where|it|that|there)'s\b/g, "$1 is").replace(/'s\b/g, "").replace(/'/g, "").replace(/[^\p{L}\p{N}+#.]+/gu, " ").replace(/\.(?!\w)/g, " ").split(" ").filter(Boolean).map((w, i, all) => (w === "r" && (/^(what|wat|how|who|where|why|when|we|they|u|you)$/.test(all[i - 1] || "") && /^(u|ur|you|your|we|they|the)$/.test(all[i + 1] || "")) ? "are" : w)).flatMap((w) => (has(ALIAS, w) ? ALIAS[w].split(" ") : [w]))
  const squash = (s) => s.toLowerCase().replace(/[^\p{L}\p{N}+#]/gu, "")
  const content = (ws) => ws.filter((w) => !STOP.has(w)).map(stem)

  // ---------- names of things ----------
  const names = new Map(), things = []
  const COMMON = new Set("r ci gan fern ledger pillar thebook filtering grayscale tracking careers leadership citations deployment embeddings chunking volunteering preprocessing prompting scrum slack express flask rust starlette convex game games cloud agents detection expo reflex turso marg prism markdown spreadsheets git node".split(" "))
  const learn = (text, t) => { const k = squash(text); if (!k) return; const at = names.get(k) || []; if (!at.includes(t)) at.push(t); names.set(k, at) }
  const thing = (type, x, extra = []) => { const t = { type, x, name: x.n }; things.push(t); learn(x.n, t); learn(x.n.replace(/\s*\([^)]*\)/g, ""), t); for (const a of extra) learn(a, t); return t }
  for (const p of data.projects) thing("project", p, p.also)
  for (const x of data.topics) thing("skill", x, x.also)
  for (const c of data.courses) thing("course", c)
  for (const i of data.ideas) thing("idea", i)
  const orgs = new Map(); for (const c of data.courses) if (c.o) { const n = c.o.replace(/\s*\(.*/, "").replace(/ via .*/, "").replace(/, LPU$/, ""); orgs.set(n, [...(orgs.get(n) || []), c]) }
  const SHORT = { "AIESEC in Jalandhar": ["aiesec"], "Infosys Springboard": ["infosys"], "IBM / Cognitive Class": ["cognitive class"], "GeeksforGeeks Student Chapter": ["geeksforgeeks", "gfg"], "Aurora CodeFest 2021": ["aurora codefest", "aurora", "codefest"], "AWS APAC": ["forage"], "Reliance Foundation Skilling Academy": ["reliance foundation", "reliance"] }
  for (const [n, list] of orgs) thing("teacher", { n, list }, SHORT[n] || [])
  for (const o of new Set(data.jobs.map((j) => j.o))) thing("job", { n: o, list: data.jobs.filter((j) => j.o === o) }, { DiligenceVault: ["dv"], "Outlier AI": ["outlier"], upGrad: ["upgrad campus"] }[o])
  const AREAS = {}; for (const t of data.topics) (AREAS[t.a] ??= []).push(t)
  for (const [k, a] of Object.entries({ frontend: "Frontend and design", backend: "Backend and real time", database: "Databases", databases: "Databases", security: "Security", devops: "Git, CI/CD, cloud and testing", testing: "Git, CI/CD, cloud and testing" })) if (AREAS[a]) learn(k, { type: "area", name: a, x: { n: a, list: AREAS[a] } })

  // ---------- stored answers ----------
  const plain = (ws) => ws.filter((w) => !FILL.has(w) && !/^(so|and|but|well|exactly|honestly|actually|really|just|currently|now|then|please|yet|ever|lately|maybe|perhaps|still|already|again|quite|pretty|also|hey|hi|ok|okay|usually|normally|basically|kinda)$/.test(w)).join(" ")
  const stored = [], count = new Map()
  data.saved.forEach((s, i) => { for (const q of s.q) { const w = words(q); stored.push({ i, q, all: new Set(w), key: w.join(" "), bare: plain(w), c: new Set(content(w).filter((x) => !FILL.has(x))) }) } })
  for (const s of stored) for (const w of s.c) count.set(w, (count.get(w) || 0) + 1)
  const weight = (w) => (count.has(w) ? Math.log(1 + stored.length / (1 + count.get(w))) : 4)
  const sum = (set) => { let n = 0; for (const w of set) n += weight(w); return n }
  // Every word that belongs to one stored answer: its questions and the answer itself
  const vocab = data.saved.map((x) => new Set([...x.q, x.a].flatMap((t) => content(words(t)))))
  const overlap = (a, b) => { let n = 0; for (const w of a) if (b.has(w)) n++; return n / (a.size + b.size - n || 1) }
  const closest = (c, all) => {
    const best = new Map(), every = [], mine = sum(c); if (!c.size) return stored.map((s) => ({ i: s.i, q: s.q, score: overlap(all, s.all) * (s.c.size > 1 ? 0.5 : 1.25) })).sort((a, b) => b.score - a.score).filter((x, n, l) => l.findIndex((y) => y.i === x.i) === n)
    for (const s of stored) { let hit = 0; for (const w of c) if (s.c.has(w)) hit += weight(w); if (!hit) continue; const score = (2 * hit) / (mine + sum(s.c)) * 0.92 + 0.12 * overlap(all, s.all), old = best.get(s.i); every.push({ i: s.i, score }); if (!old || score > old.score) best.set(s.i, { i: s.i, q: s.q, score }) }
    const out = [...best.values()].sort((a, b) => b.score - a.score), first = every.sort((a, b) => b.score - a.score).slice(0, 4)
    if (out[0]) out[0].agree = first.filter((x) => x.i === out[0].i).length
    return out
  }

  // ---------- spelling ----------
  const TALK = new Set("link url live demo try code github visit open site stack technology written powered database when start date year long recent finish status deployed deploy ready progress pending launched launch feature function functionality capable capability why story reason inspired inspiration motivation motivated behind idea come far along supposed sale released wrapped available sit sits behind power powers powering run runs running made learn learned learnt lesson taught takeaway project build used use example level good proficient expert well comfortable confident familiar strong skill beginner advanced intermediate rate course workshop number count total touched tried dabbling dabble knowledge strong solid deep skilled fluent work simulation study formally purpose point summary overview main short brief own person personal part someone reach pick choose involve happen language favourite read hear heard world curious check still else working before past far".split(" ").flatMap((w) => [w, stem(w)]))
  const known = new Set([...STOP, ...Object.keys(SAME), ...Object.keys(ALIAS)]), facts = new Set()
  for (const s of stored) for (const w of s.key.split(" ")) known.add(w)
  for (const t of things) for (const w of words([t.name, ...(t.x.also || [])].join(" "))) known.add(w)
  for (const p of data.projects) for (const w of words([p.d, ...p.f].join(" "))) facts.add(w)
  for (const w of "world class table order white black water story light match price stock link links live try github used uses technology technologies features feature status deployed start date year long story reason inspired learned lesson challenge level experienced proficient expert confident comfortable familiar projects courses certificates recent first oldest count number workshop workshops events advanced".split(" ")) known.add(w)
  for (const w of TALK) known.add(w)
  const factual = new Set([...facts].filter((w) => w.length > 5 && !known.has(w)))
  const apart = (a, b, max) => {
    if (Math.abs(a.length - b.length) > max) return 9
    let p2 = [], p = Array.from({ length: b.length + 1 }, (_, i) => i)
    for (let i = 1; i <= a.length; i++) { const r = [i]; for (let j = 1; j <= b.length; j++) { r[j] = Math.min(p[j] + 1, r[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) r[j] = Math.min(r[j], p2[j - 2] + 1) } p2 = p; p = r }
    return p[b.length]
  }
  const spell = (w) => {
    if (w.length < 4 || known.has(w) || PLAIN.has(w) || FILL.has(w) || facts.has(w) || /[\d.+#]/.test(w)) return w
    const max = w.length >= 9 ? 2 : 1; let best = [], d = max + 1
    for (const k of [...known, ...factual]) { if (k.length < 5 || k[0] !== w[0] || (w.length === 4 && k.length !== 5)) continue; const x = apart(w, k, max); if (x > 1 && factual.has(k)) continue; if (x < d) { d = x; best = [k] } else if (x === d && x <= max) best.push(k) }
    return d <= max && new Set(best.map(stem)).size === 1 ? best[0] : w
  }

  // ---------- finding names in a question ----------
  const spot = (ws) => {
    const found = [], taken = new Array(ws.length).fill(false)
    for (let n = Math.min(14, ws.length); n > 0; n--) for (let i = 0; i + n <= ws.length; i++) {
      if (taken.slice(i, i + n).some(Boolean)) continue
      const part = ws.slice(i, i + n), k = squash(part.join("")); let at = names.get(k) || (k.length > 4 && k.endsWith("s") ? names.get(k.slice(0, -1)) : null)
      if (!at && k.length > 6 && n < 5 && !part.every((w) => known.has(w) || PLAIN.has(w))) { const near = []; for (const [x, l] of names) if (x.length > 6 && x[0] === k[0] && apart(k, x, 2) <= (k.length > 9 ? 2 : 1) || (x.length > 6 && x[0] === k[0] && x.length === k.length && [...x].sort().join("") === [...k].sort().join(""))) near.push(l); const all = near.flat(), kin = all.filter((t) => t.type === "project"); if (near.length === 1) at = near[0]; else if (all.length && kin.length === all.length) at = [things.find((t) => t.type === "project" && t.x === byFame(kin.map((k2) => k2.x))[0])] }
      if (!at || (STOP.has(part[0]) && n < 2 && k !== "r")) continue
      found.push({ at, i, n, common: COMMON.has(k) || (k.length < 3 && !["ai", "ml", "js", "ts", "dl", "dv"].includes(k)) }); for (let j = i; j < i + n; j++) taken[j] = true
    }
    return { found: found.sort((a, b) => a.i - b.i), rest: ws.filter((_, i) => !taken[i]) }
  }

  // ---------- writing answers ----------
  const join = (l) => (l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " and " + l.at(-1))
  const many = (n, w) => n + " " + w + (n === 1 ? "" : "s")
  const low = (s) => (/^[A-Z][a-z ]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s)
  const linksOf = (p) => [...(p.live ? [["Live", p.live]] : []), ...(p.code[0] ? [["Code", p.code[0]]] : [])]
  const byFame = (l) => [...l].sort((a, b) => (b.k === "own") - (a.k === "own") || !!b.story - !!a.story || !!b.live - !!a.live || day(b) - day(a))
  const day = (p) => Date.parse("1 " + p.from) || 0
  const say = (step, text, more = {}) => ({ step, text, list: [], links: [], next: [], ...more })
  const credit = { team: " This is a team project or someone else's, and I contributed to it.", course: " I did this as learning or course work.", practice: " This was a practice project.", own: "" }
  const users = (t) => byFame(data.projects.filter((p) => p.t.includes(t)))
  // Broad fields, such as Artificial Intelligence: count projects that use something under them
  const under = {}; for (const t of data.topics) for (const u of t.up || []) (under[u] ??= []).push(t.n)
  const below = (n, seen = new Set()) => { for (const k of under[n] || []) if (!seen.has(k)) { seen.add(k); below(k, seen) } return seen }
  const wide = (n) => { const all = below(n); return byFame(data.projects.filter((p) => p.t.includes(n) || p.t.some((t) => all.has(t)))) }
  const about = (p) => (p.d ? p.n + ": " + low(p.d) + "." : p.n + " is on my project list, but I have no description recorded.")
  const listed = (l, max = 8) => l.slice(0, max).map((p) => ({ text: p.n, href: p.live || p.code[0] || "", ask: "What is " + p.n + "?" }))
  const tail = (l, max = 8) => (l.length > max ? " Here are " + max + " of them." : "")
  const courseText = (c) => c.n + (c.o ? ", from " + c.o : "") + (c.w ? ", " + c.w : "")
  const jobText = (j) => j.n + " at " + j.o + " (" + j.k.toLowerCase() + ", " + (j.z === "now" ? "since " + j.a : j.a + " to " + j.z) + "). " + j.d

  const LINK = /\b(link|links|url|live|demo|try|repo|repository|code|github|source|visit|open)\b/, TECH = /\b(stack|tech|technology|technologies|tools?|frameworks?|librar(y|ies)|languages?|written|built (with|on|in|using)|made (with|of|in)|build with|powered|databases?)\b|\bwhat (does|did|do) .*\buses?\b/
  const WHEN = /\b(when|date|year|long)\b/, STATUS = /\b(finished|finish|status|completed?|done|deployed|ready|progress|pending|launch|launched|abandoned|still|sale|released?|wrapped|how far|far along|available|made yet|get made)\b/, FEATURES = /\bwhat (is|does it) (in|inside|include|contain)\b|\b(features?|functions?|functionality|capable|capabilities)\b|\bwhat can\b|\bcan it\b/
  const WHY = /\bwhat (made|led|pushed) (you|him|kedhar)\b|\b(why|story|reason|inspired|inspiration|motivation|motivated|come up)\b/, LEARNED = /\b(learn|learned|learnt|lessons?|taught|takeaways?)\b/, COURSE = /\b(study|studied|job simulation|simulation|courses?|certificat\w+|certified|trainings?|workshops?|class|classes)\b/, COUNT = /\b(how many|number of|count|total)\b/
  const oddOnes = (rest, extra) => rest.filter((w) => !STOP.has(w) && !FILL.has(w) && !TALK.has(w) && !TALK.has(stem(w)) && !(extra && extra.has(stem(w))))

  // Fields of work, not tools: left out when someone asks what a project was built with
  const BROAD = /^(web development|full-stack development|human-ai interaction|data science|data analysis|artificial intelligence|ai and ml|machine learning|game development|mobile app development|medical ai|task management|project management|generative ai|full-stack delivery)$/i
  const liveOnly = (l, q) => (/\b(live|online|deployed|demos?)\b/.test(q) && /\b(projects|apps|demos)\b/.test(q) ? l.filter((p) => p.live) : l)
  const project = (p, q, rest) => {
    if (rest.length) q = rest.join(" ")
    const asks = /^(can|does|do|is there|will)\b|\bhow many\b|\b(support|supports|offer|include|handle)\b/.test(q)
    const odd = oddOnes(rest, new Set(content(words([p.n, p.d, ...p.f, ...p.t].join(" ")))))
    const more = { links: linksOf(p), next: [["What is " + p.n + " built with?", p.t.length], ["Why did you build " + p.n + "?", p.story], ["What are the features of " + p.n + "?", p.f.length]].filter((x) => x[1]).map((x) => x[0]), about: { type: "project", n: p.n } }
    const lack = (what) => say("graph", what + " What I do have: " + about(p) + (p.by ? " " + p.by : "") + (/not|pending|planned/i.test(p.s) ? " " + p.s + "." : ""), { ...more, list: p.f.map((text) => ({ text })), partial: true })
    if (odd.length) { const r = project(p, " ", rest.filter((w) => !odd.includes(w))); return { ...r, partial: true, text: "I have nothing recorded about \"" + odd.join(" ") + "\" for " + p.n + ". What I do have: " + r.text } }
    if (LEARNED.test(q)) return p.story ? say("graph", "What I learned building " + p.n + ":", { ...more, list: p.story.learned.map((text) => ({ text })) }) : lack("I haven't recorded what I learned from " + p.n + ".")
    if (WHY.test(q)) return p.story ? say("graph", p.story.why, more) : lack("I haven't recorded why I built " + p.n + ".")
    const tools = p.t.filter((t) => !BROAD.test(t))
    if (/\bwhen\b/.test(q) && p.from) return say("graph", "I started " + p.n + " in " + p.from + (p.done ? " and finished it in " + p.done : "") + ".", more)
    if (asks && p.f.length && !/\b(use|uses|built|written|live|online|finished|done|open source|code|link)\b/.test(q)) return say("graph", about(p) + " These are the features I've recorded:", { ...more, list: p.f.map((text) => ({ text })) })
    if (TECH.test(q)) return tools.length ? say("graph", p.n + " uses " + join(tools.slice(0, 14)) + (tools.length > 14 ? ", and more" : "") + ".", more) : lack("I haven't recorded what " + p.n + " was built with.")
    if (FEATURES.test(q)) return p.f.length ? say("graph", "Main features of " + p.n + ":", { ...more, list: p.f.map((text) => ({ text })) }) : lack("I haven't recorded a feature list for " + p.n + ".")
    if (WHEN.test(q)) return p.from ? say("graph", "I started " + p.n + " in " + p.from + (p.done ? " and finished it in " + p.done : "") + ".", more) : lack("I haven't recorded the dates for " + p.n + ".")
    if (STATUS.test(q)) return p.s ? say("graph", p.n + ": " + low(p.s) + (p.done && !/not/.test(p.s) ? ", completed " + p.done : "") + ".", more) : lack("I haven't recorded whether " + p.n + " is finished." + (p.live ? " There is a live version you can open." : ""))
    if (LINK.test(q)) return more.links.length ? say("graph", p.live ? p.n + " is online." + (p.code[0] ? " The code is public too." : "") : "I have no live version recorded for " + p.n + ", but the code is public.", more) : lack("I have no public link for " + p.n + ".")
    return say("graph", about(p) + (p.by ? " " + p.by : credit[p.k] || "") + (/not/.test(p.s) ? " " + p.s + "." : ""), more)
  }
  const skill = (t, q, rest) => {
    const direct = users(t.n), broad = wide(t.n), field = BROAD.test(t.n) || (direct.length < 3 && broad.length > direct.length), l = liveOnly(field ? broad : direct, q), c = data.courses.filter((x) => x.c.includes(t.n)), odd = oddOnes(rest), taken = c.map((x) => ({ text: courseText(x) }))
    const more = { list: l.length ? listed(l) : taken, about: { type: "skill", n: t.n } }
    const have = /^(git|github|version control)$/i.test(t.n) ? "I use it across my projects, and my public code is on GitHub." : l.length ? (field && broad.length > direct.length ? many(l.length, "project") + (l.length === 1 ? " of mine uses " : " of mine use ") + t.n + " or something under it." : "I've used " + t.n + " in " + many(l.length, "project") + ".") + tail(l) : c.length ? "I've done " + many(c.length, "course") + " covering " + t.n + ", but I have no project recorded with it." : t.i ? t.n + " is one of my interests. I have no project recorded with it yet." : t.n + " is on my skills list, but I have no project recorded with it."
    if (odd.length) return say("graph", "I have nothing recorded about \"" + odd.join(" ") + "\". What I do have: " + have, { ...more, partial: true })
    const kids = [...below(t.n)].map((n) => [n, users(n).length]).filter((x) => x[1]).sort((a, b) => b[1] - a[1])
    if (kids.length > 1 && /\b(which|what)\b/.test(q) && !/\b(projects?|apps?|courses?|certificates?|built|build|made|what (is|are))\b/.test(q)) return say("graph", "Under " + t.n + ", these are the ones I've used most:", { ...more, list: kids.slice(0, 8).map(([n, x]) => ({ text: n + ", " + many(x, "project"), ask: "Which projects use " + n + "?" })) })
    if (COURSE.test(q) || LEARNED.test(q)) return c.length ? say("graph", "Courses and events I've done on " + t.n + ":", { ...more, list: taken }) : say("graph", "I have no course recorded on " + t.n + "." + (l.length ? " I have used it in " + many(l.length, "project") + "." : ""), { ...more, partial: true })
    return say("graph", (t.l && !COUNT.test(q) ? "I rate myself " + t.l.toLowerCase() + " in " + t.n + ". " : "") + have, more)
  }

  // ---------- lists and totals ----------
  const lists = (q, c) => {
    const own = data.projects.filter((p) => p.k === "own"), left = (ok) => { const fine = new Set(ok.split(" ").map(stem)); return [...c].filter((w) => !fine.has(w)) }
    const dated = (l) => l.slice(0, 5).map((p) => ({ ...listed([p])[0], text: p.n + ", " + p.from }))
    if (c.has("project") || c.has("build")) {
      const odd = left("project build work live recent finish code number count total far open online deployed person main other different overall side public favourite start plan idea pending unfinished upcoming first oldest earliest last recently used")
      if (!odd.length) {
        if (/\b(not (yet )?(built|finished|started|done|complete)|unfinished|pending|planned|upcoming)\b/.test(q)) return say("graph", "These are planned or not finished yet:", { list: listed(data.projects.filter((p) => /not built|pending/.test(p.s))) })
        if (COUNT.test(q)) return say("graph", "This page covers " + data.projects.length + " projects. " + own.length + " are my own builds, and the rest are course work, practice, team projects or work for others. " + data.projects.filter((p) => p.live).length + " have a live link.", { next: ["What is your latest project?", "What is your favourite project?"] })
        if (/\b(latest|newest|recent|recently|last)\b/.test(q)) return say("graph", "My newest projects by start date:", { list: dated(own.filter((p) => p.from).sort((a, b) => day(b) - day(a))) })
        if (/\b(first|oldest|earliest)\b/.test(q)) return say("graph", "My earliest recorded projects:", { list: dated(own.filter((p) => p.from).sort((a, b) => day(a) - day(b))) })
        if (c.has("live") || /\b(online|deployed)\b/.test(q)) { const l = byFame(data.projects.filter((p) => p.live)); return say("graph", many(l.length, "project") + " have a live link." + tail(l), { list: listed(l) }) }
        if (/\b(projects?|apps?)\b|\bwhat (have|did|do|has) .*\b(built|build|made|make|created)\b/.test(q)) return say("graph", "I've recorded " + own.length + " projects of my own. These are good ones to start with:", { list: listed(byFame(own)), next: ["What is your favourite project?", "What is your latest project?", "How many projects have you done?"] })
      } else if (odd.length <= 3) {
        const l = byFame(data.projects.filter((p) => { const h = new Set(content(words([p.n, p.d, ...p.f, ...p.t].join(" ")))); return odd.every((w) => h.has(w)) }))
        if (l.length) return say("graph", many(l.length, "project") + (l.length === 1 ? " mentions" : " mention") + " that." + tail(l), { list: listed(l) })
      }
    }
    if (c.has("course") || /\b(workshops?|hackathons?|contests?|webinars?|fests?|simulations?|volunteer\w*)\b/.test(q)) {
      const k = [[/workshop|webinar|contest|hackathon/, /workshop/i], [/volunteer|community/, /community/i], [/online/, /online/i], [/job simulation/, /simulation/i]].find((x) => x[0].test(q)), y = (/\b(20\d\d)\b/.exec(q) || [])[1]
      const odd = left("course workshop hackathon contest webinar volunteer volunteering community online event number count total take took taken earn attend attended recent finish hold study learn far professional work job simulation favourite " + (y || ""))
      let l = data.courses.filter((x) => (!k || k[1].test(x.k)) && (!y || x.w.includes(y)))
      if (odd.length) { l = l.filter((x) => { const h = new Set(content(words([x.n, x.o, x.a, ...x.c].join(" ")))); return odd.every((w) => h.has(w)) }); if (!l.length) return null }
      if (!l.length) return say("graph", "I have none recorded for that.", { partial: true })
      l = [...l].sort((a, b) => (Date.parse("1 " + b.w) || 0) - (Date.parse("1 " + a.w) || 0))
      return say("graph", "I have " + l.length + (l.length === 1 ? " course or event" : " courses and events") + " recorded" + (y ? " from " + y : "") + (odd.length ? " that match" : "") + "." + tail(l), { list: l.slice(0, 8).map((x) => ({ text: courseText(x) })) })
    }
    if (/\b(work|career|experience|worked|employment|jobs?|companies|roles?)\b/.test(q) && !left("work history journey background professional previous past far before time path role summary timeline number").length) return say("graph", "My work so far:", { list: data.jobs.map((j) => ({ text: jobText(j) })) })
    if (/\b(most|main|top)\b.*\b(used|use|common)\b|\buse(d)? (the )?most\b/.test(q) && !left("stack skill language used project favourite common often main").length) { const l = data.topics.filter((t) => !/^(Web development|Artificial Intelligence|Git|GitHub|version control|Data science|AI agents|Generative AI|Large Language Models)$/.test(t.n)).map((t) => [t.n, users(t.n).length]).sort((a, b) => b[1] - a[1]).slice(0, 8); return say("graph", "The technologies I've used in the most projects:", { list: l.map(([n, x]) => ({ text: n + ", " + many(x, "project"), ask: "Which projects use " + n + "?" })) }) }
    if (/\b(advanced|strongest|expert)\b/.test(q) && !left("advanced strongest expert skill stack area level").length) return say("graph", "I rate myself advanced in " + join(data.topics.filter((t) => t.l === "Advanced").map((t) => t.n)) + ".")
    return null
  }

  // ---------- finding a project from a description of it ----------
  const LIKE = {}; for (const g of ["photo picture image pic", "car vehicle truck", "pedestrian people walker", "face facial", "voice speech audio spoken speak", "legal contract lawyer law", "presentation ppt slide powerpoint deck", "trip travel journey", "maker generator creator builder", "recipe cooking cook chef kitchen food", "money finance budget expense spending", "doctor medical health patient clinical hospital", "todo task", "shop store ecommerce shopping", "workout fitness gym exercise", "drawing draw sketch", "document pdf file", "teach education learning learn", "old retro vintage", "security vulnerability exploit cyber", "mail email spam", "handwritten handwriting digit", "camera webcam", "manga comic anime", "scrape crawler scraping", "interview hiring recruit", "headphone audio", "note notes diary journal", "home house property", "permission role access", "analyse analyser analysis analytic", "website webpage page site", "clone copy copies replicate duplicate", "contract agreement lease nda paperwork", "grocery supermarket", "movie film", "map route direction", "address url", "emotion feeling mood feel", "budget cost spend", "browser chrome", "windows desktop", "language multilingual translate"]) { const l = g.split(" ").map(stem); for (const w of l) LIKE[w] = [...new Set([...(LIKE[w] || []), ...l])] }
  const alike = (a, b) => { if (a === b) return true; const least = Math.min(a.length, b.length); if (least < 5) return false; let n = 0; while (n < least && a[n] === b[n]) n++; return n >= Math.max(5, least - 1) }
  const papers = data.projects.map((p) => { const w = new Map(); const add = (t, n) => { for (const x of content(words(t))) w.set(x, Math.max(w.get(x) || 0, n)) }; add(p.n + " " + p.also.join(" "), 1.25); add(p.d, 1.1); add(p.f.join(" "), 1); add(p.t.join(" "), 0.8); const own = new Set(w.keys()), title = new Set(content(words(p.n + " " + p.also.join(" ")))); add((p.say || []).join(" "), 0.9); return { p, w, own, title, all: [...w.keys()] } })
  const rare = new Map(), rarity = (w) => { if (!rare.has(w)) rare.set(w, Math.log(1 + papers.length / (1 + papers.filter((d) => seen(d, w)).length))); return rare.get(w) }
  const seen = (d, w) => { let best = 0; for (const x of LIKE[w] || [w]) { const hit = d.w.get(x) || (x.length > 4 ? Math.max(0, ...d.all.filter((y) => alike(x, y)).map((y) => d.w.get(y) * 0.95)) : 0); best = Math.max(best, x === w ? hit : hit * 0.85) } return best }
  const find = (ws) => {
    const q = [...new Set(content(ws).filter((w) => !TALK.has(w) && !FILL.has(w) && !["project", "build", "work", "hire"].includes(w)))]; if (!q.length) return []
    const full = q.reduce((a, w) => a + rarity(w), 0)
    return papers.map((d) => { const named = q.every((w) => d.title.has(w)) ? 0.25 : 0, less = d.p.k === "course" || d.p.k === "practice" ? 0.7 : 1; let got = 0, hits = 0, own = true; for (const w of q) { const x = seen(d, w); if (x) { got += rarity(w) * x; hits++ } if (![...d.own].some((y) => (LIKE[w] || [w]).some((z) => alike(z, y)))) own = false } return { p: d.p, own, score: (got / full) * less + named * (less < 1 ? 0 : 1), cover: hits / q.length, hits } }).filter((x) => x.hits).sort((a, b) => b.score - a.score)
  }
  // Words that belong to one stored answer only, such as "advice"
  const owner = new Map(); for (const x of stored) for (const w of x.c) owner.set(w, owner.has(w) && owner.get(w) !== x.i ? -1 : x.i)
  const sign = (c, names, q) => {
    if (/\b(touched|tried|written|write|wrote|publish\w*|sell|sold|won|own)\b/.test(q)) return null
    const hit = [...c].filter((w) => (owner.get(w) ?? -1) >= 0 && count.get(w) > 1), other = [...c].filter((w) => !hit.includes(w) && !names.has(w) && !["start", "learn"].includes(w)); return hit.length && !other.length && new Set(hit.map((w) => owner.get(w))).size === 1 ? stored.find((x) => x.i === owner.get(hit[0]) && x.c.has(hit[0])) : null }
  const PRIVATE = /^(phone|number|mobile)$|\b(phone (number|no)|(your|his|kedhar) (phone|mobile|number|cell)|mobile number|contact number|(get|getting|being|are you) paid|whatsapp|salary|ctc|earn|earnings|how much do you make|income|net worth|home address|street|passport|aadhaar|pan card|passwords?|bank|religion|caste|father|mother|parents?|brother|sister|siblings?|family|girlfriend|boyfriend|wife|husband|married|dating|relationship|employee (id|code|number)|birthday|date of birth|born|politics|political)\b/
  const unknown = (near) => {
    const next = near.map((n) => data.saved[n.i].q[0]).filter((q) => /^(what|where|how|why|which|who|do|are|have|can)\b/.test(q) && q !== "how are you").slice(0, 3).map((q) => q[0].toUpperCase() + q.slice(1) + "?")
    for (const q of ["What projects have you built?", "What are your skills?", "How do you like to work?"]) if (next.length < 3 && !next.includes(q)) next.push(q)
    return say("unknown", "I don't have an answer recorded for that. You could try one of these:", { next })
  }

  // Question shapes that mean the same as a stored question, however the rest is worded
  const SHAPES = [
    [/\b(job|role|work|worked|intern\w*|do|did|doing)\b.*\b(before|prior to)\b.*\b(current|present|this|full[- ]?time|diligencevault)\b/, "what internships have you done"],
    [/\b(what|how)\b.*\b(work|job|role|do)\b.*\b(involve|day[- ]to[- ]day|typical day|daily)\b|\bday[- ]to[- ]day\b/, "what does your job involve"],
    [/\bwhen did (you|he|kedhar) (become|start|join)\b.*\b(there|developer|company|current|job|work)\b/, "where do you work"],
    [/^(so |and |ok )?who(?: is|'s) (kedhar|this guy|he)\b(?!.*\b(work|hire|boss|friend)\w*)/, "who are you"],
    [/\b(hire|engage|contract)\b.*\b(open|available|interested|up for)\b|\b(open|available)\b.*\b(contract|freelance|part[- ]time)\b/, "are you available for freelance"],
    [/\blanguages? (can|do) (you|he) (write|code|program)\b/, "what programming languages do you know"],
    [/\blanguages? (can|do) (you|he) (chat|talk|converse|speak)\b/, "what languages do you speak"],
    [/\b(you|he|kedhar) (come |originally |come originally )?from( originally)?\??$/, "where are you from"],
    [/\bideas?\b.*\b(haven't|havent|not|never|yet)\b.*\b(built|build|started|made|begun)\b/, "have you started any of your ideas"],
  ]
  return function ask(question, session = {}) {
    const lower = String(question).toLowerCase().replace(/[‘’]/g, "'"), shape = SHAPES.find((x) => x[0].test(lower)); if (shape && !PRIVATE.test(lower) && !spot(words(lower)).found.some((f) => f.at.some((t) => ["project", "teacher"].includes(t.type) && !COMMON.has(squash(t.name))))) question = shape[1]
    const raw = words(question).slice(0, 60), ws = raw.map(spell), key = ws.join(" "), fixed = raw.join(" ") !== key ? key : ""
    const end = (r, matched = "", score = 1) => ({ ...r, next: r.next.filter((q) => squash(q.replace("?", "")) !== squash(String(question).replace("?", ""))), matched, score: Math.round(score * 100) / 100, fixed, session: { about: r.about || (r.step === "unknown" ? session.about : null) } })
    const fromSaved = (m) => { const s = data.saved[m.i]; return end(say("saved", s.a, { links: s.links || [], about: s.about }), m.q, m.score) }
    // The closest saved questions all belong to one answer
    const strange = () => (top ? ws.filter((w) => !STOP.has(w) && !FILL.has(w) && !vocab[top.i].has(stem(w)) && !PLAIN.has(w)) : [])
    const ask1 = (m) => { const q = data.saved[m.i].q[0]; return q[0].toUpperCase() + q.slice(1) }
    const foreign = () => ws.filter((w) => !STOP.has(w) && !FILL.has(w) && !(top && vocab[top.i].has(stem(w))))
    const offTopic = /\b(can|could|will|would) you (build|make|create|design|write)\b|\b(what|which) (time|day|date|phone|laptop|car)\b|\b(have|has|did) (you|he) (written|write|wrote|publish\w*)\b/.test(key)
    const sure = () => top && !offTopic && top.agree >= 2 && top.score >= 0.5 && gap >= 0.03 && !strange().length
    // Someone described a project without naming it
    const described = (sure) => {
      if (/\b(intern|interned|internship|employed|hired|job|career|salary|you from|talking to|human)\b/.test(key) && !/\b(project|app|tool|system)\b/.test(key)) return null
      if (offTopic || /\bwrite me\b/.test(key) || (ws.length < 9 && /\b(you|your)\b/.test(key) && !/\b(build|built|building|made|make|making|created?|developed?|worked|anything|something|tools?|apps?|projects?|thing|software|sites?|websites?|one|code|bot|demo|platform|system|model|assistant|tuned?|trained?|use|used|with)\b|\bhave you\b|\byour \w+ \w+/.test(key))) return null
      let l = find(ws); const clauses = String(question).split(/[.?!;]+|, /).filter((x) => x.trim())
      if (clauses.length > 1 && (!l[0] || l[0].score < 0.55)) for (const x of clauses) { const m = find(words(x).map(spell)); if (m[0] && m[0].hits > 1 && m[0].score > (l[0] ? l[0].score : 0)) l = m.map((y) => ({ ...y, own: false })) }
      const a = l[0], b = l[1]; if (!a) return null
      const far = !b || a.score - b.score >= 0.12, clear = far || (a.cover === 1 && b.cover < 1 && a.hits > 1)
      const detail = (p, r) => { const uses = p.t.filter((t) => !BROAD.test(t)).slice(0, 12); return { list: r.list.length ? r.list : p.f.map((text) => ({ text })), more: /\b(which|what|how)\b/.test(key) && uses.length && !r.text.includes(" uses ") ? " It uses " + join(uses) + "." : "" } }
      const whole = l.filter((x) => x.cover === 1)
      if (!sure && a.own && a.hits === 1 && a.cover === 1 && whole.length < 5 && !/\b(your|am i|from scratch)\b/.test(key) && /\b(projects?|apps?|tools?|sites?|websites?|games?|thing|one|bot|something|anything|software)\b/.test(key)) return end(whole.length === 1 ? { ...project(a.p, key, []), partial: true } : say("graph", "I'm not certain which one you mean. These come closest:", { list: listed(whole.map((x) => x.p), 4), partial: true }), "description", Math.min(1, a.score))
      if (a.own && a.cover === 1 && a.score >= 0.8 && far && (a.hits > 1 || (a.score >= 1.05 && /\b(projects?|apps?|tools?|sites?|websites?|games?|thing|one|bot|platform|system|the)\b/.test(key)))) { const r = project(a.p, key, []); return end(r, a.p.n + " (from the description)", Math.min(1, a.score)) }
      if (sure) return null
      if (a.hits > 1 && a.score >= 0.55 && clear) { const r = project(a.p, key, []), d = detail(a.p, r); return end({ ...r, list: d.list, partial: true, text: "I'm not certain, but the closest match is " + a.p.n + ". " + (r.text.startsWith(a.p.n + ": ") ? r.text.slice(a.p.n.length + 2).replace(/^./, (x) => x.toUpperCase()) : r.text) + d.more }, a.p.n + " (from the description)", a.score) }
      const some = l.filter((x) => x.hits > 1 && x.score >= Math.max(0.55, a.score - 0.12)); if (some.length > 1) return end(say("graph", "I'm not certain which one you mean. These come closest:", { list: listed(some.map((x) => x.p), 4), partial: true }), "several projects", a.score)
      return null
    }
    if (!ws.length) return end(unknown([]), "", 0)
    const bare = key.replace(/^((so|and|hey|hi|hello|ok|please|can you tell me|could you tell me|i want to know|tell me) )+/, "").replace(/( (please|kedhar|bro|man))+$/, "")
    // A short question straight after a project answer is about that project
    if (session.about && session.about.type === "project" && ws.length < 7 && !/\b(you|your|kedhar|he|his|projects)\b/.test(key) && [TECH, LINK, WHEN, STATUS, FEATURES, WHY, LEARNED].some((x) => x.test(key) || /\b(tech|technology|public)\b/.test(key)) && !oddOnes(ws.filter((w) => w !== "public")).length && !spot(ws).found.length) { const t = things.find((x) => x.type === "project" && x.name === session.about.n); if (t) return end(project(t.x, key, ws.filter((w) => w !== "public")), t.name) }
    if (/\bfreelanc\w*/.test(key) && /\b(done|did|before|past|previous|ever|any)\b/.test(key) && !/\b(open|available|take|offer)\b/.test(key)) { const l = data.jobs.filter((j) => /freelance/i.test(j.k)); if (l.length) return end(say("graph", "My freelance work so far:", { list: l.map((j) => ({ text: jobText(j) })) }), "freelance work") }
    const slim = plain(ws), exact = stored.find((s) => s.key === key) || stored.find((s) => s.key === bare) || (slim && stored.find((s) => s.bare === slim)); if (exact) return fromSaved({ ...exact, score: 1 })
    if (PRIVATE.test(key)) return end(say("private", "I keep that private. For anything personal, email me.", { links: [["Email", "mailto:kedhareswer.12110626@gmail.com"]] }), "private topic")
    const c = new Set(content(ws).filter((w) => !FILL.has(w))), near = closest(c, new Set(ws)), top = near[0], gap = top ? top.score - (near[1] ? near[1].score : 0) : 0
    const named = spot(ws).found.some((f) => f.n > 1 && f.at.some((t) => t.type === "project"))
    if (top && top.score >= 0.86 && gap >= 0.03 && !named && !strange().length) return fromSaved(top)
    let { found, rest } = spot(ws)
    // A mistyped name can be spoiled by fixing its words one at a time, so try the original too
    if (fixed) { const again = spot(raw); if (again.found.some((f) => f.n > 1 && raw.slice(f.i, f.i + f.n).some((w) => !ws.includes(w)))) ({ found, rest } = again) }
    // An everyday word counts as a name only when the question is plainly about it
    const cue = /\b(describe|supposed|explain|project|app|use|used|using|know|language|skill|experience|with|in|about|what is|built|made|good|learn|learned|learnt)\b/.test(key)
    found = found.filter((f) => { const ok = !f.common || ((cue || !rest.length) && !oddOnes(rest).length); if (!ok) rest = rest.concat(ws.slice(f.i, f.i + f.n)); return ok })
    // "it" and "that" point at the last thing we talked about
    if (!found.length && session.about) {
      const points = /\b(it|its|that|this|that one|this one)\b/.test(key), short = ws.length < 7 && !/\b(you|your|projects|kedhar)\b/.test(key) && !oddOnes(ws).length
      if (/\b(it|its)\b/.test(key) || (points && (!top || top.score < 0.7)) || short || (/\b(there|one)\b/.test(key) && !oddOnes(ws).length)) { const t = things.find((x) => x.type === session.about.type && x.name === session.about.n); if (t) { found = [{ at: [t] }]; rest = ws } }
    }
    if (found.length) {
      const pick = (type) => found.map((f) => f.at.find((t) => t.type === type)).filter(Boolean), [P, S, J, C, I, O, A] = ["project", "skill", "job", "course", "idea", "teacher", "area"].map(pick)
      const wantsCourse = COURSE.test(key) || rest.includes("learning"), wantsProject = /\b(projects?|apps?|built|build|made|websites?)\b/.test(key), label = join(found.map((f) => f.at[0].name))
      if (C.length && !P.length && (wantsCourse || !S.length)) { const x = C[0].x; return end(say("graph", courseText(x) + "." + (x.c.length ? " It covers " + join(x.c) + "." : "")), label) }
      if (I.length) return end(say("graph", "This is a problem I want to explore. I haven't started it. The brief: " + I[0].x.d), label)
      if (O.length && !P.length && !J.length && (wantsCourse || !S.length)) { const odd = oddOnes(rest); const job = !wantsCourse && /\b(work|worked|working|job|employed|intern\w*|hired|join|joined)\b/.test(key); return end(say("graph", (job ? "I have no job recorded at " + O[0].name + ". " : odd.length ? "I have nothing recorded about \"" + odd.join(" ") + "\". " : "") + "Courses, events and roles from " + O[0].name + ":", { list: O[0].x.list.map((x) => ({ text: courseText(x) })), partial: job || !!odd.length }), label) }
      if (J.length) { const odd = oddOnes(rest).filter((w) => !/^(roles?|responsib\w*|intern\w*|position|title|time|current|day|join\w*)$/.test(w)); return end(say("graph", odd.length ? "I have nothing recorded about \"" + odd.join(" ") + "\" there. What I do have:" : J[0].name + ":", { list: J[0].x.list.map((j) => ({ text: jobText(j) })), partial: !!odd.length, about: { type: "job", n: J[0].name } }), label) }
      if (!P.length && S.length && oddOnes(rest).length) { const m = sign(c, new Set(content(words(S.map((t) => [t.name, ...t.x.also].join(" ")).join(" ")))), key); if (m) return fromSaved({ ...m, score: 0.7 }) }
      if (S.length && !P.length && (wantsCourse || LEARNED.test(key))) { const odd = oddOnes(rest).map(stem), l = odd.length ? data.courses.filter((x) => { const h = new Set(content(words(x.n))); return odd.some((w) => h.has(w)) }) : []; if (l.length && l.length < 6) return end(say("graph", "The closest courses I've done:", { list: l.map((x) => ({ text: courseText(x) })), partial: true }), label) }
      if (S.length && !P.length && wantsCourse && (S.length > 1 || !data.courses.some((x) => x.c.includes(S[0].name)))) { const l = lists(key, c); if (l) return end(l, label) }
      if (!P.length && S.length && oddOnes(rest).length && sure() && top.score > 0.6) return fromSaved(top)
      const plainSkill = S.length === 1 && !BROAD.test(S[0].name) && users(S[0].name).length > 0 && /\b(ever|used?|know|tests?|do you|have you|any project)\b/.test(key)
      if (!P.length && S.length === 1 && BROAD.test(S[0].name) && oddOnes(rest).length > 1 && top && gap >= 0.02 && top.score >= 0.4 && oddOnes(rest).every((w) => vocab[top.i].has(stem(w)))) return fromSaved(top)
      if (!P.length && S.length && !plainSkill && oddOnes(rest).length) { const r = described(false); if (r) return r }
      if (P.length && S.length && !(wantsProject && S.length > P.length)) { const p = P[0].x, yes = S.filter((t) => p.t.includes(t.name)), no = S.filter((t) => !yes.includes(t)); 
        if (yes.length < S.length) { const kin = [...new Set(no.flatMap((t) => { const b = below(t.name); return p.t.filter((x) => b.has(x)) }))]; if (kin.length) return end(say("graph", p.n + " uses " + join(kin.slice(0, 10)) + ". " + about(p), { links: linksOf(p), about: { type: "project", n: p.n } }), label) }
        return end(say("graph", no.length ? "I have no record of " + p.n + " using " + join(no.map((t) => t.name)) + "." + (p.t.length ? " It uses " + join(p.t.slice(0, 10)) + "." : "") : "Yes, " + p.n + " uses " + join(yes.map((t) => t.name)) + ". " + about(p), { links: linksOf(p), about: { type: "project", n: p.n } }), label) }
      if (P.length && A.length) { const p = P[0].x, set = new Set(A[0].x.list.map((t) => t.n)), l = p.t.filter((t) => set.has(t)); if (l.length) return end(say("graph", p.n + " uses " + join(l) + ".", { links: linksOf(p), about: { type: "project", n: p.n } }), label) }
      if (P.length) { const r = project(P[0].x, key, rest); if (P[0].name === "QuantumPDF ChatApp") r.next = [...r.next.slice(0, 1), "What is Quantum PDF Agent?", "What is QuantamPDF?"]; return end(r, label) }
      if (S.length > 1) {
        const odd = oddOnes(rest), either = /\bor\b/.test(key), l = byFame(data.projects.filter((p) => S[either ? "some" : "every"]((t) => p.t.includes(t.name)))), n = join(S.map((t) => t.name))
        const text = l.length ? many(l.length, "project") + (l.length === 1 ? " uses " : " use ") + n + (either ? " (at least one of them)." : " together.") + tail(l) : "I have no project recorded that uses " + n + " together."
        return end(say("graph", (odd.length ? "I have nothing recorded about \"" + odd.join(" ") + "\". " : "") + text, { list: listed(l), partial: !!odd.length, next: S.slice(0, 3).map((t) => "Which projects use " + t.name + "?") }), label)
      }
      if (S.length) return end(skill(S[0].x, key, rest), label)
      if (A.length && wantsCourse) { const set = new Set(A[0].x.list.map((t) => t.n)), l = data.courses.filter((x) => x.a === A[0].name || x.c.some((n) => set.has(n))); if (l.length) return end(say("graph", "Courses and events I've done on " + A[0].name.toLowerCase() + ":", { list: l.slice(0, 8).map((x) => ({ text: courseText(x) })) }), label) }
      if (A.length && !oddOnes(rest).length) { const l = A[0].x.list.map((t) => [t.n, users(t.n).length, t.l]).filter((x) => x[1]).sort((a, b) => b[1] - a[1]); return end(say("graph", A[0].name + ". The ones I've used most:", { list: l.slice(0, 8).map(([n, x, lv]) => ({ text: n + ", " + many(x, "project") + (lv ? ", " + lv.toLowerCase() : ""), ask: "Which projects use " + n + "?" })) }), label) }
    }
    if (top && top.score >= 0.7 && gap >= 0.02 && !offTopic && !strange().length) return fromSaved(top)
    if (/^how do you\b/.test(key) && top && top.score >= 0.55 && gap >= 0.05 && !strange().length) return fromSaved(top)
    { const m = sign(c, new Set(), key); if (m) return fromSaved({ ...m, score: 0.7 }) }
    { const r = described(true); if (r) return r }
    // Part of a project's name, such as "the emotion project"
    const bits = [...c].filter((w) => !TALK.has(w))
    if (bits.length && !offTopic && !/\b(projects|apps)\b|\b(are|do) you (good|like|enjoy|love|into)\b/.test(key)) {
      const hit = data.projects.filter((p) => { const h = new Set(content(words([p.n, ...p.also].join(" ")))); return bits.every((w) => h.has(w)) })
      if (hit.length === 1 && !(bits.length === 1 && /course|practice/.test(hit[0].k))) return end(project(hit[0], key, []), hit[0].n, 0.8)
      if (hit.length > 1 && hit.length < 7 && (!/\byou\b/.test(key) || /\b(project|app|the|tool)\b/.test(key))) return end(say("graph", "More than one project matches. Which one do you mean?", { list: listed(byFame(hit)) }), "several projects", 0.6)
    }
    const pool = bits.filter((w) => !["problem", "concept"].includes(w)), idea = pool.length ? data.ideas.filter((i) => { const h = new Set(content(words(i.n))); return pool.every((w) => h.has(w)) }) : []
    if (!idea.length && /\bideas?\b/.test(key)) {
      const sets = data.ideas.map((i) => [...new Set(content(words(i.n + " " + i.d)))]), hits = (h, w) => h.some((y) => alike(w, y))
      const near2 = data.ideas.map((i, k) => ({ i, n: pool.filter((w) => !["idea", "save", "sav"].includes(w) && hits(sets[k], w)).reduce((a, w) => a + 1 / sets.filter((h) => hits(h, w)).length, 0) })).sort((a, b) => b.n - a.n)
      if (near2[0].n > 0.3 && near2[0].n > near2[1].n + 0.1) idea.push(near2[0].i)
    }
    if (idea.length === 1 && /\b(ideas?|problems?|concept|explore|about|what is)\b/.test(key)) return end(say("graph", "This is a problem I want to explore. I haven't started it. The brief: " + idea[0].d), idea[0].n, 0.8)
    const l = lists(key, c); if (l) return end(l, "list")
    const known2 = /\b(?:do you know|have you (?:ever )?(?:used|tried|worked with|built with)|(?:experience|experienced|familiar|worked|comfortable) (?:with|in)|good (?:at|with|in)|can you (?:use|write|code in))\b(?: how to use)? (.+)$/.exec(key), what = known2 ? known2[1].split(" ").filter((w) => !STOP.has(w) && !TALK.has(w)) : []
    if (what.length && what.length < 4 && !(top && top.score > 0.6)) return end({ ...unknown([]), text: "I have nothing recorded about \"" + what.join(" ") + "\". You could try one of these:" }, "not recorded", 0)
    if (sure()) return fromSaved(top)
    if (!top || top.score < 0.55 || foreign().length) { const r = described(false); if (r) return r }
    // Close, but one word is new to me: name the word, and say which question the answer belongs to
    const odd = foreign()
    if (top && c.size && !offTopic && ((top.score >= 0.5 && top.agree >= 2 && odd.length < 2) || (top.score >= 0.42 && !odd.length))) { const r = fromSaved(top); return { ...r, partial: true, text: (odd.length ? "I have nothing recorded about \"" + odd[0] + "\"." : "I'm not sure I understood.") + " The closest thing I can answer is \"" + ask1(top) + "?\": " + r.text } }
    return end(unknown(near.filter((n) => n.score > 0.25)), top ? top.q : "", top ? top.score : 0)
  }
}

