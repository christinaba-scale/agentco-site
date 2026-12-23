/* Leaderboard data, read by immersive/site.js (the front page, index.html) and assets/js/site.js (classic.html).

   Scores and intervals: the team's leaderboard table of 23 Dec 2026 (Christina): 17 rows, pass@1 over all 55 tasks,
   three runs each, in its order. Three models are new in it: Claude Opus 5.6 and Claude Sonnet 5.6 (Claude Code, max)
   and Muse Wonder 1.0 (Muse Code; the table gives no effort label and no maker, so the row has neither and wears a plain
   dot). The other 14 scores are unchanged from 22 Dec.
   The table gives each interval as score plus or minus one half-width (its lower and upper columns are equal), so the
   bounds here are score - d and score + d; where score - d falls below 0 (Ergo 1.0, Claude Opus 5.5, Qwen4 Max) the
   lower bound is 0, since a pass rate cannot be negative. Every interval changed from the 22 Dec bootstrap bounds
   (Gemini 4 Neon was 15.2 to 32.7; it is 23.6 +/- 8.75 now). The table does not state the interval's level; the key
   still says 95%, as the earlier bootstrap did: confirm with the results owner.
   Names, agents and effort labels as the table writes them ("Model (Agent) effort", the Labs naming policy; here that
   is three fields). Gemini 4 Carbon's effort is high and Gemini 4 Neon's xhigh.
   Rows that scored 0 carry a 0 to 0 interval at the source; they are copied as given.
   The board ranks rows by score (ties keep this file's order) and numbers them 1, 2, 3...; this file is in the table's order.
   cost.js has the 14 earlier models only (the three new ones have no cost data yet, so the cost chart leaves them out);
   their pass rates there still match these.
   The board may still move (reruns, regrades), so re-read it before launch.
   Never put placeholder or guessed models or scores here: this file ships as is.
   With `rows` empty, both pages show "Results publish at launch."

   Row shape (scores in percent; lo/hi are the interval bounds, or omit them):
     { model: "Model name", agent: "Harness", effort: "max", lab: "google", scores: { "pass@1": [score, lo, hi] } }
   `model` is the name the cost chart shows too (assets/data/cost.js maps its own names to it with `lb`).
   `agent` and `effort` follow the model on the front page as "(Agent) effort"; classic.html shows the effort only.
   `new: true` puts a small "New" pill after the row's name on the front page (Claude Opus 5.6 and Claude Sonnet 5.6, new on
   23 Dec 2026; not Muse Wonder 1.0, at Christina's request); classic.html ignores it.
   `lab` is the sheet's company code; it picks the maker's mark the front page draws by the model (the keys are in
   immersive/logos.js); classic.html ignores it.

   `metrics`: the first ranks the rows and is the solid bar. A second one, if given, is the faint bar behind it and
   its own column on the front page. classic.html shows one at a time, with tabs.
   `interval`: the label for the interval, used in the key under the board. With it set and three numbers on a row,
   the front page draws an error bar over the row's bar and lists the bounds in the last column.
   `scale`: the score at the end of each bar's track on the front page: 100, so a full-width bar is 100% (18 Dec 2026;
   it was 40 for a day). classic.html ignores it and always uses 0–100%. */

window.LEADERBOARD = {
  updated: "23 Dec 2026",         // the day the numbers were read
  metrics: ["pass@1"],
  scale: 100,
  interval: "95% confidence interval",
  rows: [
    { model: "Gemini 4 Neon",           agent: "Antigravity CLI",  effort: "xhigh",  lab: "google",           scores: { "pass@1": [23.6, 14.85, 32.35] } },
    { model: "Claude Opus 5.6",         agent: "Claude Code",      effort: "max",    lab: "anthropic",        new: true, scores: { "pass@1": [20.6, 11.5, 29.7] } },
    { model: "Claude Fable 5.2",        agent: "Claude Code",      effort: "max",    lab: "anthropic",        scores: { "pass@1": [12.7, 6.05, 19.35] } },
    { model: "Gemini 4 Carbon",         agent: "Antigravity CLI",  effort: "high",   lab: "google",           scores: { "pass@1": [11.5, 6.35, 16.65] } },
    { model: "GPT 6.3 Astra",           agent: "Codex",            effort: "max",    lab: "openai",           scores: { "pass@1": [10.3, 4.2, 16.4] } },
    { model: "Claude Sonnet 5.6",       agent: "Claude Code",      effort: "max",    lab: "anthropic",        new: true, scores: { "pass@1": [7.9, 1.8, 14] } },
    { model: "GPT 6.2 Astra",           agent: "Codex",            effort: "max",    lab: "openai",           scores: { "pass@1": [5.5, 0.95, 10.05] } },
    { model: "Kimi K3.1 Pro",           agent: "OpenCode",         effort: "max",    lab: "moonshot",         scores: { "pass@1": [3, 0.55, 5.45] } },
    { model: "Ergo 1.0",                agent: "OpenCode",         effort: "max",    lab: "amazon",           scores: { "pass@1": [1.2, 0, 2.7] } },
    { model: "Claude Opus 5.5",         agent: "Claude Code",      effort: "max",    lab: "anthropic",        scores: { "pass@1": [0.6, 0, 1.5] } },
    { model: "Qwen4 Max",               agent: "OpenCode",         effort: "max",    lab: "alibaba",          scores: { "pass@1": [0.6, 0, 1.5] } },
    { model: "Grok 4.7",                agent: "Grok Build",       effort: "max",    lab: "xai",              scores: { "pass@1": [0, 0, 0] } },
    { model: "Inkling 2 Small",         agent: "OpenCode",         effort: "max",    lab: "thinkingmachines", scores: { "pass@1": [0, 0, 0] } },
    { model: "GLM 5.3",                 agent: "OpenCode",         effort: "max",    lab: "zai",              scores: { "pass@1": [0, 0, 0] } },
    { model: "Muse Wonder 1.0",         agent: "Muse Code",        effort: "",                                scores: { "pass@1": [0, 0, 0] } },
    { model: "Beam 1.0",                agent: "OpenCode",         effort: "max",    lab: "reflection",       scores: { "pass@1": [0, 0, 0] } },
    { model: "Nemotron 3.5 Super VL",   agent: "OpenCode",         effort: "max",    lab: "nvidia",           scores: { "pass@1": [0, 0, 0] } }
  ]
};
