/* Leaderboard data, read by assets/js/site.js.

   Leave `rows` empty until results are locked by the results owner.
   While it's empty, the page shows "Results publish at launch."
   Never put placeholder or guessed models or scores here: this file ships as is.

   Row shape (scores in percent; lo/hi are the interval bounds, or omit them):
     { model: "Model name", effort: "high", scores: { "pass@1": [score, lo, hi] } }

   List more than one metric in `metrics` and the page adds tabs. The first one shows by default. */

window.LEADERBOARD = {
  updated: "",            // e.g. "15 Jan 2027"
  metrics: ["pass@1"],    // e.g. ["pass@1", "pass@3", "pass^3"]
  interval: "95% CI",     // label for the thin line under each bar; "" if there are no intervals
  rows: []
};
