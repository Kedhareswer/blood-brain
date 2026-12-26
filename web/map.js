// Draws the brain. The engine decides where everything sits; this file only paints and listens.
const RED = "#dc1f3a", BLOOD = "#ff4258", BONE = "#e3e1dd", GROUND = "#0a0a0a"
const ease = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2)
const out = (t) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - (1 - t) ** 4)
const mix = (a, b, t) => a + (b - a) * t

export function createMap({ shade, canvas, layer, brain, views, resting, onPick }) {
  const g = canvas.getContext("2d"), { label, kind, parent, width, edges } = brain.shape, n = label.length
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches
  const bend = label.map((_, i) => (((i * 7919) % 200) / 100 - 1) * 0.2)
  let W = 0, H = 0, D = 1, at = brain.step(0, 1).slice(), heat = 1, view = null, from = null, to = null, viewAt = 0, home = true
  let flow = null, old = null, hover = -1, grab = -1, moved = 0, mouse = { x: 0, y: 0 }, inside = false, lamp = { x: -0.75, y: -0.75 }, picking = false, looping = false
  let born = 0, red = 1, over = -1, overAt = 0

  const px = (i) => at[i * 2] * view.s + view.x, py = (i) => at[i * 2 + 1] * view.s + view.y
  const thick = (i) => (0.7 + (width[i] - 1) * 1.5) * view.s / 420

  // One vessel, wide where it leaves its parent and narrow where it ends. Only the part up to u is drawn.
  const vessel = (path, x0, y0, x1, y1, w0, w1, k, u) => {
    const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1
    let cx = (x0 + x1) / 2 - dy * k, cy = (y0 + y1) / 2 + dx * k
    if (u < 1) { const mx = mix(x0, cx, u), my = mix(y0, cy, u), nx = mix(cx, x1, u), ny = mix(cy, y1, u); cx = mx; cy = my; x1 = mix(mx, nx, u); y1 = mix(my, ny, u); w1 = mix(w0, w1, u) }
    const ax = -(cy - y0), ay = cx - x0, al = Math.hypot(ax, ay) || 1, bx = -(y1 - cy), by = x1 - cx, bl = Math.hypot(bx, by) || 1
    const a0 = w0 / 2 / al, b0 = w1 / 2 / bl, m = (w0 + w1) / 4 / len
    path.moveTo(x0 + ax * a0, y0 + ay * a0)
    path.quadraticCurveTo(cx - dy * m, cy + dx * m, x1 + bx * b0, y1 + by * b0)
    path.lineTo(x1 - bx * b0, y1 - by * b0)
    path.quadraticCurveTo(cx + dy * m, cy - dx * m, x0 - ax * a0, y0 - ay * a0)
    path.closePath()
  }
  const limb = (path, i, u = 1, grow = 1, floor = 0) => {
    const p = parent[i], w1 = Math.max(thick(i), floor), w0 = Math.max(Math.min(thick(p), w1 * 1.7 + 0.5), floor)
    vessel(path, px(p), py(p), px(i), py(i), w0 * grow, w1 * grow, bend[i], u)
  }
  const chain = (i) => { const c = []; while (i) { c.unshift(i); i = parent[i] } return c }

  // When the blood gets to each vessel, at a steady speed from the stem
  const plan = (nodes, path) => {
    const segs = new Map(), stops = new Map(), tree = path.length ? [path[0]] : nodes
    const size = (a, b) => Math.hypot(at[a * 2] - at[b * 2], at[a * 2 + 1] - at[b * 2 + 1]) + 0.04
    let far = 0
    for (const node of tree) { let t = 0; for (const i of chain(node)) { const d = size(i, parent[i]); if (!segs.has("t" + i)) segs.set("t" + i, { i, t, d }); t += d } stops.set(node, t); far = Math.max(far, t) }
    for (let k = 0; k + 1 < path.length; k++) { const a = path[k], b = path[k + 1], d = size(a, b); segs.set("p" + k, { a, b, t: far, d }); far += d; stops.set(b, far) }
    return { segs: [...segs.values()], stops, far: far || 1, path, key: path.length ? [path[0], path.at(-1)] : nodes.slice(0, 1), start: 0, wait: true, time: still ? 0 : 900 + 650 * Math.min(far, 2.4) }
  }

  const paintFlow = (f, now, alpha) => {
    const head = f.time ? Math.min(1, (now - f.start) / f.time) : 1, reach = (head < 1 ? 1 - (1 - head) ** 1.6 : 1) * f.far * 1.0001
    const beat = still ? 1 : 1 + 0.14 * Math.max(0, Math.sin(now / 420)) ** 6, trunk = new Path2D(), route = new Path2D()
    for (const s of f.segs) {
      const u = Math.min(1, (reach - s.t) / s.d); if (u <= 0) continue
      if (s.i !== undefined) limb(trunk, s.i, u, 1.1 * beat, 2); else vessel(route, px(s.a), py(s.a), px(s.b), py(s.b), 3.6 * beat, 3.6 * beat, 0.12, u)
    }
    g.lineJoin = "round"; g.strokeStyle = GROUND; g.fillStyle = RED
    g.globalAlpha = alpha; g.lineWidth = 4; g.stroke(trunk); g.globalAlpha = alpha * (f.path.length ? 0.6 : 1); g.fill(trunk)
    g.globalAlpha = alpha; g.stroke(route); g.fill(route)
    for (const [i, t] of f.stops) { const k = out((reach - t + 0.1) / 0.1); f.lit.set(i, k); if (k > 0) f.key.includes(i) ? target(px(i), py(i), k, alpha) : dot(px(i), py(i), k, alpha, BLOOD) }
    g.globalAlpha = 1
  }
  const dot = (x, y, k, alpha, tint) => { g.globalAlpha = alpha; g.fillStyle = GROUND; g.beginPath(); g.arc(x, y, 8 * k, 0, 7); g.fill(); g.fillStyle = tint; g.beginPath(); g.arc(x, y, 4.5 * k, 0, 7); g.fill() }
  // The sight that locks onto what the answer is about
  const target = (x, y, k, alpha) => {
    const r = 15 + (1 - k) * 34, turn = (1 - k) * 1.2; g.globalAlpha = alpha * Math.min(1, k * 1.5)
    for (const [w, c] of [[7, GROUND], [2.6, RED]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.arc(x, y, r, 0, 7); for (let q = 0; q < 4; q++) { const a = turn + q * Math.PI / 2, u = Math.cos(a), v = Math.sin(a); g.moveTo(x + u * (r - 5), y + v * (r - 5)); g.lineTo(x + u * (r + 6), y + v * (r + 6)) } g.stroke() }
    g.fillStyle = BLOOD; g.beginPath(); g.arc(x, y, 4.5, 0, 7); g.fill()
  }

  // ---------- callouts: real buttons for the names, lines drawn on the canvas ----------
  let tags = []
  const cut = (s, max = to.near ? 24 : to.chars) => (s.length > max ? s.slice(0, max - 1).trimEnd() + "…" : s)
  const setTags = (list, key = []) => {
    layer.replaceChildren(...list.map((i) => { const b = document.createElement("button"); b.type = "button"; b.textContent = cut(label[i].replace(/ \([^)]*\)$/, "")); b.title = label[i]; b.className = key.includes(i) ? "key" : ""; b.onclick = () => onPick(i); b.onpointerenter = () => { hover = i }; b.onpointerleave = () => { hover = -1 }; b.onfocus = () => { hover = i }; b.onblur = () => { hover = -1 }; return b }))
    tags = list.map((i, k) => ({ i, el: layer.children[k], key: key.includes(i), w: layer.children[k].offsetWidth, x: 0, y: 0, k: 0 }))
  }
  const place = () => {
    if (!tags.length) return
    if (view.near) {
      const boxes = []
      for (const t of tags) {
        const x = px(t.i), y = py(t.i), free = [[x + 16, y - 11], [x - 16 - t.w, y - 11], [x - t.w / 2, y - 38], [x - t.w / 2, y + 16]].find(([l, u]) => l > 6 && l + t.w < W - 6 && u > 4 && u + 22 < view.floor && !boxes.some((b) => l < b[0] + b[2] + 4 && l + t.w + 4 > b[0] && Math.abs(u - b[1]) < 24))
        t.hide = !free; if (free) { boxes.push([...free, t.w]); [t.x, t.y] = free }
      }
      return
    }
    // Nearest side first, then even out the two columns and keep the names apart
    const mid = view.x - 0.02 * view.s, side = tags.map((t) => ({ t, x: px(t.i) - mid, y: py(t.i) })).sort((a, b) => a.x - b.x), half = Math.ceil(side.length / 2)
    const most = Math.max(half, Math.min(half + 1, Math.floor(view.room / 34)))
    let left = side.filter((s) => s.x < 0), right = side.filter((s) => s.x >= 0)
    while (left.length > most) right.unshift(left.pop()); while (right.length > most) left.push(right.shift())
    for (const [col, dir] of [[left, -1], [right, 1]]) {
      const [top, foot] = dir < 0 ? view.left : view.rightSpan; col.sort((a, b) => a.y - b.y)
      let y = top; for (const s of col) { s.at = Math.max(y, Math.min(s.y, foot)); y = s.at + 34 }
      let cap = foot; for (const s of [...col].reverse()) { s.at = Math.min(s.at, cap); cap = s.at - 34 }
      for (const s of col) { const x = dir < 0 ? view.colL - s.t.w : view.colR; s.t.hide = false; s.t.dir = dir; s.t.x = x; s.t.y = s.at - 13 }
    }
  }
  const paintTags = (now, lit) => {
    place()
    for (const t of tags) {
      const k = t.hide ? 0 : lit ? lit.get(t.i) ?? 0 : still ? 1 : out((now - born - 1900) / 500), hot = t.key || hover === t.i; t.el.classList.toggle("on", k > 0.5); t.el.classList.toggle("near", !!view.near)
      t.el.style.translate = Math.round(t.x) + "px " + Math.round(t.y) + "px"
      if (view.near || k <= 0) { if (!lit && k > 0) dot(px(t.i), py(t.i), k, 1, BONE); continue }
      const x = px(t.i), y = py(t.i), ex = t.dir < 0 ? t.x + t.w : t.x, ey = t.y + 13, run = Math.min(Math.abs(y - ey), Math.abs(x - ex) - 24), bx = x + t.dir * Math.max(run, 0), gap = t.key ? 21 : 8, len = Math.hypot(bx - x, ey - y) || 1
      const flat = len < gap, sx = flat ? x + t.dir * gap : x + (bx - x) / len * gap, sy = flat ? ey : y + (ey - y) / len * gap, a = Math.min(1, k * 2), b = Math.max(0, k * 2 - 1)
      for (const [w, c] of [[5, GROUND], [1.6, hot ? BLOOD : BONE]]) { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(sx, sy); if (!flat) g.lineTo(mix(sx, bx, a), mix(sy, ey, a)); if (b > 0) g.lineTo(mix(flat ? sx : bx, ex, b), ey); g.stroke() }
      if (!lit) hot ? target(x, y, 1, 1) : dot(x, y, k, 1, BONE)
    }
    g.globalAlpha = 1
  }

  const frame = (now) => {
    if (!looping) return
    requestAnimationFrame(frame)
    if (!view || !W) return
    born ||= now
    if (heat > 0.02 || grab > 0) { at = brain.step(still ? 1 : heat > 0.5 ? 3 : 1, Math.max(heat, grab > 0 ? 0.5 : 0), grab, (mouse.x - view.x) / view.s, (mouse.y - view.y) / view.s).slice(); heat *= 0.986 }
    const k = still ? 1 : ease((now - viewAt) / 950); view = { ...to, x: mix(from.x, to.x, k), y: mix(from.y, to.y, k), s: mix(from.s, to.s, k) }
    // The lamp follows the pointer and otherwise drifts around the front of the brain
    const goal = inside ? { x: Math.max(-1, Math.min(1, (mouse.x - view.x) / view.s)), y: Math.max(-0.8, Math.min(0.7, (mouse.y - view.y) / view.s)) } : { x: -0.62 + 0.3 * Math.sin(now / 3100), y: -0.62 + 0.16 * Math.cos(now / 2300) }
    if (!still) { lamp.x += (goal.x - lamp.x) * 0.07; lamp.y += (goal.y - lamp.y) * 0.07 }

    g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H)
    shade(g, W, H, view, lamp.x, lamp.y, still ? 1 : ease((now - born) / 1300))
    const grown = still ? 9 : (1 - (1 - Math.min(1, (now - born) / 1900)) ** 2) * longest * 1.001, all = new Path2D(), fine = new Path2D(); for (let i = 1; i < n; i++) { const u = Math.min(1, (grown - reach[i] + long[i]) / long[i]); if (u > 0) limb(width[i] > 1.25 ? all : fine, i, u) }
    // At rest the vessels are red. While an answer is up they step back to ink, so red means the answer.
    red += ((flow ? 0 : 1) - red) * (still ? 1 : 0.08)
    const tint = "rgb(" + [[74, 220], [71, 31], [68, 58]].map(([a, b]) => Math.round(mix(a, b, red))) + ")"
    g.lineJoin = "round"; g.strokeStyle = GROUND; g.lineWidth = 1.6; g.stroke(fine); g.lineWidth = 3; g.stroke(all); g.fillStyle = tint; g.globalAlpha = 0.62; g.fill(fine); g.globalAlpha = 1; g.fill(all)

    if (old) { const a = 1 - (now - old.end) / 240; if (a > 0) paintFlow(old, now, a); else old = null }
    if (flow && !old && now - viewAt > (still ? 0 : 500)) { if (flow.wait) { flow.start = now; flow.wait = false; setTags(flow.path.length ? flow.path : [...flow.stops.keys()].slice(0, view.near ? 5 : 10), flow.key) } paintFlow(flow, now, 1); paintTags(now, flow.lit) }
    if (hover !== over) { over = hover; overAt = now }
    const near = still ? 1 : 0.45 + 0.55 * out((now - overAt) / 220)
    if (hover > 0) { const vein = new Path2D(); for (const i of chain(hover)) limb(vein, i, 1, 1, 2); g.fillStyle = BLOOD; g.globalAlpha = flow ? 0.55 : 1; g.fill(vein); g.globalAlpha = 1 }
    if (!flow && home && k === 1) paintTags(now, null)
    if (hover > 0 && !tags.some((t) => t.i === hover)) {
      const x = px(hover), y = py(hover), text = label[hover]; target(x, y, near, 1); g.globalAlpha = 1
      g.font = '15px "OpenMono Kinky", monospace'; g.textBaseline = "middle"; const w = g.measureText(text).width + 16, l = Math.max(8, Math.min(W - w - 8, x + 28 + w > W ? x - 28 - w : x + 28)); g.fillStyle = GROUND; g.fillRect(l, y - 14, w, 28); g.fillStyle = BLOOD; g.fillText(text, l + 8, y + 1)
    }
  }

  const size = () => {
    const r = canvas.getBoundingClientRect(); W = r.width; H = r.height; D = Math.min(devicePixelRatio || 1, 2); canvas.width = Math.round(W * D); canvas.height = Math.round(H * D)
    from = to = views(W, H)[home ? "home" : "answer"]; view = { ...to }; viewAt = 0; if (home) rest()
  }
  const rest = () => setTags(to.near ? [] : resting.map((s) => label.indexOf(s)).filter((i) => i > 0))
  const nearest = (x, y, reach) => { let best = -1, d = reach * reach; for (let i = 1; i < n; i++) { if (kind[i] === "fork") continue; const q = (px(i) - x) ** 2 + (py(i) - y) ** 2, r = kind[i] === "project" ? q * 0.7 : q; if (r < d) { d = r; best = i } } return best }
  const spot = (e) => { const r = canvas.getBoundingClientRect(); mouse = { x: e.clientX - r.left, y: e.clientY - r.top } }
  const stage = canvas.parentElement
  stage.addEventListener("pointermove", (e) => { spot(e); inside = e.pointerType !== "touch" })
  stage.addEventListener("pointerleave", () => { inside = false })
  canvas.addEventListener("pointermove", (e) => { spot(e); if (grab > 0) { moved += Math.abs(e.movementX) + Math.abs(e.movementY); heat = Math.max(heat, 0.35); return } hover = e.pointerType === "touch" ? -1 : nearest(mouse.x, mouse.y, 20); canvas.style.cursor = hover > 0 ? (picking ? "crosshair" : "pointer") : "" })
  canvas.addEventListener("pointerdown", (e) => { spot(e); grab = nearest(mouse.x, mouse.y, e.pointerType === "touch" ? 28 : 20); moved = 0; if (grab > 0 && e.pointerType !== "touch") canvas.setPointerCapture(e.pointerId) })
  const drop = (e) => { const i = grab; grab = -1; if (i > 0 && moved < 6 && e.type === "pointerup") onPick(i) }
  canvas.addEventListener("pointerup", drop); canvas.addEventListener("pointercancel", drop)
  canvas.addEventListener("pointerleave", () => { hover = -1 })

  size()
  // Settle the layout before the first frame, then let the vessels grow out of the stem.
  for (let i = 0; i < 28; i++) { at = brain.step(10, heat).slice(); heat *= 0.986 ** 10 }
  const reach = new Float32Array(n), long = new Float32Array(n)
  for (let i = 1; i < n; i++) for (const j of chain(i)) if (!long[j]) { long[j] = Math.hypot(at[j * 2] - at[parent[j] * 2], at[j * 2 + 1] - at[parent[j] * 2 + 1]) + 0.02; reach[j] = reach[parent[j]] + long[j] }
  const longest = Math.max(...reach)
  new ResizeObserver(size).observe(canvas)
  // Nothing is drawn while the map is off screen.
  new IntersectionObserver(([e]) => { const was = looping; looping = e.isIntersecting; if (looping && !was) requestAnimationFrame(frame) }).observe(canvas)

  return {
    light(nodes, path = []) { if (flow && !flow.wait) old = { ...flow, end: performance.now() }; flow = nodes.length || path.length ? { ...plan(nodes, path), lit: new Map() } : null; hover = -1; setTags([]); if (!flow && home) rest() },
    open(yes) { if (yes === !home) return; home = !yes; from = { ...view }; to = views(W, H)[home ? "home" : "answer"]; viewAt = performance.now(); setTags([]); if (home) rest() },
    picking(yes) { picking = yes },
    where: (i) => ({ x: px(i), y: py(i) }),
  }
}
