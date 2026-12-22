/* Leaderboard data, read by immersive/site.js (the front page, index.html) and assets/js/site.js (classic.html).

   The rows below are the team's leaderboard results sheet, read on 21 Dec 2026 at Christina's request and copied as
   given: its names, its order (the sheet's rank), its score, and the lower and upper bounds of its confidence interval.
   The sheet names each row "Model (Agent) effort", the Labs naming policy; here that is three fields.
   The sheet's one score column is the pass rate over every graded run (55 tasks, three runs each, so each value is a
   multiple of 1/165): the page calls it pass@1, as before. The sheet has no pass@3, so the page no longer shows one;
   the table before this one (pass@1 and pass@3, no intervals) is in git history.
   The sheet does not say what level the interval is (95% or other) or how it was computed: ask the results owner
   before the page states either. Rows that scored 0 carry a 0 to 0 interval in the sheet; they are copied as given.
   The board may still move (reruns, regrades), so re-read the sheet before launch.
   Never put placeholder or guessed models or scores here: this file ships as is.
   With `rows` empty, both pages show "Results publish at launch."

   Row shape (scores in percent; lo/hi are the interval bounds, or omit them):
     { model: "Model name", agent: "Harness", effort: "max", lab: "google", scores: { "pass@1": [score, lo, hi] } }
   `model` is the name the cost chart shows too (assets/data/cost.js maps its own names to it with `lb`).
   `agent` and `effort` follow the model on the front page as "(Agent) effort"; classic.html shows the effort only.
   `lab` is the sheet's company code; it picks the maker's mark the front page draws by the model (the keys are in
   immersive/logos.js); classic.html ignores it.

   `metrics`: the first ranks the rows and is the solid bar. A second one, if given, is the faint bar behind it and
   its own column on the front page. classic.html shows one at a time, with tabs.
   `interval`: the label for the interval, used in the key under the board. With it set and three numbers on a row,
   the front page draws an error bar over the row's bar and lists the bounds in the last column.
   `scale`: the score at the end of each bar's track on the front page: 100, so a full-width bar is 100% (Christina, 18 Dec 2026;
   it was 40 for a day). classic.html ignores it and always uses 0–100%. */

window.LEADERBOARD = {
  updated: "21 Dec 2026",         // the day the numbers were read
  metrics: ["pass@1"],
  scale: 100,
  interval: "Confidence interval",
  rows: [
    { model: "Gemini 4 Neon",         agent: "Antigravity CLI", effort: "max", lab: "google",           scores: { "pass@1": [16.4, 8.5, 24.8] } },
    { model: "Claude Fable 5.2",      agent: "Claude Code",     effort: "max", lab: "anthropic",        scores: { "pass@1": [13.3, 7.3, 21.8] } },
    { model: "Gemini 4 Carbon",       agent: "Antigravity CLI", effort: "max", lab: "google",           scores: { "pass@1": [11.5, 5.5, 18.2] } },
    { model: "GPT 6.3 Astra",         agent: "Codex",           effort: "max", lab: "openai",           scores: { "pass@1": [10.9, 4.2, 17.6] } },
    { model: "GPT 6.2 Astra",         agent: "Codex",           effort: "max", lab: "openai",           scores: { "pass@1": [5.5, 0.6, 10.9] } },
    { model: "Kimi K3.1 Pro",         agent: "OpenCode",        effort: "max", lab: "moonshot",         scores: { "pass@1": [2.4, 0, 5.5] } },
    { model: "Ergo 1.0",              agent: "OpenCode",        effort: "max", lab: "amazon",           scores: { "pass@1": [1.2, 0, 3.6] } },
    { model: "Claude Opus 5.5",       agent: "Claude Code",     effort: "max", lab: "anthropic",        scores: { "pass@1": [0.6, 0, 3] } },
    { model: "Qwen4 Max",             agent: "OpenCode",        effort: "max", lab: "alibaba",          scores: { "pass@1": [0.6, 0, 2.4] } },
    { model: "Grok 4.7",              agent: "Grok Build",      effort: "max", lab: "xai",              scores: { "pass@1": [0, 0, 0] } },
    { model: "Inkling 2 Small",       agent: "OpenCode",        effort: "max", lab: "thinkingmachines", scores: { "pass@1": [0, 0, 0] } },
    { model: "GLM 5.3",               agent: "OpenCode",        effort: "max", lab: "zai",              scores: { "pass@1": [0, 0, 0] } },
    { model: "Beam 1.0",              agent: "OpenCode",        effort: "max", lab: "reflection",       scores: { "pass@1": [0, 0, 0] } },
    { model: "Nemotron 3.5 Super VL", agent: "OpenCode",        effort: "max", lab: "nvidia",           scores: { "pass@1": [0, 0, 0] } }
  ]
};
