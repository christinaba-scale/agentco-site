#!/usr/bin/env python3
"""Trim full AgentEnvHub task exports down to what tools/build-task-runs.py reads, for committing.

Usage: python3 tools/trim-task-raw.py <full-raw-dir> data/task-raw

For each task the builder ships, it writes the same file layout the builder reads, keeping only:
tool calls (name, arguments, and the parts of each result the builder looks at), the prompt or
per-turn prompts, the doc edits in env-changes, and each rubric row's id, text, met and reason.
Model and harness names, run metadata, timestamps, weights and scores are dropped; the script
refuses to write a file holding a banned term or a score key, as the builder does.
"""
import importlib.util, json, os, re, sys

sys.dont_write_bytecode = True  # importing the builder by path would leave a .pyc in tools/

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('build_task_runs', os.path.join(HERE, 'build-task-runs.py'))
B = importlib.util.module_from_spec(spec)
spec.loader.exec_module(B)

WHOLE = 2000  # results this short are kept whole
WHOLE_FNS = ('gdocs_get_document_text', 'gdrive_read_file')  # read-after-write of a doc: the builder parses these
# Separates kept windows; the brace and quotes stop the builder's regexes matching across a cut.
GAP = '\n{"…"}\n'
TITLE = re.compile(r'"(?:title|subject|name)"\s*:\s*"([^"]{3,90})"')
USER = re.compile(r'"(?:id|user)": "(U[A-Z0-9]{8,})"[^{}]{0,200}?"real_name": "([^"]+)"')
DOCID = re.compile(r'"(?:documentId|id)"\s*:\s*"([^"]+)"')
HARNESS_PATH = re.compile(r'/home/agent/\.claude/\S*')  # the harness's "output saved to" notice names it


def string_span(text, pos):
    """The span json_string_at decodes for text[pos], plus one char either side (its escape check reads it)."""
    i = pos
    while i > 0 and not (text[i] == '"' and text[i - 1] != '\\'):
        i -= 1
    j = pos
    while j < len(text) and not (text[j] == '"' and text[j - 1] != '\\'):
        j += 1
    return max(0, i - 1), min(len(text), j + 2)


def trim_result(call, needles):
    return HARNESS_PATH.sub('[saved output]', cut(call, needles))


def cut(call, needles):
    t = call['result'] or ''
    if len(t) <= WHOLE or call['fn'] in WHOLE_FNS or B.action_of(call['fn']) == 'write':
        return t
    spans = [(0, 400)]  # failed() reads the first 400 characters
    m = TITLE.search(t)
    if m:
        spans.append(m.span())
    spans += [m.span() for m in USER.finditer(t)]
    m = DOCID.search(t)
    if m:
        spans.append(m.span())
    for n in needles:
        p = B.raw_hit(t, n)
        if p >= 0:
            spans.append(string_span(t, p))
    spans.sort()
    merged = []
    for a, b in spans:
        if merged and a <= merged[-1][1] + len(GAP):
            merged[-1][1] = max(merged[-1][1], b)
        else:
            merged.append([a, b])
    return GAP.join(t[a:b] for a, b in merged) + (GAP if merged[-1][1] < len(t) else '')


def args_of(c):
    return c['args'] if B.app_of(c['fn']) else {}  # shell and tool-search inputs never reach the page


def env_jsonl(calls, needles):
    lines = []
    for k, c in enumerate(calls):
        lines.append({'event_type': 'tool_call', 'event_id': f'e{k}', 'tool_call': {'function_name': c['fn'], 'arguments': args_of(c)}})
        lines.append({'event_type': 'tool_call_result', 'tool_call_event_id': f'e{k}',
                      'tool_call_result': {'content': [{'type': 'text', 'text': trim_result(c, needles)}]}})
    return ''.join(json.dumps(x, ensure_ascii=False) + '\n' for x in lines)


