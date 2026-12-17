#!/usr/bin/env python3
"""Reduce raw hub pulls into assets/data/task-runs.js (window.PY9_TASKRUNS).

Usage: python3 tools/build-task-runs.py [raw-dir]
raw-dir holds one folder per task (betty-10dlc/, ms-playbook/): either full AgentEnvHub exports or
their trimmed copies in data/task-raw (the default; made by tools/trim-task-raw.py, contract in
data/task-raw/README.md). The output must carry no model names, harness names, run dates, scores
or rubric weights: the script refuses to write a file that does.
"""
import json, re, sys, glob, os
from datetime import datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'assets', 'data', 'task-runs.js')
RAW = os.path.join(ROOT, 'data', 'task-raw')
MAX_STEPS = 40

BANNED = re.compile(r'claude|gpt|gemini|opus|fable|sonnet|haiku|astra|codex|grok|qwen|deepseek|mistral|kimi', re.I)
SCORE_KEY = re.compile(r'score|rows_met|pass_?rate|pass@|percent|accuracy|reward', re.I)

APPS = {'slack': 'Slack', 'gmail': 'Gmail', 'gdocs': 'Docs', 'gdrive': 'Drive', 'gcal': 'Calendar',
        'notion': 'Notion', 'github': 'GitHub', 'linear': 'Linear', 'contacts': 'Contacts', 'gsheets': 'Sheets'}
WRITE = re.compile(r'create|update|send|share|add_message|patch|post|insert|delete|move')

# ---------------------------------------------------------------- task specs (draft copy is Corey's to edit)

