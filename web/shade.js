// The halftone brain, the red smoke behind it, and the small printed textures.
// Ordered dithering and the light that follows the pointer are adapted from my Dither Cumulus component.
export const CELL = 2
const bayer2 = (x, y) => { const v = x * 0.5 + y * y * 0.75; return v - Math.floor(v) }
const bayer8 = (x, y) => bayer2(x >> 2 & 1, y >> 2 & 1) / 16 + bayer2(x >> 1 & 1, y >> 1 & 1) / 4 + bayer2(x & 1, y & 1)
const BAYER = Float32Array.from({ length: 64 }, (_, i) => bayer8(i & 7, i >> 3) + 1 / 128)

const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) }
const noise = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b)
  return (hash(i, j) * (1 - u) + hash(i + 1, j) * u) * (1 - v) + (hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u) * v
}

// The brain as a relief, once: which way the surface faces at every point. Same lobes as the engine's layout.
const G = 340, GW = Math.round(2.1 * G), GH = Math.round(1.9 * G), X0 = -1.05, Y0 = -0.8
const CEREBRUM = [[-0.1, -0.14, 0.82, 0.56], [-0.44, 0.02, 0.5, 0.44], [0.34, -0.04, 0.56, 0.46], [-0.1, 0.32, 0.54, 0.27]]
const dome = (x, y, [cx, cy, a, b]) => Math.max(0, 1 - ((x - cx) / a) ** 2 - ((y - cy) / b) ** 2)
function relief() {
  const h = new Float32Array(GW * GH), part = new Uint8Array(GW * GH), deep = new Float32Array(GW * GH)
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
    const x = X0 + i / G, y = Y0 + j / G, k = j * GW + i
    let sum = 0; for (const l of CEREBRUM) sum += dome(x, y, l) ** 3
    const top = Math.sqrt(Math.cbrt(sum)), low = Math.sqrt(dome(x, y, [0.46, 0.46, 0.33, 0.22])), stem = Math.sqrt(dome(x, y, [0.165, 0.6, 0.1, 0.36]))
    if (top > 0.02) {
      // Folds: the bands of a warped noise field wind around like the real thing
      const wx = x + 0.16 * noise(x * 3.1 + 7, y * 3.1), wy = y + 0.16 * noise(x * 3.1, y * 3.1 + 19), f = noise(wx * 3.6 + 3, wy * 3.6 + 11) + 0.45 * noise(wx * 8 + 31, wy * 8)
      const groove = Math.abs(Math.sin(f * 15)) ** 0.45
      // The long groove above the temple
      const line = y - (0.17 - 0.34 * (x + 0.05) * (x > -0.05 ? 0.75 : -0.35)), cut = x > -0.62 && x < 0.42 ? Math.exp(-((line / 0.016) ** 2)) : 0
      h[k] = top * 0.42 + groove * 0.042 * Math.min(1, top * 2) + 0.007 * noise(x * 34 + 5, y * 34) + 0.004 * noise(x * 80, y * 80 + 3) - cut * 0.08; part[k] = 1; deep[k] = (0.22 + 0.78 * groove) * (1 - 0.8 * cut) * (0.62 + 0.42 * noise(x * 5 + 40, y * 5) + 0.3 * noise(x * 22, y * 22 + 9))
    } else if (low > 0.02) { h[k] = low * 0.2 + Math.abs(Math.sin((y - 0.12 * (x - 0.46) ** 2 + 0.03 * noise(x * 6, y * 6)) * 88)) ** 0.5 * 0.022; part[k] = 2; deep[k] = 0.8 }
    else if (stem > 0.02) { h[k] = stem * 0.12; part[k] = 3; deep[k] = 0.75 }
  }
  const n = new Float32Array(GW * GH * 3)
  for (let j = 1; j < GH - 1; j++) for (let i = 1; i < GW - 1; i++) {
    const k = j * GW + i; if (!part[k]) continue
    const dx = (h[k + 1] - h[k - 1]) * G / 2, dy = (h[k + GW] - h[k - GW]) * G / 2, l = 1 / Math.hypot(dx, dy, 1)
    n[k * 3] = -dx * l; n[k * 3 + 1] = -dy * l; n[k * 3 + 2] = l
  }
  return { n, part, deep }
}

