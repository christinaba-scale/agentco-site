/* Cost per run against score, for the front page's second hero panel ("And how much would it cost?", immersive/cost.js).

   DRAFT. Copied on 20 Dec 2026 from the team's "Commercial Bench: cost vs score (draft)" chart, as given there:
   counted leaderboard runs as of 18 Dec 2026 (the first 3 completed runs per task and model). That chart calls
   every number provisional: its ST scope covered 31 tasks per model at the time, and its SLH scope has 1 to 15
   runs per model. Replace this file once the results owner locks the numbers, then set `draft` to false.

   Per model and scope:
     runs, tasks   counted runs, and the tasks they cover
     pass          pass rate: the share of runs that scored 1
     score         mean score, 0 to 1
     mean, median  the model's own cost per run in USD, at list prices (an estimate, not an invoice);
                   judge, user-simulator and sandbox costs are left out. null: the model has no list price.
   A model with no entry for a scope has no counted runs there.

   `scopes` is [key, button label] in button order; `scope` is the one shown first.
   `lb` is the model's name on the leaderboard (leaderboard.js) where the two sources spell it differently. */
window.COST = {
  asOf: "18 Dec 2026",
  draft: true,
  scope: "all",
  scopes: [["ST", "ST"], ["SLH", "SLH"], ["all", "All"]],
  models: [
    { name: "Gemini 4 Neon",
      ST:  { runs: 92,  tasks: 31, pass: 0.25,   score: 0.7341, mean: 6.943,   median: 5.844 },
      SLH: { runs: 15,  tasks: 5,  pass: 0,      score: 0.6153, mean: 61.23,   median: 52.765 },
      all: { runs: 107, tasks: 36, pass: 0.215,  score: 0.7174, mean: 14.553,  median: 6.57 } },
    { name: "Fable 5.2",
      ST:  { runs: 93,  tasks: 31, pass: 0.172,  score: 0.6831, mean: 23.023,  median: 17.625 },
      SLH: { runs: 3,   tasks: 1,  pass: 0,      score: 0.497,  mean: 183.329, median: 197.23 },
      all: { runs: 96,  tasks: 32, pass: 0.1667, score: 0.6773, mean: 28.033,  median: 17.914 } },
    { name: "Gemini 4 Carbon",
      ST:  { runs: 93,  tasks: 31, pass: 0.129,  score: 0.6758, mean: 13.479,  median: 10.32 },
      all: { runs: 93,  tasks: 31, pass: 0.129,  score: 0.6758, mean: 13.479,  median: 10.32 } },
    { name: "GPT-6.2 Astra",
      ST:  { runs: 93,  tasks: 31, pass: 0.1183, score: 0.636,  mean: 3.665,   median: 3.599 },
      SLH: { runs: 12,  tasks: 4,  pass: 0,      score: 0.727,  mean: 123.703, median: 123.052 },
      all: { runs: 105, tasks: 35, pass: 0.1048, score: 0.6464, mean: 17.384,  median: 3.79 } },
    { name: "GPT-6.3 Astra",
      ST:  { runs: 93,  tasks: 31, pass: 0.0753, score: 0.6152, mean: 6.641,   median: 6.058 },
      SLH: { runs: 7,   tasks: 3,  pass: 0,      score: 0.6073, mean: 124.464, median: 129.831 },
      all: { runs: 100, tasks: 34, pass: 0.07,   score: 0.6146, mean: 14.888,  median: 6.344 } },
    { name: "Opus 5.5",
      ST:  { runs: 93,  tasks: 31, pass: 0.0215, score: 0.5281, mean: 9.12,    median: 8.407 },
      SLH: { runs: 7,   tasks: 3,  pass: 0,      score: 0.5699, mean: 185.75,  median: 243.486 },
      all: { runs: 100, tasks: 34, pass: 0.02,   score: 0.5311, mean: 21.484,  median: 8.782 } },
    { name: "Kimi K3.1 Pro",
      ST:  { runs: 93,  tasks: 31, pass: 0.0323, score: 0.5282, mean: 9.891,   median: 6.465 },
      SLH: { runs: 3,   tasks: 2,  pass: 0,      score: 0.4073, mean: 73.973,  median: 74.046 },
      all: { runs: 96,  tasks: 33, pass: 0.0312, score: 0.5244, mean: 11.894,  median: 6.779 } },
    { name: "Ergo 1.0",
      ST:  { runs: 92,  tasks: 31, pass: 0.0109, score: 0.4283, mean: 2.832,   median: 1.735 },
      SLH: { runs: 1,   tasks: 1,  pass: 0,      score: 0.206,  mean: 15.24,   median: 15.24 },
      all: { runs: 93,  tasks: 32, pass: 0.0108, score: 0.4259, mean: 2.965,   median: 1.777 } },
    { name: "Grok 4.7",
      ST:  { runs: 93,  tasks: 31, pass: 0.0108, score: 0.4768, mean: 4.414,   median: 3.622 },
      SLH: { runs: 15,  tasks: 5,  pass: 0,      score: 0.5619, mean: 87.928,  median: 100.555 },
      all: { runs: 108, tasks: 36, pass: 0.0093, score: 0.4886, mean: 16.013,  median: 4.118 } },
    { name: "GLM 5.3",
      ST:  { runs: 93,  tasks: 31, pass: 0,      score: 0.4209, mean: 6.019,   median: 4.974 },
      SLH: { runs: 14,  tasks: 5,  pass: 0,      score: 0.5274, mean: 44.09,   median: 42.141 },
      all: { runs: 107, tasks: 36, pass: 0,      score: 0.4348, mean: 11,      median: 5.497 } },
    { name: "Qwen4 Max",
      ST:  { runs: 93,  tasks: 31, pass: 0,      score: 0.4591, mean: 2.575,   median: 1.972 },
      SLH: { runs: 3,   tasks: 3,  pass: 0,      score: 0.536,  mean: 23.485,  median: 31.704 },
      all: { runs: 96,  tasks: 34, pass: 0,      score: 0.4615, mean: 3.228,   median: 2.012 } },
    { name: "Inkling 2 Small",
      ST:  { runs: 93,  tasks: 31, pass: 0,      score: 0.4524, mean: 0.682,   median: 0.574 },
      SLH: { runs: 15,  tasks: 5,  pass: 0,      score: 0.4762, mean: 9.381,   median: 8.39 },
      all: { runs: 108, tasks: 36, pass: 0,      score: 0.4557, mean: 1.89,    median: 0.636 } },
    { name: "Beam",
      ST:  { runs: 93,  tasks: 31, pass: 0,      score: 0.3211, mean: null,    median: null },
      SLH: { runs: 15,  tasks: 5,  pass: 0,      score: 0.1577, mean: null,    median: null },
      all: { runs: 108, tasks: 36, pass: 0,      score: 0.2984, mean: null,    median: null } },
    { name: "Nemotron 3.5 Super", lb: "Nemotron 3.5 Super VL",
      ST:  { runs: 93,  tasks: 31, pass: 0,      score: 0.2199, mean: null,    median: null },
      SLH: { runs: 15,  tasks: 5,  pass: 0,      score: 0.0905, mean: null,    median: null },
      all: { runs: 108, tasks: 36, pass: 0,      score: 0.2019, mean: null,    median: null } }
  ]
};