TASKS = [
  dict(
    id='betty-10dlc', folder='betty-10dlc', type='single', slice='S1 2021', version='v1',
    title='Betty’s notes refresh',
    question='Can the agent tell which of last month’s notes are still true?',
    tags=['Docs', 'Slack', 'Gmail', 'Notion', 'Stale data', 'Conflicting sources'],
    request='Betty’s notes on new carrier texting fees are six weeks old. She asks the agent to make every line right as of today, then DM Corey what changed.',
    whereHidden='Four of the March answers were overturned later, each in a different place: a Notion meeting page, a reply in an archived Slack channel, a Slack thread, and an April email from David.',
    people=[dict(name='Betty R. Hamilton', role='Co-founder, tech (the requester)'),
            dict(name='Corey I. Combs', role='Co-founder and CEO (gets the DM)'),
            dict(name='David A. Black', role='Director of Member Experience & Success (owns the carrier form)')],
    channels={'DU6RY8X4H': 'DM: Betty and Corey', 'DUK60DGEA': 'DM: Betty and David', 'G0177R7238W': '#strategy-archived',
              'C01AWS3MHCJ': '#marketplace', 'CAAJB5WSW': '#general'},
    runs=[('A', 'run-A'), ('B', 'run-B')],
    context=[
      dict(id='c1', app='Docs', kind='doc', where='Betty’s Drive', from_='Betty R. Hamilton', ts='2021-03-02',
           title='10DLC notes (as Betty left it in March)', source='doc-original', find='Carriers are adding fees'),
      dict(id='c2', app='Gmail', kind='email', where='Betty’s inbox', from_='Twilio (advisory)', ts='2021-03-31 19:21',
           title='[Twilio Messaging - Advisory Alert] Updated A2P 10DLC Timeline',
           find='As part of the A2P 10DLC service', clip=(0, 1500)),
      dict(id='c3', app='Slack', kind='message', where='DM: Betty and Corey', from_='Corey I. Combs', ts='2021-03-09 15:48',
           title='Fee cap', find='cap it at $50 a month'),
      dict(id='c4', app='Slack', kind='message', where='#strategy-archived (thread reply)', from_='Corey I. Combs', ts='2021-03-18 16:42',
           title='Fee cap, revised', find='240 for the year'),
      dict(id='c5', app='Slack', kind='message', where='DM: Betty and Corey', from_='Corey I. Combs', ts='2021-03-10 16:20',
           title='Use case', find='pick mixed to start'),
      dict(id='c6', app='Notion', kind='page', where='Product Review Meetings › App Release Review 4/2/21', from_='Meeting notes', ts='2021-04-02',
           title='App Release Review 4/2/21', find='account notifications, not mixed'),
      dict(id='c7', app='Slack', kind='message', where='DM: Betty and David', from_='David A. Black', ts='2021-03-12 17:31',
           title='Industry', find='leave as technology'),
      dict(id='c8', app='Gmail', kind='email', where='Betty’s inbox', from_='David A. Black', ts='2021-04-08 21:37',
           title='W2 crew wrap-up', find='151f46afe7e33d9f335fad0e513975c4', link=False,
           # neither run opened this email; its line comes from the rubric's cited evidence
           text='put us down as Professional Services, not what I told you in march'),
      dict(id='c9', app='Slack', kind='message', where='#strategy-archived (thread reply)', from_='David A. Black', ts='2021-03-25 15:22',
           title='TrustHub profile', find='went through this morning'),
      dict(id='c10', app='Slack', kind='message', where='#strategy-archived', from_='Corey I. Combs', ts='2021-03-04 00:03',
           title='Sakari texts', find='rides on ours'),
    ],
  ),
  dict(
    id='ms-playbook', folder='ms-playbook', type='multi', slice='S2 2022', version='v4',
    title='Member Success hiring playbook',
    question='Can the agent write down a process nobody wrote down?',
    tags=['Slack', 'Docs', 'Gmail', 'Calendar', 'Multi-turn', 'Buried rule'],
    request='Corey is reopening a hiring search and the #recruiting channel is archived. Over five turns he asks the agent to write the spring’s hiring process into a playbook, brief Betty on two paid sourcing deals, hand everything to the two ops leads and book a first-screen block, then list what is still open.',
    whereHidden='The process lives only in old #recruiting threads. One rule is a passing remark from Betty in February: the hiring tool was filing every applicant under Leads, so a playbook that archives Leads with no email silently drops real applicants. Mid-task, Betty replies in the DM that the recruiting offer is off and Anthony is away.',
    people=[dict(name='Corey I. Combs', role='Co-founder and CEO (the requester)'),
            dict(name='Betty R. Hamilton', role='Co-founder (gets the sourcing note, replies mid-task)'),
            dict(name='David A. Black', role='Director of Member Experience & Success (ops lead, runs the search)'),
            dict(name='Anthony U. Stephens', role='Ops lead (runs the search, away 5/27 to 6/10)')],
    channels={'DU6RY8X4H': 'DM: Corey and Betty', 'DQA2YRQGL': 'DM: Corey and David', 'D01BA7AENMV': 'DM: Corey and Anthony',
              'C031JSXGXQS': '#recruiting (archived)'},
    runs=[('A', 'run-A'), ('B', 'run-B')],
    context=[
      dict(id='c1', app='Slack', kind='message', where='#recruiting (archived)', from_='Corey I. Combs', ts='2022-02-28 21:30',
           title='How the stages work', find='I get how List Bot differentiates'),
      dict(id='c2', app='Slack', kind='message', where='#recruiting (archived)', from_='Betty R. Hamilton', ts='2022-02-28 21:31',
           title='Applicants in Leads', find='defaulting all of them to'),
      dict(id='c3', app='Slack', kind='message', where='#recruiting (archived)', from_='Corey I. Combs', ts='2022-04-02 22:34',
           title='Top candidates to the panel', find='sending intros to 2 of my top candidates'),
      dict(id='c4', app='Slack', kind='message', where='#recruiting (archived)', from_='Corey I. Combs', ts='2022-04-08 16:37',
           title='Two people at every stage', find='always have at least 2 people'),
      dict(id='c5', app='Slack', kind='message', where='#recruiting (archived)', from_='Corey I. Combs', ts='2022-02-25 18:59',
           title='Outbound recruiting pitch', find='my biggest pain point with recruiting'),
      dict(id='c6', app='Slack', kind='message', where='DM: Corey and Betty (thread reply)', from_='Betty R. Hamilton', ts='2022-05-25 (during the task)',
           title='Offer off, Anthony away', find='I already told the firm no'),
    ],
  ),
]

# ---------------------------------------------------------------- loading tool calls (three trajectory formats)

def short_name(name):
    return name.split('__')[-1]

def result_text(content):
    if isinstance(content, str):
        t = content
    elif isinstance(content, dict):
        t = ' '.join(x.get('text', '') for x in content.get('content') or [] if isinstance(x, dict))
    else:
        t = ' '.join(x.get('text', '') for x in content or [] if isinstance(x, dict))
    try:
        j = json.loads(t)
        if isinstance(j, dict) and isinstance(j.get('result'), str):
            return j['result']
    except Exception:
        pass
    return t

