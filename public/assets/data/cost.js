/* Cost and output tokens per run against score, for the front page's second hero panel ("And how much would it
   cost?", immersive/cost.js).

   DRAFT until the results owner confirms. Copied on 22 Dec 2026 from the team's "Commercial Bench: cost vs score"
   chart (its saved snapshot and its cost_vs_score.csv, which agree), as given there. Re-copied later the same day:
   against the earlier copy only Gemini 4 Neon moved, and every Neon number below is now the chart's.
   Re-copied on 23 Dec 2026: the chart added Claude Opus 5.6, Claude Sonnet 5.6 and Muse Wonder 1.0 (follow-up runs);
   the 14 earlier models are unchanged from the 22 Dec copy. The new models' cost covers only the runs with a cost
   record: Opus 5.6 2 of 15 SLH runs and 152 of 165 overall, Sonnet 5.6 3 of 15 SLH and 153 of 165, Muse Wonder 1.0
   149 of 150 ST and 164 of 165. Their pass rates match leaderboard.js (Opus 5.6 0.2061 = 34 of 165, Sonnet 5.6
   0.0788 = 13 of 165, Muse Wonder 1.0 0); none passes an SLH task.
   The older snapshots are in git history.
   The chart's own notes on these numbers:
     - pass and score count three slots for every task and model; a slot still unfilled at the lock counts as not
       passing. runs, cost and tokens cover only the counted runs that completed, so runs can be below 150 (ST) or 15 (SLH).
     - SLH is thin and uneven (2 to 15 completed runs per model) and no model passes an SLH task, so SLH means are
       not comparable across models; "all" mixes ST and SLH runs in different proportions per model.
     - its pass rates match the leaderboard's (leaderboard.js) for every model.
     - Gemini 4 Neon is its xhigh reruns, as on the leaderboard. ST: 150 runs, with cost and tokens over the 143
       that have a cost record. SLH: 15 runs, of which 2 finished and count at their graded score; the other 13
       were still running at their 8-hour check-in and count at a grade of the conversation up to then (steps not
       reached score 0, so that score is a floor). Its SLH cost and tokens are the 2 finished runs only, and its
       "all" cost and tokens are the 145 runs with a cost record (143 ST and 2 SLH), though `runs` says 165.
   Neon over all runs: pass rate 0.2364 (39 of 165, as leaderboard.js) and mean score 0.7424 (the front page's
   first Key Findings card says 74.2%). The team's results table gives Neon's ST runs as rubric 76.8% and $10.98
   per run; the chart's 0.7634 and $10.476 are what is plotted.
   Set `draft` to false once the results owner confirms the numbers.

   Per model and scope:
     runs, tasks   counted runs that completed, and the tasks they cover
     pass          pass rate: the share of run slots that scored 1
     score         mean score, 0 to 1
     mean, median  the model's own cost per run in USD, at list prices (an estimate, not an invoice);
                   judge, user-simulator and sandbox costs are left out. null: the model has no list price.
     outK          the model's own output tokens per run, mean, in thousands, summed over every attempt in the run;
                   judge and user-simulator tokens are left out. The chart gives no median for tokens.
   A model with no entry for a scope has no counted runs there.

   `scopes` is [key, button label] in button order; `scope` is the one shown first.
   `lb` is the model's name on the leaderboard (leaderboard.js) where the two sources spell it differently. */
