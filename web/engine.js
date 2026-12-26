// Loads the Blood engine and passes text and numbers in and out of its memory. No logic lives here.
const enc = new TextEncoder(), dec = new TextDecoder()

export async function openBrain(wasmBytes, json) {
  const { instance } = await WebAssembly.instantiate(wasmBytes, {})
  const e = instance.exports
  e.__wasm_call_ctors?.()
  const put = (bytes) => { const p = e.blood_alloc(Math.max(bytes.length, 1), 16) >>> 0; new Uint8Array(e.memory.buffer).set(bytes, p); return p }
  const SIZE = 1 << 19, out = e.blood_alloc(SIZE, 16) >>> 0
  const read = (n) => { if (!n) throw new Error("the engine returned nothing"); return JSON.parse(dec.decode(new Uint8Array(e.memory.buffer, out, n))) }
  const text = (s) => enc.encode(String(s).normalize("NFKC"))

  const raw = typeof json === "string" ? enc.encode(json) : json, at = put(raw)
  const h = e.bb_open(at, raw.length)
  e.blood_free(at, raw.length)
  if (!h) throw new Error("the engine could not read brain.json")

  const shape = read(e.bb_shape(h, out, SIZE)), n = shape.label.length
  return {
    shape,
    ask(question, about) {
      const q = text(question), a = about ? enc.encode(JSON.stringify(about)) : new Uint8Array(0), qp = put(q), ap = put(a)
      const size = e.bb_ask(h, qp, q.length, ap, a.length, out, SIZE)
      e.blood_free(qp, Math.max(q.length, 1)); e.blood_free(ap, Math.max(a.length, 1))
      return read(size)
    },
    words(question) { const q = text(question), qp = put(q), size = e.bb_words(h, qp, q.length, out, SIZE); e.blood_free(qp, Math.max(q.length, 1)); return read(size) },
    ways: (from, to) => read(e.bb_ways(h, from, to, out, SIZE)),
    path: (from, to) => read(e.bb_path(h, from, to, out, SIZE)),
    // x, y pairs, one per node; read them before the next call
    step(steps, heat, grabbed = -1, x = 0, y = 0) { e.bb_step(h, steps, heat, grabbed, x, y, out, SIZE / 4); return new Float32Array(e.memory.buffer, out, n * 2) },
  }
}