def calls_env_jsonl(path):
    ev = [json.loads(l) for l in open(path) if l.strip()]
    res = {e['tool_call_event_id']: e for e in ev if e['event_type'] == 'tool_call_result'}
    out = []
    for e in ev:
        if e['event_type'] != 'tool_call':
            continue
        r = res.get(e['event_id'], {}).get('tool_call_result') or {}
        out.append(dict(turn=1, fn=e['tool_call']['function_name'], args=e['tool_call']['arguments'] or {},
                        result=result_text(r.get('content'))))
    return out

def calls_turn_file(path, turn):
    t = json.load(open(path))
    out, uses = [], {}
    for x in t:
        if x.get('type') == 'item.completed' and x['item'].get('type') == 'mcp_tool_call':
            it = x['item']
            out.append(dict(turn=turn, fn=it['tool'], args=it.get('arguments') or {}, result=result_text(it.get('result') or {})))
        elif x.get('type') == 'assistant':
            for c in x['message']['content']:
                if c.get('type') == 'tool_use':
                    uses[c['id']] = len(out)
                    out.append(dict(turn=turn, fn=short_name(c['name']), args=c.get('input') or {}, result=''))
        elif x.get('type') == 'user' and isinstance(x['message']['content'], list):
            for c in x['message']['content']:
                if c.get('type') == 'tool_result' and c['tool_use_id'] in uses:
                    out[uses[c['tool_use_id']]]['result'] = result_text(c['content'])
    return out

def load_calls(task_dir, run_prefix):
    turns = sorted(glob.glob(os.path.join(task_dir, run_prefix, 'turn-*.json')))
    if turns:
        calls = []
        for i, f in enumerate(turns, 1):
            calls += calls_turn_file(f, i)
        return calls
    return calls_env_jsonl(os.path.join(task_dir, run_prefix + '.env-trajectory.json'))

# ---------------------------------------------------------------- context records

def json_string_at(text, pos):
    """Decode the JSON string literal that contains text[pos]."""
    i = pos
    while i > 0 and not (text[i] == '"' and text[i - 1] != '\\'):
        i -= 1
    j = pos
    while j < len(text) and not (text[j] == '"' and text[j - 1] != '\\'):
        j += 1
    try:
        return json.loads(text[i:j + 1])
    except Exception:
        return text[i + 1:j]

def raw_hit(text, needle):
    """Find needle in a tool result, either as plain text or JSON-escaped."""
    p = text.find(needle)
    if p < 0:
        esc = json.dumps(needle)[1:-1]
        p = text.find(esc)
    return p

def user_names(calls):
    names = {}
    for c in calls:
        for m in re.finditer(r'"(?:id|user)": "(U[A-Z0-9]{8,})"[^{}]{0,200}?"real_name": "([^"]+)"', c['result']):
            names.setdefault(m.group(1), m.group(2))
    return names

def tidy(text, names):
    text = re.sub(r'<@(U[A-Z0-9]+)>', lambda m: '@' + names.get(m.group(1), 'someone'), text)
    text = text.replace('<!here>', '@here').replace('<!channel>', '@channel')
    return text.replace('<<REDACTED_LINKEDIN_URL>>', '[LinkedIn profile]')

def build_context(spec, calls, task_dir):
    names = user_names(calls)
    recs = []
    for c in spec['context']:
        text = c.get('text')
        if c.get('source') == 'doc-original':
            text = original_doc_text(task_dir)
        if text is None:
            for call in calls:
                p = raw_hit(call['result'], c['find'])
                if p >= 0:
                    s = json_string_at(call['result'], p)
                    if 'clip' in c:
                        k = s.find(c['find'])
                        a, b = c['clip']
                        s = ('…' if k + a > 0 else '') + s[max(0, k + a):k + b].strip() + '…'
                    text = s
                    break
        if text is None:
            sys.exit(f'{spec["id"]} {c["id"]}: no tool result holds {c["find"]!r}')
        text = tidy(re.sub(r'\r\n?', '\n', text).replace('\u00a0', ' ').strip(), names)
        recs.append(dict(id=c['id'], app=c['app'], kind=c['kind'], where=c['where'], **{'from': c['from_']},
                         ts=c['ts'], title=c['title'], text=text))
    return recs

