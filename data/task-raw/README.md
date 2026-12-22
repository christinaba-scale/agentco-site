# data/task-raw: the sample tasks' trimmed hub exports

The raw input for `#task`. `python3 tools/build-task-runs.py` (no argument) reads this folder and writes `public/assets/data/task-runs.js`. It holds only the fields the builder reads. Model and harness names, run metadata, timestamps, rubric weights and scores were stripped out, and both scripts refuse to write a file that still has them.

Full exports come from AgentEnvHub: the task, its runs' trajectories, env changes, verdicts and instances, pulled with the agentenvhub MCP or CLI. The last full pulls are `~/knowledge-base/temp/12-15-26/task-section/raw/betty-10dlc` and `~/knowledge-base/temp/12-21-26/site-iteration-5/taskdata/raw/closing-diligence-v18-neon-gpt63` (with its `NOTES.md`; run A is Gemini 4 Neon's leaderboard run, graded by its v18 regrade, run B a GPT-6.3 Astra run on a copy identical to v18); put both in one folder, named as the task folders here, to trim. Neon's trajectory is in the antigravity format, which the builder does not read: its `run-A.calls.json` is made by `taskdata/scripts/calls_antigravity.py` in that folder's parent. Rename Upper90 (also "upper 90" and "upper-90"), Sivo, Kickstart and Harlem in the long task's copy first (see below), or one context record's find text is missed. To redo this folder from a full export, run `python3 tools/trim-task-raw.py <full-raw-dir> data/task-raw`, then rebuild. The builder also still reads a full export directly: `python3 tools/build-task-runs.py <full-raw-dir>`.

## Files

```
betty-10dlc/                single-turn task (S1 2021)
  task.json                 {steps: [{type: 'prompt_agent', prompt}]}: the exact prompt
  run-A.env-trajectory.json JSON lines, one tool_call and one tool_call_result per call:
                            {event_type: 'tool_call', event_id, tool_call: {function_name, arguments}}
                            {event_type: 'tool_call_result', tool_call_event_id, tool_call_result: {content: [{type: 'text', text}]}}
  run-A.env-changes.json    JSON lines, doc edits only: {table_name: 'docs_documents', changed_fields: {body_text: {old, new}}}
  run-A.verdicts.json       [{title, met, justification}]: one per rubric row, in order
  run-B.*                   the same for run B
closing-diligence/          long-horizon task (S2 2022, v18): 9 milestones, the prompt and 52 follow-ups
  lines.json                [{id: 'M1.3', text}]: every scripted request in order (M1.1 is the opening prompt)
  run-A.calls.json          [{turn, fn, args, result}]: every tool call. Shell and tool-search calls keep only their name;
                            app calls keep their short arguments (ids, queries, titles); reads keep only the JSON
                            strings around the context finds, writes their first 400 characters and the new id
  run-A.turns.json          {turns: [{n, kind, line}]}: kind is prompt, line, nudge or closing; a nudge's line is null
  run-A.verdicts.json       [{id, title, milestone, met, justification}]: the 334 checks in rubric order
  run-A.outputs.json        each deliverable as it ended: spreadsheets (the first 5 tabs, first 12 rows, 7 columns,
                            cells cut to 110 characters, with ntabs and nrows), docs (cut to 3,000), email drafts, and
                            the replies to the 19 hedged lines (cut to 900)
  run-B.*                   the same for run B
```

**Tool results are cut.** In betty-10dlc, a result over 2,000 characters keeps only the parts the builder reads: its first 400 characters (error check), the first title, subject or name, Slack user id and real-name pairs, the first document id, and the JSON string around each context record's `find` text (in the builder's `TASKS`). The kept parts are joined with `{"…"}` on its own line. Doc reads, writes and short results are kept whole. Shell and tool-search calls keep their results but drop their inputs. The trim script finds those parts with the builder's own code, so if you change what the builder reads (a new `find`, a new regex), re-run the trim from a full export.

## Output (assets/data/task-runs.js)

`window.PY9_TASKRUNS = { asOf, tasks: [...] }`. It has no harness names, run dates, numeric scores or rubric weights. Model names appear only in each run's `model`, `lab` and `modelId`, set from `RUN_MODELS` in the builder (the trimmed raw carries no model; Corey, 2026-12-21). People's names in it are pseudonymised: show them as they are. In the long task, the lender, the other lender and the two seed investors were renamed to invented names (Tallwater, Corvane, Lanternfield, Fernhollow) in this folder and the builder (Upper90, Sivo, Kickstart, Harlem: replace each in every case form, "upper 90" and "upper-90" included, in the full export before trimming). The builder's RENAME map gives the other tying counterparties (investors, banks, counsel, insurers, customers) invented names on the page only, and refuses to write if a real one survives.

```js
{
  id, type: 'single' | 'multi', slice, version, title,
  question, tags, request, whereHidden,       // draft copy, set in the builder's TASKS
  people: [{ name, role }],
  prompt,                                     // single-turn
  turns: [{ n, text, line, hedged }],         // multi-turn (line and hedged: long task)
  context: [{ id, app, kind, where, from, ts, title, text }],
  milestones: [{ id, title, makes, checks, lines, hedged }],   // long task only
  rubric: [{ id, text, milestone }],          // milestone: long task only
  runs: [{
    label, outcome: 'pass' | 'miss', missed: [rowId],
    model, lab, modelId,                     // leaderboard display name, logos.js key, hub model id
    verdicts: { rowId: { met, reason } },
    turns, nudges: { M1: n },                // long task: turns taken, reminders needed per milestone
    steps: [{ n, turn, milestone, app, action, calls, summary, recordIds }],  // calls: raw app tool calls folded into the step
    // a long task folds by milestone, then by artifact (about 60 steps); outputs carry a milestone and sheets carry tabs
    outputs: [{ app, kind, to, text }]
  }]
}
```
