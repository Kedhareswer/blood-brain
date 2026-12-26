<div align="center">

<a href="https://kedhar-brain.pages.dev"><img src="media/home.png" alt="The words BLOOD BRAIN in torn red type, with a halftone brain hanging from them. Red vessels run through the brain to labelled points such as React, LangChain and Blood Brain." width="100%"></a>

# Blood Brain

### I rewrote my second brain in Blood.

It used to be JavaScript. Now it's a WebAssembly engine written in [Blood](https://blood-lang.org/),
drawn as an actual brain. Ask it something and watch the blood reach the answer.

[![test](https://github.com/Kedhareswer/blood-brain/actions/workflows/test.yml/badge.svg)](https://github.com/Kedhareswer/blood-brain/actions/workflows/test.yml)
[![Live](https://img.shields.io/badge/live-kedhar--brain.pages.dev-dc1f3a)](https://kedhar-brain.pages.dev)
[![Blood 0.0.23](https://img.shields.io/badge/blood-0.0.23-7a0c1c)](https://github.com/anomalyco/blood)
[![License: MIT](https://img.shields.io/badge/license-MIT-333)](LICENSE)

**[Open it](https://kedhar-brain.pages.dev)** | [How it works](#how-it-works) | [Is it faster?](#is-it-actually-faster) | [Break it](#break-it) | [Run it](#run-it)

</div>

---

## Ask it something

<img src="media/ask.gif" alt="Typing the question How is this project connected to your portfolio. The headline lifts away, the vessels turn grey, and red runs from the stem to Blood Brain, through WASM, to the portfolio." width="100%">

My second brain is a graph of 141 projects and everything I used to build them. You can ask it a question, click any point, or trace a path between two of them.

There's no server and no language model. The whole thing runs in your tab. (Turn your Wi-Fi off after it loads. It keeps answering.)

Some to start with:

| Ask | What you get |
|---|---|
| `What is QuantumPDF built with?` | Its tools, each one a button to the next question |
| `Projects without Python` | 87 of them. It understands *without* |
| `Compare QuantumPDF and Texlume` | The tools they share |
| `What did you build in 2024?` | 14 projects |
| `wich projcts use pytroch` | The right answer anyway |

<img src="media/answer.png" alt="The answer to What is QuantumPDF built with: the project's name as a heading, then its tools as buttons, with the path to it lit up on the brain." width="100%">

## How it works

**It reads every word.** Names get matched against the graph, typos get repaired, and words that carry nothing get dropped.

<img src="media/reads.gif" alt="A scanning window moves over the misspelt question which projcts use pytroch and pyhton, striking out empty words and matching PyTorch and Python." width="100%">

**The rarest link wins.** Saying two projects both use TypeScript tells you nothing. So passing through a busy thing costs more, and the path takes the rarest thing two projects share.

<img src="media/routes.gif" alt="Six routes between two projects run against each other. Vercel, with only 12 links, arrives first and the other five are called off." width="100%">

```blood
fn Net.tolls(g: Net) -> Vec<f64> {
    let busy = g.links()
    let toll: Vec<f64> = []
    for i in 0..g.label.len() {
        toll.push(match g.kind[i] {
            "person" => 60.0
            "region" => 40.0
            _ => 3.0 + std.f64.ln(1.0 + busy[i])
        })
    }
    toll
}
```

**Then it draws.** The layout, the vessels and the path all come out of the engine. The page only paints them.

## Is it actually faster?

Yes. Usually about twice as fast as my JavaScript, with the same answer to all 750 test questions.

<img src="media/race.gif" alt="Both engines answer the same 750 questions side by side. Blood finishes with the shorter bar." width="100%">

It took me three tries to get an honest number:

1. **"9× faster!"** It wasn't. My JavaScript had one check in the wrong place. I fixed the JavaScript.
2. **"1.5× faster."** Also wrong, this time in the other direction. I'd built Blood for the smallest file, and it rebuilt its text patterns on every question.
3. **About 2×.** Both sides fixed. I've seen anything from 1.75× to 2.6× on my PC, depending on what else is running.

The catch is size: the Blood engine is a 275 KB download and the JavaScript one is 18 KB. Don't take my word for any of this. The race runs [on the page](https://kedhar-brain.pages.dev/#race), on your machine.

## Break it

I tried. I couldn't crash it, but it doesn't know everything:

- **It refuses** salary, phone number and relationship questions.
- **It doesn't know** anything outside the graph. COBOL, the capital of France, opinions.
- **It gets some wrong.** Three of the 750, plus things like `Write me a poem`, where it lists programming languages. (Technically languages.)

<img src="media/limits.png" alt="The Try to break it section on its Wrong tab, listing questions the engine answers badly and what the right answer would be." width="100%">

The 750 questions are the ones its rules were tuned on. They show that the rewrite is faithful, not that it's right about everything.

## Run it

You only need Node. The built engine is already in `web/`.

```sh
git clone https://github.com/Kedhareswer/blood-brain
cd blood-brain
npm start
```

Then open http://localhost:4173.

### Rebuild the engine

You also need Blood **0.0.23**. It's a pre-alpha, so other versions may not compile this. Set `BLOOD` to the compiler's path if it isn't on your PATH.

| Command | What it does |
|---|---|
| `npm run build` | Compiles `engine/` to `web/brain.wasm` |
| `npm run data` | Rewrites the public data and the code samples shown on the page |
| `npm test` | Asks both engines all 750 questions and fails if one answer differs |

## What's where

| Folder | What's in it |
|---|---|
| `engine/` | The Blood. `net.blood` is the graph and path finder, `ask.blood`, `reason.blood` and `say.blood` answer, `rx.blood` is a small pattern matcher |
| `web/` | The page. Plain HTML, CSS and JavaScript, no framework |
| `reference/` | The JavaScript engine this was ported from |
| `test/` | The 750 questions and the comparison |

The code is yours to reuse under MIT. The graph is about me, so swap in your own data in `web/brain.json`.

## Credits

- [Blood](https://github.com/anomalyco/blood) by Anomaly. The page's look is modelled on [blood-lang.org](https://blood-lang.org/). This is a fan project and isn't affiliated with them.
- Anton, OpenMono and Sedgwick Ave Display, under the SIL Open Font License. The licences are in `web/fonts/`.
- The dither and the button's pixel fill come from [my free components](https://kedhar-components.pages.dev/).

<div align="center">
<br>

Made by [Kedhar](https://kedhar.pages.dev)

</div>