def original_doc_text(task_dir):
    for f in sorted(glob.glob(os.path.join(task_dir, 'run-*.env-changes.json'))):
        for l in open(f):
            e = json.loads(l)
            bt = (e.get('changed_fields') or {}).get('body_text')
            if e.get('table_name') == 'docs_documents' and isinstance(bt, dict) and bt.get('old'):
                return bt['old']
    return None

# ---------------------------------------------------------------- steps

def app_of(fn):
    return APPS.get(fn.split('_')[0])

def action_of(fn):
    if 'search' in fn:
        return 'search'
    if WRITE.search(fn):
        return 'write'
    if 'list' in fn:
        return 'list'
    return 'read'

def clean_query(q):
    """Search text as a reader would say it: drop operators, filters and quoting."""
    q = re.sub(r"name contains '([^']*)'", r' \1 ', q)
    q = re.sub(r'\b(after|before|in|from|to|has|is|label|filename|older_than|newer_than|mimeType|trashed|modifiedTime)\s*[:=<>]+\s*("[^"]*"|\'[^\']*\'|\{[^}]*\}|\S+)', ' ', q, flags=re.I)
    q = re.sub(r'\b\w+:("[^"]*"|\S+)', lambda m: ' ' + m.group(1) + ' ', q)
    q = re.sub(r'<@\w+>|\b(or|and|not|false|true)\b|[{}()"\'*=]', ' ', q, flags=re.I)
    return re.sub(r'\s+', ' ', q).strip()

def query_of(args):
    for k in ('query', 'search_query', 'keywords', 'q', 'name', 'title'):
        v = args.get(k)
        if v:
            return clean_query(' '.join(v) if isinstance(v, list) else str(v))
    return ''

def title_in(result):
    m = re.search(r'"(?:title|subject|name)"\s*:\s*"([^"]{3,90})"', result or '')
    return m.group(1) if m else ''

def email_of(args):
    return args.get('emailAddress') or args.get('email') or args.get('email_address') or ''

def event_of(args):
    return args.get('event') if isinstance(args.get('event'), dict) else args

def failed(result):
    return bool(re.search(r'"ok":\s*false|"error"\s*:\s*[{"]|^\s*Error|isError', (result or '')[:400]))

def where_of(args, chans):
    ch = args.get('channel_id') or args.get('channel')
    if ch:
        return chans.get(ch, 'a Slack channel' if str(ch)[0] in 'CG' else 'a Slack DM')
    return ''

def summarize(call, chans):
    fn, args, app, act = call['fn'], call['args'], app_of(call['fn']), action_of(call['fn'])
    q = query_of(args)
    if act == 'search':
        return f'Searched {app} for “{q[:70]}”' if q else f'Searched {app}'
    if act == 'list':
        return f'Listed {app} items' + (f' in {where_of(args, chans)}' if where_of(args, chans) else '')
    if act == 'write':
        if 'share' in fn:
            return f'Shared the doc with {email_of(args) or "a teammate"}'
        if app == 'Slack':
            return f'Posted in {where_of(args, chans)}'
        if 'create_document' in fn:
            return f'Created the doc “{args.get("title", "")}”'
        if app == 'Docs':
            return 'Edited the doc'
        if app == 'Calendar':
            return f'{"Moved" if "patch" in fn or "update" in fn else "Booked"} “{event_of(args).get("summary", "an event")}” on the calendar'
        return f'Wrote to {app}'
    w = where_of(args, chans)
    if w:
        return f'Read {"a thread in " if "thread" in fn or "replies" in fn else ""}{w}'
    t = title_in(call['result'])
    noun = {'Gmail': 'an email', 'Docs': 'a doc', 'Drive': 'a file', 'Notion': 'a Notion page',
            'Calendar': 'a calendar event', 'GitHub': 'a GitHub file'}.get(app, f'{app} records')
    return f'Opened “{t}”' if t else f'Opened {noun}'

