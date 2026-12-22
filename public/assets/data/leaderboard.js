/* Leaderboard data, read by immersive/site.js (the front page, index.html) and assets/js/site.js (classic.html).

   Scores and intervals: the team's live "Commercial Bench leaderboard" page (Kai Hackney's, the source of truth for
   the ranking), read on 22 Dec 2026: pass@1 over all 55 tasks, three runs each, with its 95% bootstrap interval.
   Names, agents and effort labels: Christina's leaderboard results sheet of 21 Dec 2026 ("Model (Agent) effort", the
   Labs naming policy; here that is three fields). The sheet's scores are older than the ones here.
   What moved from the sheet: Gemini 4 Neon 16.4 to 22.4 (its 50 single-turn tasks were rerun at xhigh effort, so its
   label is xhigh here; its 5 long tasks are still the earlier runs), Claude Fable 5.2 13.3 to 12.7, GPT 6.3 Astra 10.9
   to 10.3 and Kimi K3.1 Pro 2.4 to 3.0. The order did not change.
   Later on 22 Dec (Christina, from the team's final results table): Gemini 4 Neon 22.4 to 23.6 (39 of 165 runs,
   after its last xhigh reruns landed; unfilled runs count as failed). The table gives no interval; Christina gave
   Neon's the same day: 15.2 to 32.7 (it replaces 13.3 to 32.1, which went with 22.4). The other 13 rows are the
   same in that table.
   Gemini 4 Carbon's effort label is high, not max (Christina, 22 Dec 2026); Gemini 4 Neon's is xhigh.
   Rows that scored 0 carry a 0 to 0 interval at the source; they are copied as given.
   The board may still move (reruns, regrades), so re-read it before launch, together with cost.js: the two match.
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
  updated: "22 Dec 2026",         // the day the numbers were read
  metrics: ["pass@1"],
  scale: 100,
  interval: "95% confidence interval",
  rows: [
    { model: "Gemini 4 Neon",         agent: "Antigravity CLI", effort: "xhigh", lab: "google",         scores: { "pass@1": [23.6, 15.2, 32.7] } },
    { model: "Claude Fable 5.2",      agent: "Claude Code",     effort: "max", lab: "anthropic",        scores: { "pass@1": [12.7, 6.1, 21.2] } },
    { model: "Gemini 4 Carbon",       agent: "Antigravity CLI", effort: "high", lab: "google",          scores: { "pass@1": [11.5, 5.5, 18.2] } },
    { model: "GPT 6.3 Astra",         agent: "Codex",           effort: "max", lab: "openai",           scores: { "pass@1": [10.3, 4.2, 17] } },
    { model: "GPT 6.2 Astra",         agent: "Codex",           effort: "max", lab: "openai",           scores: { "pass@1": [5.5, 0.6, 10.9] } },
    { model: "Kimi K3.1 Pro",         agent: "OpenCode",        effort: "max", lab: "moonshot",         scores: { "pass@1": [3, 0, 6.7] } },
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
