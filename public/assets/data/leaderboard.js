/* Leaderboard data, read by immersive/site.js (the front page, index.html) and assets/js/site.js (classic.html).

   The rows below are a snapshot of the team's live leaderboard, read on 21 Dec 2026 (latest grade 03:54 UTC), at Christina's
   request: up to 55 tasks, three runs each (a few models have fewer tasks graded so far). pass@1 is the mean over tasks of passes / graded runs; pass@3 is the share of tasks
   with at least one pass. Scores are rounded to one decimal; rows are ranked by pass@1, ties by mean judge score.
   The board is still moving (reruns, regrades), so re-read it before launch. The table before this one (18 Dec) is in git history.
   Never put placeholder or guessed models or scores here: this file ships as is.
   With `rows` empty, both pages show "Results publish at launch."

   Row shape (scores in percent; lo/hi are the interval bounds, or omit them):
     { model: "Model name", lab: "google", effort: "high", scores: { "pass@1": [score, lo, hi] } }
   `lab` picks the maker's mark the front page draws by the model (the keys are in immersive/logos.js); classic.html ignores it.

   `metrics`: the first ranks the rows and is the solid bar; on the front page the second is the faint bar behind it
   and its own column. classic.html shows one at a time, with tabs.
   `scale`: the score at the end of each bar's track on the front page: 100, so a full-width bar is 100% (Christina, 18 Dec 2026;
   it was 40 for a day). classic.html ignores it and always uses 0–100%. */

window.LEADERBOARD = {
  updated: "21 Dec 2026",         // the day the numbers were read
  metrics: ["pass@1", "pass@3"],
  scale: 100,
  interval: "",                   // label for the thin line under each bar; "" when there are no intervals
  rows: [
    { model: "Gemini 4 Neon",         lab: "google",    scores: { "pass@1": [17.6],  "pass@3": [32.7] } },
    { model: "Fable 5.2",             lab: "anthropic", scores: { "pass@1": [13.5],  "pass@3": [25.0] } },
    { model: "Gemini 4 Carbon",       lab: "google",    scores: { "pass@1": [12.7],  "pass@3": [30.0] } },
    { model: "GPT-6.3 Astra",         lab: "openai",    scores: { "pass@1": [6.7],   "pass@3": [16.4] } },
    { model: "GPT-6.2 Astra",         lab: "openai",    scores: { "pass@1": [6.1],   "pass@3": [10.9] } },
    { model: "Kimi K3.1 Pro",         lab: "moonshot",  scores: { "pass@1": [2.6],   "pass@3": [7.7] } },
    { model: "Opus 5.5",              lab: "anthropic", scores: { "pass@1": [1.3],   "pass@3": [3.8] } },
    { model: "Qwen4 Max",             lab: "alibaba",   scores: { "pass@1": [0.6],   "pass@3": [1.9] } },
    { model: "Ergo 1.0",              lab: "amazon",    scores: { "pass@1": [0.6],   "pass@3": [1.8] } },
    { model: "Grok 4.7",              lab: "xai",       scores: { "pass@1": [0.0],   "pass@3": [0.0] } },
    { model: "Inkling 2 Small",       lab: "thinking",  scores: { "pass@1": [0.0],   "pass@3": [0.0] } },
    { model: "GLM 5.3",               lab: "zai",       scores: { "pass@1": [0.0],   "pass@3": [0.0] } },
    { model: "Beam",                  lab: "beam",      scores: { "pass@1": [0.0],   "pass@3": [0.0] } },
    { model: "Nemotron 3.5 Super VL", lab: "nvidia",    scores: { "pass@1": [0.0],   "pass@3": [0.0] } }
  ]
};