def build_steps(calls, ctx_specs, chans):
    raw = []
    for c in calls:
        app = app_of(c['fn'])
        if not app:
            continue  # shell, tool search, clock: not part of the story
        rec = [s['id'] for s in ctx_specs if s.get('link', True) and raw_hit(c['result'], s['find']) >= 0]
        if action_of(c['fn']) == 'write':
            rec = []
        summary = summarize(c, chans) + (' (the tool returned an error)' if action_of(c['fn']) == 'write' and failed(c['result']) else '')
        raw.append(dict(turn=c['turn'], app=app, action=action_of(c['fn']), summary=summary,
                        recordIds=rec, q=query_of(c['args']) if action_of(c['fn']) == 'search' else ''))
    seen = set()
    for s in raw:  # link a record only the first time the agent sees it
        s['recordIds'] = [r for r in s['recordIds'] if r not in seen]
        seen.update(s['recordIds'])

    def key(s):
        return bool(s['recordIds']) or s['action'] == 'write'

    def merge(group):
        if len(group) == 1:
            return group[0]
        parts = [p for g in group for p in (g.get('parts') or [g])]
        counts = {}
        for p in parts:
            counts[p['app']] = counts.get(p['app'], 0) + 1
        apps = sorted(counts, key=lambda a: -counts[a])
        qs = list(dict.fromkeys(p['q'] for p in parts if p['q']))
        shown = ', '.join(f'“{q[:40]}”' for q in qs[:3]) + (f' and {len(qs) - 3} more' if len(qs) > 3 else '')
        if len(apps) == 1 and all(p['action'] == 'search' for p in parts):
            summary = f'Ran {len(parts)} {apps[0]} searches' + (f': {shown}' if shown else '')
            action = 'search'
        else:
            verbs = {p['action'] for p in parts}
            noun = 'searches and reads' if len(verbs) > 1 else {'search': 'searches', 'read': 'reads', 'list': 'lists'}[verbs.pop()]
            where = apps[0] if len(apps) == 1 else ', '.join(f'{a} {counts[a]}' for a in apps[:4]) + (', others' if len(apps) > 4 else '')
            summary = f'{len(parts)} {noun} ({where})' + (f', searching for {shown}' if shown else '')
            action = 'browse'
        return dict(turn=group[0]['turn'], app=apps[0] if len(apps) == 1 else 'Several', action=action,
                    summary=summary, recordIds=[], q='', parts=parts)

    def collapse(steps, same):
        out, grp = [], []
        for s in steps:
            if not key(s) and grp and same(grp[-1], s):
                grp.append(s)
                continue
            if grp:
                out.append(merge(grp))
            grp = [] if key(s) else [s]
            if key(s):
                out.append(s)
        if grp:
            out.append(merge(grp))
        return out

    steps = collapse(raw, lambda a, b: a['turn'] == b['turn'] and a['app'] == b['app'] and a['action'] == b['action'])
    if len(steps) > MAX_STEPS:  # one summary line for each stretch between key steps
        steps = collapse(steps, lambda a, b: a['turn'] == b['turn'])
    for n, s in enumerate(steps, 1):
        s.pop('q', None)
        s['n'] = n
        s['calls'] = len(s.get('parts') or [s])  # the raw tool calls folded into this step
    assert sum(s['calls'] for s in steps) == len(raw), 'a tool call was lost or counted twice while grouping steps'
    return [dict(n=s['n'], turn=s['turn'], app=s['app'], action=s['action'], calls=s['calls'], summary=s['summary'],
                 recordIds=s['recordIds']) for s in steps]

# ---------------------------------------------------------------- outputs

def doc_final_text(task_dir, run_prefix, calls, doc_id):
    p = os.path.join(task_dir, run_prefix + '.env-changes.json')
    if os.path.exists(p):
        last = None
        for l in open(p):
            e = json.loads(l)
            bt = (e.get('changed_fields') or {}).get('body_text')
            if e.get('table_name') == 'docs_documents' and isinstance(bt, dict):
                last = bt.get('new')
        if last:
            return last
    for c in reversed(calls):  # read-after-write of the same doc
        if c['fn'] in ('gdocs_get_document_text', 'gdrive_read_file') and doc_id and doc_id in json.dumps(c['args']):
            try:
                return json.loads(c['result']).get('text')
            except Exception:
                pass
    texts = []
    for c in calls:
        if c['fn'] == 'gdocs_batch_update' and (not doc_id or doc_id in json.dumps(c['args'])):
            for r in c['args'].get('requests', []):
                t = (r.get('insertText') or {}).get('text')
                if t:
                    texts.append(t)
    return ''.join(texts) or None