export function createShade() {
  const { n, part, deep } = relief(), c = document.createElement("canvas"), g = c.getContext("2d")
  const speck = Float32Array.from({ length: 4096 }, (_, i) => hash(i & 63, i >> 6)), grey = Uint32Array.from({ length: 256 }, (_, v) => ((255 << 24) | (Math.round(v * 0.985) << 16) | (v << 8) | v) >>> 0)
  let img = null, px = null
  // Lights the relief from (lx, ly) in brain units and prints it through a one-pixel dot screen.
  // Light is worked out once per 2 x 2 block. Two pixels of each block carry the dot and two the gap, so tone stays smooth and the grain stays fine.
  return (out, W, H, view, lx, ly, show) => {
    const w = Math.ceil(W / CELL) * CELL, h = Math.ceil(H / CELL) * CELL
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h; img = g.createImageData(w, h); px = new Uint32Array(img.data.buffer) }
    px.fill(0)
    const i0 = Math.max(0, Math.floor((view.x + X0 * view.s) / CELL)), i1 = Math.min(w / CELL, Math.ceil((view.x + (X0 + 2.1) * view.s) / CELL)), j0 = Math.max(0, Math.floor((view.y + Y0 * view.s) / CELL)), j1 = Math.min(h / CELL, Math.ceil((view.y + (Y0 + 1.9) * view.s) / CELL))
    for (let j = j0; j < j1; j++) {
      const y = ((j + 0.5) * CELL - view.y) / view.s, gj = Math.round((y - Y0) * G); if (gj < 1 || gj >= GH - 1) continue
      for (let i = i0; i < i1; i++) {
        const x = ((i + 0.5) * CELL - view.x) / view.s, gi = Math.round((x - X0) * G); if (gi < 1 || gi >= GW - 1) continue
        const k = gj * GW + gi; if (!part[k]) continue
        if (show < 1 && BAYER[(j & 7) * 8 + (i & 7)] > show * 1.05) continue
        const a = n[k * 3], b = n[k * 3 + 1], z = n[k * 3 + 2], dx = lx - x, dy = ly - y, d = dx * dx + dy * dy + 0.3
        const sun = Math.max(0, a * -0.6 + b * -0.6 + z * 0.53), lamp = Math.max(0, a * dx + b * dy + z * 0.55) / Math.sqrt(d)
        // Bright at the upper left, black at the lower right, like a moon
        const fall = Math.max(0.05, Math.min(1, 0.66 - 0.5 * x - 0.62 * y)), noise = speck[(j & 63) * 64 + (i & 63)]
        let v = (0.008 + (0.78 * sun ** 1.5 * fall + 0.4 * lamp ** 1.5 / (0.5 + 2.4 * d)) * deep[k]) * (0.72 + 0.56 * noise)
        const o = j * CELL * w + i * CELL
        if (v > 0.5 + 0.46 * speck[((j * 7) & 63) * 64 + ((i * 5 + j) & 63)]) { px[o] = px[o + 1] = px[o + w] = px[o + w + 1] = grey[255]; continue }
        v = Math.min(1, 1.12 * v ** 0.78)
        const dot = grey[Math.round(10 + 225 * v)], gap = grey[Math.round(9 + 110 * v * v)]
        px[o] = px[o + w + 1] = dot; px[o + 1] = px[o + w] = gap
      }
    }
    g.putImageData(img, 0, 0)
    out.imageSmoothingEnabled = false; out.drawImage(c, 0, 0); out.imageSmoothingEnabled = true
  }
}

// Old stains, barely there
const STAIN = [[0.06, 0.12, 0.05, 0.13], [0.02, 0.3, 0.09, 0.12], [0.1, 0.36, 0.05, 0.09], [0.05, 0.52, 0.08, 0.08], [0.17, 0.44, 0.1, 0.06], [0.55, 0.06, 0.12, 0.05]]

// Red ink in the air: it trails the pointer, spreads and fades.
export function createSmoke(canvas, still) {
  const g = canvas.getContext("2d"), S = 12, puffs = []; let last = null
  const add = (x, y, vx, vy, r, a) => { puffs.push({ x, y, vx, vy, r, a, t: Math.random() * 9 }); if (puffs.length > 90) puffs.shift() }
  return {
    get busy() { return puffs.length > 0 },
    slide(dy) { for (const p of puffs) p.y -= dy; if (last) last.y -= dy },
    move(x, y) { if (still) return; if (last) { const dx = x - last.x, dy = y - last.y; if (dx * dx + dy * dy < 500) return; add(x, y, dx * 0.02, dy * 0.02, 40, 0.1) } last = { x, y } },
    burst(x, y) { if (!still) for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283 + Math.random(), v = 1.2 + Math.random() * 2.4; add(x, y, Math.cos(a) * v, Math.sin(a) * v, 40 + Math.random() * 40, 0.11) } },
    draw(W, H) {
      const w = Math.ceil(W / S), h = Math.ceil(H / S); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
      g.clearRect(0, 0, w, h)
      for (const [x, y, r, a] of STAIN) { const s = g.createRadialGradient(w * x, h * y, 0, w * x, h * y, w * r); s.addColorStop(0, "rgba(110,10,28," + a + ")"); s.addColorStop(1, "rgba(110,10,28,0)"); g.fillStyle = s; g.fillRect(0, 0, w, h) }
      for (let i = puffs.length - 1; i >= 0; i--) {
        const p = puffs[i]; p.t += 0.02; p.x += p.vx + Math.sin(p.t * 2 + p.y * 0.01) * 0.5; p.y += p.vy + Math.cos(p.t * 1.7 + p.x * 0.01) * 0.4 - 0.12; p.vx *= 0.965; p.vy *= 0.965; p.r += 0.75; p.a *= 0.978
        if (p.a < 0.008) { puffs.splice(i, 1); continue }
        const q = g.createRadialGradient(p.x / S, p.y / S, 0, p.x / S, p.y / S, p.r / S); q.addColorStop(0, "rgba(150,14,40," + p.a + ")"); q.addColorStop(1, "rgba(120,8,30,0)"); g.fillStyle = q; g.fillRect((p.x - p.r) / S, (p.y - p.r) / S, 2 * p.r / S, 2 * p.r / S)
      }
    },
  }
}

// A tile of streaky halftone for the bars
export function grain(dark) {
  const c = document.createElement("canvas"), g = c.getContext("2d"), w = 160, h = 16; c.width = w; c.height = h; g.fillStyle = dark
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = 0.5 + 0.5 * Math.sin((x / w) * 6.283 * 2 + y * 0.4) * Math.sin((x / w) * 6.283 * 5 - y * 0.3); if (v * 0.8 > BAYER[(y & 7) * 8 + (x & 7)]) g.fillRect(x, y, 1, 1) }
  return "url(" + c.toDataURL() + ")"
}