def turn_file(calls, needles):
    out = []
    for k, c in enumerate(calls):
        out.append({'type': 'assistant', 'message': {'content': [{'type': 'tool_use', 'id': f't{k}', 'name': c['fn'], 'input': args_of(c)}]}})
        out.append({'type': 'user', 'message': {'content': [{'type': 'tool_result', 'tool_use_id': f't{k}',
                                                             'content': [{'type': 'text', 'text': trim_result(c, needles)}]}]}})
    return json.dumps(out, ensure_ascii=False, indent=0)


def doc_changes(path):
    keep = []
    for l in open(path):
        e = json.loads(l)
        bt = (e.get('changed_fields') or {}).get('body_text')
        if e.get('table_name') == 'docs_documents' and isinstance(bt, dict):
            keep.append({'table_name': 'docs_documents', 'changed_fields': {'body_text': {'old': bt.get('old'), 'new': bt.get('new')}}})
    return ''.join(json.dumps(x, ensure_ascii=False) + '\n' for x in keep)


def verdicts(path):
    v = json.load(open(path))
    if isinstance(v, dict):
        return {'grades': {'verify': [dict(id=g['id'], text=g['text'], met=bool(g['met']), judge=g.get('judge') or '')
                                      for g in v['grades']['verify']]}}
    return [dict(title=g['title'], met=g.get('score') == 1, justification=g.get('justification') or '') for g in v]


def short_args(args):
    """A long task's call keeps only short arguments: ids, queries, titles. Its outputs come from outputs.json."""
    keep = ('query', 'search_query', 'keywords', 'q', 'name', 'title', 'subject')  # query_of and the step names read these whole
    return {k: v for k, v in (args or {}).items() if k in keep or len(json.dumps(v, ensure_ascii=False)) <= 200}


def cut_long(call, needles):
    """A long task's builder reads less of each result: the context finds in reads; the error check and the new id in writes."""
    t = call['result'] or ''
    if B.action_of(call['fn']) == 'write':
        m = DOCID.search(t) or re.search(r'"spreadsheetId"\s*:\s*"[^"]+"', t)
        keep = t[:400] + (GAP + m.group(0) if m and m.end() > 400 else '')
        return HARNESS_PATH.sub('[saved output]', keep)
    merged = []
    for a, b in sorted(string_span(t, p) for p in (B.raw_hit(t, n) for n in needles) if p >= 0):
        if merged and a <= merged[-1][1]:
            merged[-1][1] = max(merged[-1][1], b)
        else:
            merged.append([a, b])
    return HARNESS_PATH.sub('[saved output]', GAP.join(t[a:b] for a, b in merged))


def long_files(t, d, needles, o):
    files = {o('lines.json'): json.dumps(B.load_lines(d), ensure_ascii=False, indent=1)}
    traps = {x for m in t['milestones'] for x in m['traps']}
    for lab, pre in t['runs']:
        calls = B.load_calls(d, pre)
        files[o(f'{pre}.calls.json')] = json.dumps([dict(turn=c['turn'], fn=c['fn'], args=short_args(c['args']) if B.app_of(c['fn']) else {},
                                                         result=cut_long(c, needles) if B.app_of(c['fn']) else '') for c in calls], ensure_ascii=False, indent=0)
        turns = json.load(open(os.path.join(d, f'run-{lab}.turns.json')))['turns']
        files[o(f'run-{lab}.turns.json')] = json.dumps({'turns': [dict(n=x['n'], kind=x['kind'], line=x.get('line')) for x in turns]}, indent=0)
        v = json.load(open(os.path.join(d, f'run-{lab}.verdicts.json')))
        files[o(f'run-{lab}.verdicts.json')] = json.dumps([dict(id=g['id'], title=g['title'], milestone=g['milestone'], met=float(g['score']) == 1,
                                                                justification=g.get('justification') or '') for g in v], ensure_ascii=False, indent=1)
        out = json.load(open(os.path.join(d, f'run-{lab}.outputs.json')))
        said = {x['n'] for x in B.load_run_turns(d, lab) if x['kind'] == 'line' and x['line'] in traps}
        slim = dict(
            spreadsheets=[dict(spreadsheet=sh['spreadsheet'], id=sh['id'], ntabs=len(sh.get('tabs') or []),
                               tabs=[dict(title=tb['title'], nrows=len(tb.get('rows') or []),
                                          rows=[[B.cell(c) for c in r[:B.SHEET_COLS]] for r in (tb.get('rows') or [])[:B.SHEET_ROWS]])
                                     for tb in (sh.get('tabs') or [])[:B.SHEET_TABS]]) for sh in out.get('spreadsheets') or []],
            docs=[dict(id=x['id'], title=x.get('title') or x.get('title_guess') or '', created=bool(x.get('created')),
                       new=B.clip(x.get('new'), B.DOC_CHARS)) for x in out.get('docs') or []],
            messages=[dict(subject=m.get('subject'), to_json=m.get('to_json'), body_text=m.get('body_text')) for m in out.get('messages') or []],
            replies=[dict(turn=r['turn'], text=B.clip(r['text'], B.REPLY_CHARS)) for r in out.get('replies') or [] if r['turn'] in said])
        files[o(f'run-{lab}.outputs.json')] = json.dumps(slim, ensure_ascii=False, indent=0)
    return files