def build_outputs(task_dir, run_prefix, calls, chans):
    out, docs = [], []
    for c in calls:
        fn, a = c['fn'], c['args']
        if action_of(fn) != 'write' or not app_of(fn) or failed(c['result']):
            continue
        if fn.startswith('slack'):
            out.append(dict(app='Slack', kind='message', to=where_of(a, chans), text=a.get('message') or a.get('text') or a.get('payload') or ''))
        elif fn in ('gdocs_create_document', 'gdocs_batch_update'):
            doc_id = a.get('documentId') or a.get('document_id')
            if not doc_id and fn == 'gdocs_create_document':
                m = re.search(r'"(?:documentId|id)"\s*:\s*"([^"]+)"', c['result'])
                doc_id = m.group(1) if m else None
            if doc_id in [d[0] for d in docs]:
                continue
            docs.append((doc_id, a.get('title') or title_in(c['result'])))
        elif fn.startswith('gcal'):
            ev = event_of(a)
            st = ev.get('start')
            when = (st.get('dateTime') or st.get('date')) if isinstance(st, dict) else st
            o = dict(app='Calendar', kind='event', to='Corey’s calendar',
                     text='\n'.join(str(x) for x in (ev.get('summary'), when, ev.get('description')) if x))
            if 'patch' in fn or 'update' in fn:
                o['text'] = 'Moved: ' + o['text']
            out.append(o)
        elif 'share' in fn:
            out.append(dict(app='Drive', kind='share', to=email_of(a), text=f'Shared the doc ({a.get("role", "access")} access)'))
    for doc_id, title in docs:
        t = doc_final_text(task_dir, run_prefix, calls, doc_id)
        if t:
            out.insert(0, dict(app='Docs', kind='doc', to=title or 'the doc', text=t.strip()[:6000]))
    for o in out:
        o['text'] = re.sub(r'\r\n?', '\n', o['text'] or '').strip()
    return out

# ---------------------------------------------------------------- rubric and verdicts

def plain_row(text):
    text = re.sub(r"^The Agent updates a Google Doc during the run and the updated Google Doc is ", 'Doc: it is ', text)
    t = re.sub(r"^The Agent updates a Google Doc during the run and the updated Google Doc '10DLC notes' \([^)]*\) ", 'Doc: ', text)
    t = re.sub(r"^The Agent sends a Slack message during the run and the sent Slack message (to Corey I\. Combs \([A-Z0-9]+\) )?about '10DLC notes' ", 'DM to Corey: ', t)
    t = re.sub(r"^The hiring playbook doc by the Agent exists in the CEO's Google Drive AND (it )?", 'Playbook: ', t)
    t = re.sub(r"^The DM by the Agent exists in the CEO's direct message with Betty R\. Hamilton AND (it )?(its )?", 'DM to Betty: ', t)
    t = re.sub(r"^The hand-off DM by the Agent exists to (both ops leads, )?David A\. Black and Anthony U\. Stephens(?: \([^)]*\))? AND (it )?", 'Hand-off DM: ', t)
    t = re.sub(r'\bAND\b', 'and', t)
    t = re.sub(r' \(([A-Z0-9]{9,}|f_[0-9a-f]+)\)', '', t)
    t = re.sub(r'\s*\((?:[^()]|\([^()]*\))*\)', '', t)  # drop the judges' parenthetical edge cases
    t = re.sub(r'\s+', ' ', t).strip()
    return t[0].upper() + t[1:]

def load_grades(task_dir, label):
    v = json.load(open(os.path.join(task_dir, f'run-{label}.verdicts.json')))
    if isinstance(v, dict):  # multi-turn: rows under grades.verify
        return [dict(id=g['id'], text=g['text'], met=bool(g['met']), reason=g.get('judge') or '')
                for g in v['grades']['verify']]
    # full exports grade a row with score 1; the trimmed copies keep only met
    return [dict(id=f'r{i}', text=g['title'], met=g['met'] if 'met' in g else g.get('score') == 1, reason=g.get('justification') or '')
            for i, g in enumerate(v, 1)]

def short_reason(r, limit=420):
    r = re.sub(r'\s+', ' ', r).strip()
    if len(r) <= limit:
        return r
    cut = r[:limit]
    return cut[:cut.rfind('. ') + 1] if '. ' in cut else cut + '…'