window.COST = {
  asOf: "23 Dec 2026",
  draft: true,
  scope: "all",
  scopes: [["ST", "ST"], ["SLH", "SLH"], ["all", "All"]],
  models: [
    { name: "Gemini 4 Neon",
      ST:  { runs: 150, tasks: 50, pass: 0.26,   score: 0.7634, mean: 10.476,  median: 8.439,   outK: 260.7 },
      SLH: { runs: 15,  tasks: 5,  pass: 0,      score: 0.5316, mean: 97.555,  median: 97.555,  outK: 2676.7 },
      all: { runs: 165, tasks: 55, pass: 0.2364, score: 0.7424, mean: 11.677,  median: 8.439,   outK: 294 } },
    { name: "Fable 5.2", lb: "Claude Fable 5.2",
      ST:  { runs: 150, tasks: 50, pass: 0.14,   score: 0.6679, mean: 27.653,  median: 18.018,  outK: 146 },
      SLH: { runs: 2,   tasks: 1,  pass: 0,      score: 0.2808, mean: 176.378, median: 176.378, outK: 1510.1 },
      all: { runs: 152, tasks: 51, pass: 0.1273, score: 0.6327, mean: 29.61,   median: 18.163,  outK: 163.9 } },
    { name: "Gemini 4 Carbon",
      ST:  { runs: 150, tasks: 50, pass: 0.1267, score: 0.6941, mean: 13.194,  median: 10.598,  outK: 206.4 },
      all: { runs: 150, tasks: 50, pass: 0.1152, score: 0.6374, mean: 13.194,  median: 10.598,  outK: 206.4 } },
    { name: "GPT-6.2 Astra", lb: "GPT 6.2 Astra",
      ST:  { runs: 150, tasks: 50, pass: 0.06,   score: 0.6294, mean: 3.746,   median: 3.628,   outK: 26 },
      SLH: { runs: 15,  tasks: 5,  pass: 0,      score: 0.7295, mean: 112.833, median: 116.531, outK: 828.8 },
      all: { runs: 165, tasks: 55, pass: 0.0545, score: 0.6385, mean: 13.663,  median: 3.783,   outK: 99 } },
    { name: "GPT-6.3 Astra", lb: "GPT 6.3 Astra",
      ST:  { runs: 150, tasks: 50, pass: 0.1133, score: 0.6831, mean: 4.188,   median: 3.986,   outK: 21.4 },
      SLH: { runs: 12,  tasks: 4,  pass: 0,      score: 0.6565, mean: 157.022, median: 168.466, outK: 788.9 },
      all: { runs: 162, tasks: 54, pass: 0.103,  score: 0.6807, mean: 15.509,  median: 4.148,   outK: 78.2 } },
    { name: "Opus 5.5", lb: "Claude Opus 5.5",
      ST:  { runs: 150, tasks: 50, pass: 0.0067, score: 0.5426, mean: 9.264,   median: 8.707,   outK: 67.7 },
      SLH: { runs: 6,   tasks: 3,  pass: 0,      score: 0.2704, mean: 201.609, median: 251.972, outK: 1750.9 },
      all: { runs: 156, tasks: 53, pass: 0.0061, score: 0.5179, mean: 16.662,  median: 8.835,   outK: 132.4 } },
    { name: "Opus 5.6", lb: "Claude Opus 5.6",
      ST:  { runs: 150, tasks: 50, pass: 0.2267, score: 0.7173, mean: 14.336,  median: 12.471,  outK: 176.9 },
      SLH: { runs: 15,  tasks: 5,  pass: 0,      score: 0.0499, mean: 67.503,  median: 67.503,  outK: 166.1 },
      all: { runs: 165, tasks: 55, pass: 0.2061, score: 0.6567, mean: 15.036,  median: 12.58,   outK: 175.9 } },
    { name: "Sonnet 5.6", lb: "Claude Sonnet 5.6",
      ST:  { runs: 150, tasks: 50, pass: 0.0867, score: 0.584,  mean: 6.375,   median: 5.338,   outK: 143.7 },
      SLH: { runs: 15,  tasks: 5,  pass: 0,      score: 0.0652, mean: 32.502,  median: 35.797,  outK: 203 },
      all: { runs: 165, tasks: 55, pass: 0.0788, score: 0.5368, mean: 6.888,   median: 5.382,   outK: 149.1 } },
    { name: "Kimi K3.1 Pro",
      ST:  { runs: 150, tasks: 50, pass: 0.0333, score: 0.52,   mean: 9.809,   median: 6.585,   outK: 138.8 },
      SLH: { runs: 2,   tasks: 1,  pass: 0,      score: 0.261,  mean: 145.863, median: 145.863, outK: 2687.7 },
      all: { runs: 152, tasks: 51, pass: 0.0303, score: 0.4965, mean: 11.599,  median: 6.685,   outK: 172.3 } },
    { name: "Ergo 1.0",
      ST:  { runs: 150, tasks: 50, pass: 0.0133, score: 0.4425, mean: 2.933,   median: 1.742,   outK: 133.1 },
      SLH: { runs: 3,   tasks: 1,  pass: 0,      score: 0.0828, mean: 21.934,  median: 16.072,  outK: 1044 },
      all: { runs: 153, tasks: 51, pass: 0.0121, score: 0.4098, mean: 3.305,   median: 1.777,   outK: 151 } },
    { name: "Grok 4.7",
      ST:  { runs: 150, tasks: 50, pass: 0,      score: 0.4754, mean: 4.368,   median: 3.775,   outK: 47.2 },
      SLH: { runs: 13,  tasks: 5,  pass: 0,      score: 0.4912, mean: 99.451,  median: 104.069, outK: 867.8 },
      all: { runs: 163, tasks: 55, pass: 0,      score: 0.4768, mean: 11.951,  median: 3.941,   outK: 112.6 } },
    { name: "GLM 5.3",
      ST:  { runs: 150, tasks: 50, pass: 0,      score: 0.4221, mean: 7.152,   median: 5.636,   outK: 127.3 },
      SLH: { runs: 14,  tasks: 5,  pass: 0,      score: 0.5014, mean: 47.533,  median: 47.403,  outK: 784.1 },
      all: { runs: 164, tasks: 55, pass: 0,      score: 0.4293, mean: 10.599,  median: 6.268,   outK: 183.3 } },
    { name: "Qwen4 Max",
      ST:  { runs: 150, tasks: 50, pass: 0.0067, score: 0.4432, mean: 2.564,   median: 1.991,   outK: 69.5 },
      SLH: { runs: 5,   tasks: 3,  pass: 0,      score: 0.226,  mean: 25.595,  median: 27.989,  outK: 975.8 },
      all: { runs: 155, tasks: 53, pass: 0.0061, score: 0.4235, mean: 3.307,   median: 2.03,    outK: 98.8 } },
    { name: "Inkling 2 Small",
      ST:  { runs: 150, tasks: 50, pass: 0,      score: 0.4395, mean: 0.662,   median: 0.56,    outK: 28.9 },
      SLH: { runs: 15,  tasks: 5,  pass: 0,      score: 0.457,  mean: 9.083,   median: 8.39,    outK: 458.3 },
      all: { runs: 165, tasks: 55, pass: 0,      score: 0.4411, mean: 1.427,   median: 0.605,   outK: 67.9 } },
    { name: "Beam", lb: "Beam 1.0",
      ST:  { runs: 150, tasks: 50, pass: 0,      score: 0.3407, mean: null,    median: null,    outK: 26 },
      SLH: { runs: 15,  tasks: 5,  pass: 0,      score: 0.1603, mean: null,    median: null,    outK: 94.9 },
      all: { runs: 165, tasks: 55, pass: 0,      score: 0.3243, mean: null,    median: null,    outK: 32.2 } },
    { name: "Muse Wonder 1.0",
      ST:  { runs: 150, tasks: 50, pass: 0,      score: 0.4253, mean: 17.34,   median: 14.555,  outK: 37.2 },
      SLH: { runs: 15,  tasks: 5,  pass: 0,      score: 0.1068, mean: 33.75,   median: 36.336,  outK: 93.7 },
      all: { runs: 165, tasks: 55, pass: 0,      score: 0.3963, mean: 18.841,  median: 15.681,  outK: 42.3 } },
    { name: "Nemotron 3.5 Super", lb: "Nemotron 3.5 Super VL",
      ST:  { runs: 150, tasks: 50, pass: 0,      score: 0.2406, mean: null,    median: null,    outK: 36.7 },
      SLH: { runs: 15,  tasks: 5,  pass: 0,      score: 0.0797, mean: null,    median: null,    outK: 113 },
      all: { runs: 165, tasks: 55, pass: 0,      score: 0.226,  mean: null,    median: null,    outK: 43.7 } }
  ]
};