def turns_instances(task_dir):
    turns = B.load_turns(task_dir)
    parts = [None] + [[{'kind': 'text', 'text': t['text']}] for t in turns[1:]]
    return {'items': [{'context': {'prompt_responses': [{'prompt_text': turns[0]['text'], 'source_agent_per_turn_prompt_parts': parts}]}}]}


def guard(path, text):
    m = B.BANNED.search(text)
    if m:
        a = max(0, m.start() - 60)
        sys.exit(f'refusing to write {path}: banned term {m.group(0)!r} near …{text[a:m.end() + 60]}…')
    k = re.search(r'"(weight|score|\w*(?:rows_met|pass_?rate|accuracy|reward|percent)\w*)"\s*:', text, re.I)
    if k:
        sys.exit(f'refusing to write {path}: key {k.group(1)!r}')


def main():
    if len(sys.argv) != 3:
        sys.exit(__doc__)
    src, dst = sys.argv[1], sys.argv[2]
    files = {}
    for t in B.TASKS:
        d = os.path.join(src, t['folder'])
        needles = [c['find'] for c in t['context'] if c.get('find')]
        o = lambda name: os.path.join(t['folder'], name)
        if t.get('long'):
            files.update(long_files(t, d, needles, o))
            continue
        for lab, pre in t['runs']:
            turns = sorted(f for f in os.listdir(os.path.join(d, pre)) if f.startswith('turn-')) if os.path.isdir(os.path.join(d, pre)) else []
            if turns:
                for i, f in enumerate(turns, 1):
                    files[o(f'{pre}/{f}')] = turn_file(B.calls_turn_file(os.path.join(d, pre, f), i), needles)
            else:
                files[o(f'{pre}.env-trajectory.json')] = env_jsonl(B.load_calls(d, pre), needles)
            ch = os.path.join(d, pre + '.env-changes.json')
            if os.path.exists(ch):
                files[o(f'{pre}.env-changes.json')] = doc_changes(ch)
            files[o(f'run-{lab}.verdicts.json')] = json.dumps(verdicts(os.path.join(d, f'run-{lab}.verdicts.json')), ensure_ascii=False, indent=1)
        if t['type'] == 'single':
            files[o('task.json')] = json.dumps({'steps': [{'type': 'prompt_agent', 'prompt': B.load_prompt(d)}]}, ensure_ascii=False, indent=1)
        else:
            files[o('turns.instances.json')] = json.dumps(turns_instances(d), ensure_ascii=False, indent=1)
    for p, text in files.items():
        guard(p, text)
    total = 0
    for p, text in files.items():
        full = os.path.join(dst, p)
        os.makedirs(os.path.dirname(full), exist_ok=True)
        open(full, 'w').write(text)
        total += len(text.encode())
        print(f'  {p}: {len(text.encode()) / 1024:.0f} KB')
    print(f'wrote {len(files)} files to {dst}: {total / 1048576:.2f} MB')


if __name__ == '__main__':
    main()