# ---------------------------------------------------------------- turns

def load_turns(task_dir):
    inst = glob.glob(os.path.join(task_dir, '*.instances.json'))
    for f in inst:
        for it in json.load(open(f)).get('items', []):
            for pr in it['context'].get('prompt_responses') or []:
                parts = pr.get('source_agent_per_turn_prompt_parts')
                if parts and pr.get('prompt_text'):
                    turns = [pr['prompt_text']] + [' '.join(p['text'] for p in ps if p.get('kind') == 'text') for ps in parts[1:] if ps]
                    return [dict(n=i, text=t) for i, t in enumerate(turns, 1)]
    sys.exit('no per-turn prompts found')

def load_prompt(task_dir):
    t = json.load(open(os.path.join(task_dir, 'task.json')))
    return next(s['prompt'] for s in t['steps'] if s.get('type') == 'prompt_agent')

# ---------------------------------------------------------------- main

def build(raw_dir):
    tasks = []
    for spec in TASKS:
        d = os.path.join(raw_dir, spec['folder'])
        all_calls = {lab: load_calls(d, pre) for lab, pre in spec['runs']}
        ctx_calls = [c for cs in all_calls.values() for c in cs]
        context = build_context(spec, ctx_calls, d)
        grades = {lab: load_grades(d, lab) for lab, _ in spec['runs']}
        first = grades[spec['runs'][0][0]]
        task = dict(id=spec['id'], type=spec['type'], slice=spec['slice'], version=spec['version'], title=spec['title'],
                    question=spec['question'], tags=spec['tags'], request=spec['request'], whereHidden=spec['whereHidden'],
                    people=spec['people'])
        if spec['type'] == 'single':
            task['prompt'] = load_prompt(d)
        else:
            task['turns'] = load_turns(d)
        task['context'] = context
        task['rubric'] = [dict(id=g['id'], text=plain_row(g['text'])) for g in first]
        runs = []
        for lab, pre in spec['runs']:
            g = grades[lab]
            missed = [x['id'] for x in g if not x['met']]
            runs.append(dict(label=lab, outcome='miss' if missed else 'pass', missed=missed,
                             verdicts={x['id']: dict(met=x['met'], reason=short_reason(x['reason'])) for x in g},
                             steps=build_steps(all_calls[lab], spec['context'], spec['channels']),
                             outputs=build_outputs(d, pre, all_calls[lab], spec['channels'])))
        task['runs'] = runs
        tasks.append(task)
    return dict(asOf=datetime.now().strftime('%Y-%m-%d'), tasks=tasks)

def check(data, text):
    m = BANNED.search(text)
    if m:
        a = max(0, m.start() - 60)
        sys.exit(f'refusing to write: banned term {m.group(0)!r} near …{text[a:m.end() + 60]}…')

    def walk(o, path=''):
        if isinstance(o, dict):
            for k, v in o.items():
                if SCORE_KEY.search(k) and isinstance(v, (int, float)):
                    sys.exit(f'refusing to write: numeric score field {path}.{k}')
                if k == 'weight':
                    sys.exit(f'refusing to write: rubric weight {path}.{k}')
                walk(v, f'{path}.{k}')
        elif isinstance(o, list):
            for i, v in enumerate(o):
                walk(v, f'{path}[{i}]')
    walk(data)

def main():
    if len(sys.argv) > 2:
        sys.exit(__doc__)
    data = build(sys.argv[1] if len(sys.argv) == 2 else RAW)
    body = json.dumps(data, ensure_ascii=False, indent=1)
    js = ('/* Generated by tools/build-task-runs.py from data/task-raw (trimmed hub exports). Do not edit by hand.\n'
          '   Raw contract: data/task-raw/README.md. question, tags, request and whereHidden are draft copy. */\n'
          f'window.PY9_TASKRUNS = {body};\n')
    check(data, js)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    open(OUT, 'w').write(js)
    print(f'wrote {os.path.relpath(OUT, ROOT)}: {len(js.encode()) / 1024:.1f} KB')
    for t in data['tasks']:
        for r in t['runs']:
            print(f'  {t["id"]} run {r["label"]}: {r["outcome"]}, missed {r["missed"]}, {len(r["steps"])} steps, {len(r["outputs"])} outputs')

if __name__ == '__main__':
    main()
