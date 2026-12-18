/* Leaderboard data, read by immersive/site.js (the front page, index.html) and assets/js/site.js (classic.html).

   The rows below are Christina's table of 18 Dec 2026, copied as given: model names and scores unchanged, in her order.
   Never put placeholder or guessed models or scores here: this file ships as is.
   With `rows` empty, both pages show "Results publish at launch."

   Row shape (scores in percent; lo/hi are the interval bounds, or omit them):
     { model: "Model name", effort: "high", scores: { "pass@1": [score, lo, hi] } }

   `metrics`: the first ranks the rows and is the solid bar; on the front page the second is the faint bar behind it
   and its own column. classic.html shows one at a time, with tabs.
   `scale`: the score at the end of each bar's track on the front page: 100, so a full-width bar is 100% (Christina, 18 Dec 2026;
   it was 40 for a day). classic.html ignores it and always uses 0–100%. */

window.LEADERBOARD = {
  updated: "",                    // e.g. "15 Jan 2027"
  metrics: ["pass@1", "pass@3"],
  scale: 100,
  interval: "",                   // label for the thin line under each bar; "" when there are no intervals
  rows: [
    { model: "Gemini 4 Neon",         scores: { "pass@1": [23.3], "pass@3": [36.4] } },
    { model: "Fable 5.2",             scores: { "pass@1": [18.5], "pass@3": [31.5] } },
    { model: "Gemini 4 Carbon",       scores: { "pass@1": [15.8], "pass@3": [30.9] } },
    { model: "GPT-6.2 Astra",         scores: { "pass@1": [11.7], "pass@3": [16.7] } },
    { model: "GPT-6.3 Astra",         scores: { "pass@1": [10.9], "pass@3": [21.8] } },
    { model: "Opus 5.5",              scores: { "pass@1": [4.8],  "pass@3": [9.1] } },
    { model: "Kimi K3.1 Pro",         scores: { "pass@1": [3.0],  "pass@3": [9.1] } },
    { model: "Ergo 1.0",              scores: { "pass@1": [1.8],  "pass@3": [5.5] } },
    { model: "Grok 4.7",              scores: { "pass@1": [0.6],  "pass@3": [1.8] } },
    { model: "GLM 5.3",               scores: { "pass@1": [0.6],  "pass@3": [1.8] } },
    { model: "Qwen4 Max",             scores: { "pass@1": [0.6],  "pass@3": [1.8] } },
    { model: "Inkling 2 Small",       scores: { "pass@1": [0.0],  "pass@3": [0.0] } },
    { model: "Beam",                  scores: { "pass@1": [0.0],  "pass@3": [0.0] } },
    { model: "Nemotron 3.5 Super VL", scores: { "pass@1": [0.0],  "pass@3": [0.0] } }
  ]
};
