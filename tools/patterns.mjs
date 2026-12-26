// Lists every pattern the engine uses, so each one is compiled once when the page opens.
import { readFileSync, writeFileSync } from "node:fs"
const here = (f) => new URL("../engine/" + f, import.meta.url), found = new Set()
for (const f of ["ask.blood", "say.blood", "reason.blood"]) {
  const src = readFileSync(here(f), "utf8")
  for (const m of src.matchAll(/(r#"[^\n]*?"#)|\bhit\(("[^"\n]*")/g)) found.add(m[1] || m[2])
}
writeFileSync(here("patterns.blood"), "/// Every pattern in the question rules. Written by tools/patterns.mjs. Don't edit by hand.\nnamespace brain\n\npub fn all_rules() -> Map<str, Pattern> {\n    let out: Map<str, Pattern> = Map.new()\n    for src in [\n" + [...found].map((p) => "        " + p).join("\n") + "\n    ] { out.insert(src.clone(), pattern(src)) }\n    out\n}\n")
