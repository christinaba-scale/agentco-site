# data/task-raw: the sample tasks' trimmed hub exports

The raw input for `#task`. `python3 tools/build-task-runs.py` (no argument) reads this folder and writes `assets/data/task-runs.js`. It holds only the fields the builder reads. Model and harness names, run metadata, timestamps, rubric weights and scores were stripped out, and both scripts refuse to write a file that still has them.

Full exports come from AgentEnvHub: the task, its runs' trajectories, env changes, verdicts and instances, pulled with the agentenvhub MCP or CLI (Corey's last full pull is `~/knowledge-base/temp/12-15-26/task-section/raw`). To redo this folder from a full export, run `python3 tools/trim-task-raw.py <full-raw-dir> data/task-raw`, then rebuild. The builder also still reads a full export directly: `python3 tools/build-task-runs.py <full-raw-dir>`.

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
ms-playbook/                multi-turn task (S2 2022)
  turns.instances.json      {items: [{context: {prompt_responses: [{prompt_text, source_agent_per_turn_prompt_parts}]}}]}:
                            turn 1 is prompt_text; turns 2+ are the text parts
  run-A/turn-01.json …      one file per turn: [{type: 'assistant', message: {content: [{type: 'tool_use', id, name, input}]}},
                                                {type: 'user', message: {content: [{type: 'tool_result', tool_use_id, content: [{type: 'text', text}]}]}}, …]
  run-A.verdicts.json       {grades: {verify: [{id, text, met, judge}]}}
  run-B/, run-B.verdicts.json  the same for run B
```

**Tool results are cut.** A result over 2,000 characters keeps only the parts the builder reads: its first 400 characters (error check), the first title, subject or name, Slack user id and real-name pairs, the first document id, and the JSON string around each context record's `find` text (in the builder's `TASKS`). The kept parts are joined with `{"…"}` on its own line. Doc reads, writes and short results are kept whole. Shell and tool-search calls keep their results but drop their inputs. The trim script finds those parts with the builder's own code, so if you change what the builder reads (a new `find`, a new regex), re-run the trim from a full export.

## Output (assets/data/task-runs.js)

`window.PY9_TASKRUNS = { asOf, tasks: [...] }`. It has no model names, harness names, run dates, numeric scores or rubric weights. The names in it are pseudonymised: show them as they are.

```js
{
  id, type: 'single' | 'multi', slice, version, title,
  question, tags, request, whereHidden,       // draft copy, set in the builder's TASKS
  people: [{ name, role }],
  prompt,                                     // single-turn
  turns: [{ n, text }],                       // multi-turn
  context: [{ id, app, kind, where, from, ts, title, text }],
  rubric: [{ id, text }],
  runs: [{
    label, outcome: 'pass' | 'miss', missed: [rowId],
    verdicts: { rowId: { met, reason } },
    steps: [{ n, turn, app, action, calls, summary, recordIds }],  // calls: raw app tool calls folded into the step
    outputs: [{ app, kind, to, text }]
  }]
}
```
