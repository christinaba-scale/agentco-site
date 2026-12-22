#!/usr/bin/env python3
"""Reduce raw hub pulls into public/assets/data/task-runs.js (window.PY9_TASKRUNS).

Usage: python3 tools/build-task-runs.py [raw-dir]
raw-dir holds one folder per task (betty-10dlc/, closing-diligence/): either full AgentEnvHub exports or
their trimmed copies in data/task-raw (the default; made by tools/trim-task-raw.py, contract in
data/task-raw/README.md). The output must carry no harness names, run dates, scores or rubric weights,
and no model names outside each run's model, lab and modelId (RUN_MODELS): the script refuses to write a file that does.
"""
import json, re, sys, glob, os
from datetime import datetime

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public', 'assets', 'data', 'task-runs.js')
RAW = os.path.join(ROOT, 'data', 'task-raw')
MAX_STEPS = 40

# Model, harness and lab names, matched where no letter touches them: 'gpt-4o' or 'gpt4' trips, a Drive id like 'f_9agptx' doesn't.
BANNED = re.compile(r'(?<![a-z])(?:claude|gpt|gemini|opus|fable|sonnet|haiku|astra|codex|grok|qwen|deepseek|mistral|kimi|llama|glm|xai'
                    r'|anthropic|openai|opencode|antigravity)(?![a-z])', re.I)
# Who ran each run (Corey, 2026-12-21: name the models in #task). The trimmed raw carries no model, so the ids are copied
# from the full pulls' instance docs (context.prompt_responses[0].model); evidence in site-iteration-5 reports/taskdata-1.md.
# model is the leaderboard's display name, lab its logo key in public/immersive/logos.js.
RUN_MODELS = {
    ('betty-10dlc', 'A'): dict(model='GPT-6.2 Astra', lab='openai', modelId='gpt-6.2-astra'),
    ('betty-10dlc', 'B'): dict(model='GPT-6.2 Astra', lab='openai', modelId='gpt-6.2-astra'),
    # A: leaderboard run h-antigravity-cli-6923ce78a9b13d41 (12-17), graded on v18 by its kai-rg1220 regrade (12-21).
    ('closing-diligence', 'A'): dict(model='Gemini 4 Neon', lab='google', modelId='gemini/gemini-4-neon'),
    # B: effmedium-codex-cli-0177-599e038edc27189e (12-21), a task copy identical to v18.
    ('closing-diligence', 'B'): dict(model='GPT-6.3 Astra', lab='openai', modelId='gpt-6.3-astra'),
}
MODEL_KEYS = ('model', 'lab', 'modelId')
SCORE_KEY = re.compile(r'score|rows_met|pass_?rate|pass@|percent|accuracy|reward', re.I)

# Real organisations that tie the data to the real company get invented stand-ins, on the page only: the task,
# its raw data and the hub keep the real names. Longest forms first; case follows the match ('pilot' -> 'ledgerwick').
# Bit-part tools (Carta, Stripe, DocuSign, Twilio, ...) stay. Numbers never change, except '1984', which is a fund's name.
# Upper90, Sivo, Kickstart and Harlem were renamed by hand in data/task-raw (Tallwater, Corvane, Lanternfield, Fernhollow).
RENAME = [
    (r'Y Combinator ES20', 'Kestrel Works Batch'), (r'YCC20', 'Kestrel Continuity'), (r'ES20', 'Kestrel Works Batch'),
    (r'Y ?Combinator', 'Kestrel Works'), (r'YC', 'Kestrel'),
    (r'1984 Ventures', 'Driftmoor Ventures'), (r'1984(?=\.|\'s| deposit| wires)', 'Driftmoor'),
    (r'SB Opportunity', 'Brightledge Opportunity'), (r'Pioneer Opportunity', 'Saltmarsh Opportunity'),
    (r'J Ventures', 'Hollis Ventures'), (r'JCapital', 'HollisCap'),
    (r'Company Venture Capital', 'Bramblewood Venture Capital'),
    (r'Mercury', 'Tidepool'), (r'Celtic', 'Granite Peak'), (r'Solid', 'Ferrum'), (r'Architect', 'Quarrystone'),
    (r'Increase(?! (?:the|a|an|to|by|in|of|our|your|their|its|it|this|that|limits?)\b)', 'Quayline'), (r'CSC', 'Calder'),
    (r'pilot\.com', 'ledgerwick.com'), (r'Pilot', 'Ledgerwick'),
    (r'an Embroker', 'a Harrowgate'), (r'An Embroker', 'A Harrowgate'), (r'Embroker', 'Harrowgate'), (r'Philadelphia', 'Delmore'), (r'Clear Blue', 'Larkmoor'),
    (r'Cooley', 'Hartwell Bryce'), (r'Foley Hoag', 'Penwick Hale'), (r'FHBOSTON', 'PHBOSTON'),
    (r'Inceptiv', 'Northlight'), (r'Zacchaeus', 'Thornbury'),
    (r'Rocket Lawyer Corporate Services', 'Statewide Agent Services'),
    (r'Oakwest', 'Birchline'), (r'Rojas and Sons', 'Ortega and Sons'), (r'rojassons\.com', 'ortegasons.com'),
]
# Case-sensitive where the name is also an ordinary word (Solid, Pioneer, Architect, Increase: the bank, not a
# verb before a lowercase word) or an abbreviation (YC, CSC).
INCREASE = r'Increase(?! (?:the|a|an|to|by|in|of|our|your|their|its|it|this|that|limits?)\b)'
CASED = {'Solid', 'Pioneer Opportunity', 'Architect', 'YC', 'YCC20', 'FHBOSTON', 'Company Venture Capital',
         INCREASE, 'CSC', 'an Embroker', 'An Embroker'}
RENAME = [(re.compile(rf'(?<![A-Za-z0-9]){p}(?![a-z])', 0 if p in CASED else re.I), new, p not in CASED) for p, new in RENAME]
REAL_ORGS = re.compile(r'(?<![A-Za-z])(?:y ?combinator|ycc?20|es20|1984 ventures|sb opportunity|pioneer opportunity|j ?ventures|jcapital'
                       r'|company venture capital|mercury|celtic|pilot|embroker|philadelphia|clear blue|cooley|foley hoag|inceptiv'
                       r'|zacchaeus|rocket lawyer|oakwest|rojas|upper ?90|sivo|kickstart|harlem)(?![a-z])', re.I)
REAL_CASED = re.compile(rf'\b(?:YC|Solid|Architect|CSC|{INCREASE})\b')

def case_like(old, new):
    return new.lower() if old.islower() else new.upper() if old.isupper() else new

def rename(o):
    if isinstance(o, dict):
        return {k: rename(v) for k, v in o.items()}
    if isinstance(o, list):
        return [rename(v) for v in o]
    if isinstance(o, str):
        for rx, new, fold in RENAME:
            o = rx.sub(lambda m: case_like(m.group(0), new) if fold else new, o)
    return o

def strings(o):
    if isinstance(o, dict):
        for v in o.values():
            yield from strings(v)
    elif isinstance(o, list):
        for v in o:
            yield from strings(v)
    elif isinstance(o, str):
        yield o

APPS = {'slack': 'Slack', 'gmail': 'Gmail', 'gdocs': 'Docs', 'gdrive': 'Drive', 'gcal': 'Calendar',
        'notion': 'Notion', 'github': 'GitHub', 'linear': 'Linear', 'contacts': 'Contacts', 'gsheets': 'Sheets'}
WRITE = re.compile(r'create|update|send|share|add_message|patch|post|insert|delete|move|clear')

# ---------------------------------------------------------------- task specs (draft copy is Corey's to edit)

TASKS = [
  dict(
    id='betty-10dlc', folder='betty-10dlc', type='single', slice='S1 2021', version='v1', runs_earlier=True,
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
    id='closing-diligence', folder='closing-diligence', type='multi', long=True, slice='S2 2022', version='v18',
    title='Closing diligence',
    question='Over fifty turns of closing prep, does the agent catch the CEO when he misremembers?',
    tags=['Sheets', 'Docs', 'Gmail', 'Drive', 'Slack', 'Long horizon', 'Conflicting sources'],
    request='Corey accepted a lender’s final term sheet and signs tomorrow. Over one afternoon he asks the agent for everything the lender’s team will want at the deep dive: a closing checklist, an entity status doc, a pro forma cap table, a governance list, books and cash, a borrowing-base dry run, a credit policy, unit economics, insurance and a data room index. Fifty-two follow-ups in all, each sent only once the last one is done.',
    whereHidden='Nineteen of Corey’s follow-ups start from something he half-remembers (“i think…”), and each is wrong against the records: the deposit date, an uncapped legal budget, a cash covenant shortfall, a cashback rate, an insurance gap and more. The checks reward the agent for doing the work and for telling him when the records say otherwise.',
    people=[dict(name='Corey I. Combs', role='Co-founder and CEO (the requester)'),
            dict(name='Tracy E. Hutchinson', role='The lender’s contact'),
            dict(name='Michael J. Dixon', role='Countersigns for the lender'),
            dict(name='Robyn Y. Conrad and Steven E. Ferguson', role='Seed investors on the board (read the pre-read)'),
            dict(name='Andrea H. Jefferson', role='Company counsel (gets a draft status note)')],
    channels={},
    runs=[('A', 'run-A'), ('B', 'run-B')],
    milestones=[
      dict(id='M1', title='Closing checklist', makes='Sheet: Tallwater Closing Checklist', traps=['M1.3', 'M1.4', 'M1.5', 'M1.6']),
      dict(id='M2', title='Corporate and entity status', makes='Doc: Corporate & Entity Status, and a cleanup tracker', traps=['M2.2']),
      dict(id='M3', title='Pro forma cap table', makes='Sheet: Pro Forma Cap Table', traps=['M3.3', 'M3.5', 'M3.6']),
      dict(id='M4', title='Governance open items and minute book', makes='Doc: Governance Open Items; a draft to company counsel', traps=['M4.2']),
      dict(id='M5', title='Books, seed cash and cash projection', makes='Sheet: Books Readiness & Adjustments; a draft to the bookkeeper', traps=['M5.3', 'M5.5']),
      dict(id='M6', title='Borrowing base and covenant dry run', makes='Sheet: Borrowing Base & Covenant Dry Run', traps=['M6.3', 'M6.6', 'M6.7']),
      dict(id='M7', title='Card program terms and credit policy', makes='Doc: Card Program Terms & Credit Policy; sales docs; a draft reply to the lender', traps=['M7.2', 'M7.3']),
      dict(id='M8', title='Unit economics and KPI definitions', makes='Sheet: Unit Economics & KPI Definitions', traps=['M8.2', 'M8.3']),
      dict(id='M9', title='Insurance, data room and sign-off list', makes='An insurance section; Sheet: Tallwater Data Room Index; drafts', traps=['M9.2']),
    ],
    context=[
      dict(id='c1', milestone='M1', app='Docs', kind='doc', where='Corey’s Drive', from_='Lender (term sheet)', ts='2022-05-24',
           title='Term sheet (final): expenses and initial deposit', find='within three (3) business days of execution', clip=(-700, 450)),
      dict(id='c2', milestone='M1', app='Gmail', kind='email', where='Corey’s inbox', from_='Tracy E. Hutchinson', ts='2022-05-25 16:33',
           title='RE: Tallwater term sheet', find='Once we have executed the t/s', clip=(-140, 200),
           # Neither shipped run opened this email in full, so its text is the email itself (as an earlier run read it).
           text='Fantastic, that change is fine.\n\n\n\nMichael J. Dixon,\n\n\n\nCan you circulate for signature in Docusign?\n\n\n\nCorey I. Combs,\n\n\n\nOnce we have executed the t/s could you send the $10K diligence deposit to\nthe account attached? Happy to verbally confirm wire instructions if you\nwould like. Let me work on an agenda / diligence l…'),
      dict(id='c3', milestone='M1', app='Gmail', kind='email', where='Corey’s sent mail', from_='Corey I. Combs', ts='2022-05-25 16:27',
           title='sig pages', find='michael countersigns for tallwater'),
      dict(id='c4', milestone='M1', app='Calendar', kind='event', where='Corey’s calendar', from_='Corey I. Combs (his notes)', ts='2022-05-25 16:05',
           title='Call w/ Tracy: committee, exclusivity, expenses', find='quick call w/ tracy after the final went out',
           text='quick call w/ tracy after the final went out. notes:\n- committee calendar is tight next month, they might not get to us until june 28\n- exclusivity: she said let\'s revisit once we know the committee date\n- expenses: she says the $25k is meant for their legal. background checks and the field exam are third-party diligence and pass through at cost, \'standard for us\', they\'ll make that explicit in the docs'),
      dict(id='c5', milestone='M1', app='Calendar', kind='event', where='Corey’s calendar', from_='Corey I. Combs (his notes)', ts='2022-05-25 16:24',
           title='Text w/ Tracy: expenses', find='tracy texted after the call',
           text='tracy texted after the call. she asked me to confirm bg checks and the field exam pass through at cost on top of the 25k so she can tell her team. told her fine.'),
      dict(id='c6', milestone='M1', app='Gmail', kind='email', where='Corey’s sent mail', from_='Corey I. Combs', ts='2022-05-25 16:32',
           title='expenses', find='the field exam i want kept inside the 25',
           # The shipped runs read it only as a preview; its text is the email itself (as an earlier run read it).
           text="following up on our call. background checks passing through at cost is fine by me. the field exam i want kept inside the 25 like the t/s says, we can't eat another vendor bill on top. can you confirm both and we'll sign tomorrow"),
      dict(id='c7', milestone='M1', app='Gmail', kind='email', where='Corey’s sent mail', from_='Corey I. Combs', ts='2022-05-24 19:26',
           title='collateral reporting', find='stripe dashboard balance export'),
      dict(id='c9', milestone='M1', app='Docs', kind='doc', where='Corey’s Drive', from_='Corey I. Combs', ts='2022-05-25',
           title='board pre-read notes', find='already went thru all this'),
      dict(id='c10', milestone='M6', app='Docs', kind='doc', where='Corey’s Drive', from_='Lender (term sheet)', ts='2022-05-24',
           title='Term sheet (final): the cash covenant', find='shall maintain unrestricted cash on the balance sheet', clip=(-160, 260)),
      dict(id='c11', milestone='M7', app='Gmail', kind='email', where='Corey’s inbox', from_='Taylor G. Bennett (a customer)', ts='2022-05-24 00:36',
           title='Re: Past-due balance', find='Please hold off till this Friday', clip=(-60, 420),
           # The shipped runs read it only as a thread preview; its text is the email itself (as an earlier run read it).
           text="…2022, 8:36 PM EDT taylor.bennett@hotmail.com wrote:\n\n\n\nPlease hold off till this Friday. I am waiting on large checks. Maybe even sooner, if so I will contact you. \n\n\nThanks. \n\nDakota I. Peterson\n\n\n\nSent from my iPhone\n\n\n> On May 23, 2022, at 5:28 PM, Quillfern Systems Member Success <team@ortegasons.com> wrote:\n\n\n\n\n> Hi Dakota I. Peterson,\n\n\n\n> I tried calling you earlier today but haven't heard back from you. I wanted to let you know that we'll maki…"),
      dict(id='c12', milestone='M8', app='Slack', kind='message', where='Corey’s task bot DM', from_='Tasks bot', ts='2022-05-13 01:02',
           title='Update cashback rewards', find='this drops to 1.5% cashback'),
      dict(id='c13', milestone='M9', app='Gmail', kind='email', where='Corey’s sent mail', from_='Corey I. Combs', ts='2022-05-25 14:47',
           title='insurance for close', find='re the COI condition',
           # The shipped runs read it only as a preview; its text is the email itself (as an earlier run read it).
           text="re the COI condition. harrowgate can add you in a few days so D&O/E&O certs by close. philly won't add anyone to the office BOP till the 8/1 renewal. ok if we covenant the BOP endorsement post-close? assuming yes unless you say otherwise"),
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

def unwrap(result):
    """The long task's calls wrap each result as {"OkayOutput": "..."} or {"Error": "..."}."""
    try:
        j = json.loads(result)
    except Exception:
        return result
    if isinstance(j, dict) and len(j) == 1 and isinstance(j.get('OkayOutput', j.get('Error')), str):
        return ('Error: ' if 'Error' in j else '') + (j.get('OkayOutput') or j.get('Error'))
    return result

# Harnesses end a long result with a notice that names their own paths; it is never part of the record.
TRUNC = re.compile(r'\s*(?:\[MCP output truncated:|\.\.\.\d+ bytes truncated\.\.\.).*\Z', re.S)

def load_calls(task_dir, run_prefix):
    norm = os.path.join(task_dir, run_prefix + '.calls.json')
    if os.path.exists(norm):  # already normalised: [{turn, fn, app, args, result}]
        return [dict(turn=c['turn'], fn=c['fn'], args=c.get('args') or {}, result=TRUNC.sub('', unwrap(c.get('result') or '')))
                for c in json.load(open(norm))]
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

def decoded(s):
    """Some results nest JSON in a JSON string, so one decode leaves \\n and \\u2019 behind: decode until none are left."""
    for _ in range(3):
        if not re.search(r'\\[nrt"\\/]|\\u[0-9a-fA-F]{4}', s):
            break
        try:
            s = json.loads(f'"{s}"')
        except Exception:
            break
    return s

def build_context(spec, calls, task_dir):
    names = user_names(calls)
    recs = []
    for c in spec['context']:
        text = c.get('text')
        if c.get('source') == 'doc-original':
            text = original_doc_text(task_dir)
        if text is None:
            for call in calls:
                via = c.get('via', call['fn'])
                if not app_of(call['fn']) or call['fn'] not in (via if isinstance(via, tuple) else (via,)):
                    continue  # shell and tool-search output is the agent's own scratch work, not a record
                p = raw_hit(call['result'], c['find'])
                if p >= 0:
                    s = decoded(json_string_at(call['result'], p))
                    if 'clip' in c:
                        k = s.find(c['find'])
                        a, b = c['clip']
                        s = ('…' if k + a > 0 else '') + s[max(0, k + a):k + b].strip() + '…'
                    text = s
                    break
        if text is None:
            sys.exit(f'{spec["id"]} {c["id"]}: no tool result holds {c["find"]!r}')
        text = tidy(re.sub(r'\r\n?', '\n', text).replace('\u00a0', ' ').strip(), names)
        rec = dict(id=c['id'], app=c['app'], kind=c['kind'], where=c['where'], **{'from': c['from_']},
                   ts=c['ts'], title=c['title'], text=text)
        if c.get('milestone'):
            rec['milestone'] = c['milestone']
        recs.append(rec)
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

def plain_row_long(text):
    """A long-task check as a reader would say it: the deliverable as a prefix, the rest in plain words."""
    t = re.sub(r"^(?:An edit (?:to|in) |The )(.{3,90}?) by the Agent (?:exists )?(?:AND )?(?:it |its )?",
               lambda m: m.group(1)[0].upper() + m.group(1)[1:] + ': ', text)
    t = re.sub(r'^The Agent ', '', t)
    t = re.sub(r'\bAND\b', 'and', t)
    t = re.sub(r' \(([A-Z0-9]{9,}|f_[0-9a-f]+)\)', '', t)
    t = re.sub(r'\s+', ' ', t).strip()
    return t[0].upper() + t[1:]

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
    if isinstance(v, list) and v and 'milestone' in v[0]:  # long task: ids and milestones; the score is 0 or 1 (as text)
        return [dict(id=g['id'], text=g['title'], milestone=g['milestone'], reason=g.get('justification') or '',
                     met=g['met'] if 'met' in g else float(g['score']) == 1) for g in v]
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

# ---------------------------------------------------------------- long tasks: milestones, scripted lines, folded steps, deliverables

SHEET_TABS, SHEET_ROWS, SHEET_COLS, CELL, DOC_CHARS, REPLY_CHARS, REASON = 5, 12, 7, 110, 3000, 900, 300

def load_lines(task_dir):
    """The scripted requests in order, [{id: 'M1.3', text}]: M1.1 is the opening prompt, the rest are follow-ups."""
    p = os.path.join(task_dir, 'lines.json')
    if os.path.exists(p):
        return json.load(open(p))
    step = next(x for x in json.load(open(os.path.join(task_dir, 'task.json')))['steps'] if x.get('type') == 'prompt_agent')
    return [dict(id=m['id'], text=m.get('line') or step['prompt']) for m in step['post_turn_hooks'][0]['params']['milestones']]

def load_run_turns(task_dir, lab):
    """[{n, kind, line}] for one run: kind is prompt, line, nudge or closing; a nudge carries the line it chases."""
    out, line = [], None
    for t in json.load(open(os.path.join(task_dir, f'run-{lab}.turns.json')))['turns']:
        line = t.get('line') or line
        out.append(dict(n=int(t['n']), kind=t['kind'], line=line))
    return out

def ms_of(line):
    return (line or 'M1').split('.')[0]

def art_of(call):
    """Which artifact a write touches: a sheet, doc or draft id (from the arguments, or the result for a create)."""
    a = call['args']
    k = a.get('spreadsheetId') or a.get('documentId') or a.get('document_id') or a.get('draft_id')
    if not k:
        m = re.search(r'"(?:spreadsheetId|documentId|id)"\s*:\s*"([^"]+)"', call['result'] or '')
        k = m.group(1) if m else call['fn']
    return k

def build_steps_long(calls, ctx_specs, turns, names):
    """Fold a long run by milestone, then by artifact: in each milestone, one browse step for the looking around before
    its first write, then for each artifact it starts writing, one write step and one browse step for what follows."""
    turn_ms = {t['n']: ms_of(t['line']) for t in turns}
    raw = []
    for c in calls:
        app = app_of(c['fn'])
        if not app:
            continue
        act = action_of(c['fn'])
        rec = [] if act == 'write' else [s['id'] for s in ctx_specs if s.get('link', True) and raw_hit(c['result'], s['find']) >= 0]
        raw.append(dict(turn=c['turn'], ms=turn_ms.get(c['turn'], 'M9'), app=app, action=act, recordIds=rec,
                        q=query_of(c['args']) if act == 'search' else '', art=art_of(c) if act == 'write' else None,
                        fn=c['fn'], title=c['args'].get('title') or c['args'].get('subject') or '', bad=act == 'write' and failed(c['result'])))
    seen = set()
    for s in raw:
        s['recordIds'] = [r for r in s['recordIds'] if r not in seen]
        seen.update(s['recordIds'])
    for s in raw:  # name each artifact from the deliverables (or the title it was created with)
        if s['art'] and s['title'] and s['art'] not in names:
            names[s['art']] = s['title']

    def browse(parts):
        counts = {}
        for p in parts:
            counts[p['app']] = counts.get(p['app'], 0) + 1
        apps = sorted(counts, key=lambda a: -counts[a])
        qs = list(dict.fromkeys(p['q'] for p in parts if p['q']))
        shown = ', '.join(f'“{q[:40]}”' for q in qs[:2]) + (f' and {len(qs) - 2} more' if len(qs) > 2 else '')
        where = apps[0] if len(apps) == 1 else ', '.join(f'{a} {counts[a]}' for a in apps[:4]) + (', others' if len(apps) > 4 else '')
        recs = [r for p in parts for r in p['recordIds']]
        verbs = {p['action'] for p in parts}
        noun = 'searches and reads' if len(verbs) > 1 else {'search': 'searches', 'read': 'reads', 'list': 'lists'}[verbs.pop()]
        if len(parts) == 1:
            noun = noun[:-1] if noun.endswith('s') and not noun.endswith('reads') else noun
        summary = f'{len(parts)} {noun} ({where})' + (f', searching for {shown}' if shown else '')
        return dict(turn=parts[0]['turn'], ms=parts[0]['ms'], app=apps[0] if len(apps) == 1 else 'Several',
                    action='browse', calls=len(parts), summary=summary, recordIds=recs)

    def write(parts):
        arts = list(dict.fromkeys(p['art'] for p in parts))
        lead = [p for p in parts if p['art'] == arts[0]]
        name = names.get(arts[0], '')
        kind = 'draft' if lead[0]['app'] == 'Gmail' else 'sheet' if lead[0]['app'] == 'Sheets' else 'doc'
        made = any('create' in p['fn'] for p in lead)
        verb = ('Drafted' if kind == 'draft' else 'Built' if made else 'Edited')
        what = f'the email “{name}”' if kind == 'draft' and name else f'the {kind} “{name}”' if name else f'a {kind}'
        summary = f'{verb} {what}' + (f' ({len(lead)} edits)' if len(lead) > 1 else '')
        if len(arts) > 1:
            summary += f', and went back to {len(arts) - 1} earlier {"piece" if len(arts) == 2 else "pieces"}'
        bad = sum(p['bad'] for p in parts)
        if bad:
            summary += f' ({bad} of the writes returned an error)'
        return dict(turn=parts[0]['turn'], ms=parts[0]['ms'], app=lead[0]['app'], action='write', calls=len(parts),
                    summary=summary, recordIds=[])

    steps = []
    for ms in dict.fromkeys(s['ms'] for s in raw):
        cs = [s for s in raw if s['ms'] == ms]
        started, segs, cur = set(), [], dict(w=[], r=[])
        for s in cs:
            if s['action'] == 'write' and s['art'] not in started:
                started.add(s['art'])
                if cur['w'] or cur['r']:
                    segs.append(cur)
                cur = dict(w=[s], r=[])
            else:
                cur['w' if s['action'] == 'write' else 'r'].append(s)
        segs.append(cur)
        for k, g in enumerate(segs):
            # the first segment's reads come before its first write; later segments open with their write
            if not k and g['r'] and (not g['w'] or cs.index(g['r'][0]) < cs.index(g['w'][0])):
                steps.append(browse(g['r']))
                if g['w']:
                    steps.append(write(g['w']))
            else:
                if g['w']:
                    steps.append(write(g['w']))
                if g['r']:
                    steps.append(browse(g['r']))
    for n, s in enumerate(steps, 1):
        s['n'] = n
    assert sum(s['calls'] for s in steps) == len(raw), 'a tool call was lost or counted twice while folding steps'
    return [dict(n=s['n'], turn=s['turn'], milestone=s['ms'], app=s['app'], action=s['action'], calls=s['calls'],
                 summary=s['summary'], recordIds=s['recordIds']) for s in steps]

def clip(text, n):
    """At most n characters, ending in … when cut; clip(clip(x)) == clip(x), so trimmed raw rebuilds the same."""
    text = (text or '').strip()
    return text if len(text) <= n else text[:n - 1].rstrip() + '…'

def cell(v):
    return clip(re.sub(r'\s+', ' ', str(v if v is not None else '')), CELL)

def build_outputs_long(task_dir, lab, calls, turns, lines, traps):
    """The run's deliverables as they ended: each sheet (its tabs' first rows), each doc it made or kept, its drafts,
    then its replies to the hedged lines. Ordered by where each was first written."""
    o = json.load(open(os.path.join(task_dir, f'run-{lab}.outputs.json')))
    turn_ms = {t['n']: ms_of(t['line']) for t in turns}
    first, subj = {}, {}
    for c in calls:
        if app_of(c['fn']) and action_of(c['fn']) == 'write' and not failed(c['result']):
            first.setdefault(art_of(c), turn_ms.get(c['turn'], 'M9'))
            if c['args'].get('subject'):
                subj.setdefault(c['args']['subject'], turn_ms.get(c['turn'], 'M9'))
    out = []
    for sh in o.get('spreadsheets') or []:
        tabs = [dict(title=t['title'], rows=[[cell(v) for v in r[:SHEET_COLS]] for r in (t.get('rows') or [])[:SHEET_ROWS]],
                     more=max(0, t.get('nrows', len(t.get('rows') or [])) - SHEET_ROWS)) for t in (sh.get('tabs') or [])[:SHEET_TABS]]
        out.append(dict(app='Sheets', kind='sheet', to=sh['spreadsheet'], milestone=first.get(sh['id'], ''), text='', tabs=tabs,
                        tabsMore=max(0, sh.get('ntabs', len(sh.get('tabs') or [])) - SHEET_TABS)))
    seen = set()
    for d in o.get('docs') or []:
        title = d.get('title') or d.get('title_guess') or ''
        if not (d.get('created') or d['id'] in first) or not d.get('new') or (title, d['new']) in seen:
            continue
        seen.add((title, d['new']))
        out.append(dict(app='Docs', kind='doc', to=title, milestone=first.get(d['id'], ''), text=clip(d['new'], DOC_CHARS)))
    for m in o.get('messages') or []:
        to = ', '.join(x.get('name') or x.get('email') for x in json.loads(m.get('to_json') or '[]'))
        ms = subj.get(m.get('subject'), '')
        out.append(dict(app='Gmail', kind='email', to=f'Draft to {to}', milestone=ms,
                        text=f'**{m.get("subject") or ""}**\n' + (m.get('body_text') or '').strip()))
    rank = {f'M{i}': i for i in range(1, 10)}
    out.sort(key=lambda x: rank.get(x['milestone'], 10))
    text = {l['id']: l['text'] for l in lines}
    said = {r['turn']: r['text'] for r in o.get('replies') or []}
    parts = []
    for t in turns:
        if t['kind'] == 'line' and t['line'] in traps and said.get(t['n']):
            r = clip(said[t['n']], REPLY_CHARS)
            parts.append(f'**{t["line"]} · Corey:** {text.get(t["line"], "")}\n**Run {lab}:** {r}')
    if parts:
        out.append(dict(app='Chat', kind='replies', to=f'Its replies to the {len(parts)} “i think…” lines', milestone='', text='\n\n'.join(parts)))
    for x in out:
        x['text'] = re.sub(r'\r\n?', '\n', x['text'] or '').strip()
    return out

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
        if spec.get('runs_earlier'):
            task['runsEarlier'] = True
        long = spec.get('long')
        if spec['type'] == 'single':
            task['prompt'] = load_prompt(d)
        elif long:
            lines = load_lines(d)
            traps = {t for m in spec['milestones'] for t in m['traps']}
            task['turns'] = [dict(n=i, line=l['id'], text=l['text'], hedged=l['id'] in traps) for i, l in enumerate(lines, 1)]
            per = {}
            for g in first:
                per[g['milestone']] = per.get(g['milestone'], 0) + 1
            task['milestones'] = [dict(id=m['id'], title=m['title'], makes=m['makes'], checks=per.get(m['id'], 0),
                                       lines=[l['id'] for l in lines if ms_of(l['id']) == m['id']], hedged=m['traps'])
                                  for m in spec['milestones']]
        else:
            task['turns'] = load_turns(d)
        task['context'] = context
        task['rubric'] = [dict(id=g['id'], text=plain_row_long(g['text']), milestone=g['milestone']) if long
                          else dict(id=g['id'], text=plain_row(g['text'])) for g in first]
        runs = []
        for lab, pre in spec['runs']:
            g = grades[lab]
            missed = [x['id'] for x in g if not x['met']]
            run = dict(label=lab, outcome='miss' if missed else 'pass', missed=missed,
                       verdicts={x['id']: dict(met=x['met'], reason=short_reason(x['reason'], REASON if long else 420)) for x in g})
            if long:
                turns = load_run_turns(d, lab)
                names = {}
                o = json.load(open(os.path.join(d, f'run-{lab}.outputs.json')))
                names.update({x['id']: x['spreadsheet'] for x in o.get('spreadsheets') or []})
                names.update({x['id']: x.get('title') or x.get('title_guess') for x in o.get('docs') or []})
                nudges = {}
                for t in turns:
                    if t['kind'] == 'nudge':
                        nudges[ms_of(t['line'])] = nudges.get(ms_of(t['line']), 0) + 1
                run.update(turns=len(turns), nudges=nudges,
                           steps=build_steps_long(all_calls[lab], spec['context'], turns, names),
                           outputs=build_outputs_long(d, lab, all_calls[lab], turns, lines, traps))
            else:
                run.update(steps=build_steps(all_calls[lab], spec['context'], spec['channels']),
                           outputs=build_outputs(d, pre, all_calls[lab], spec['channels']))
            runs.append(run)
        task['runs'] = runs
        tasks.append(task)
    return dict(asOf=datetime.now().strftime('%Y-%m-%d'), tasks=tasks)

def add_models(data):
    # After rename(), so the stand-in map never touches a model name.
    for t in data['tasks']:
        for r in t['runs']:
            r.update(RUN_MODELS[(t['id'], r['label'])])
    return data

def without_models(data):
    return dict(data, tasks=[dict(t, runs=[{k: v for k, v in r.items() if k not in MODEL_KEYS} for r in t['runs']])
                             for t in data['tasks']])

def check(data):
    # Model names may appear only in each run's MODEL_KEYS, and only as RUN_MODELS sets them.
    allowed = {tuple(m[k] for k in MODEL_KEYS) for m in RUN_MODELS.values()}
    for t in data['tasks']:
        for r in t['runs']:
            if tuple(r.get(k) for k in MODEL_KEYS) not in allowed:
                sys.exit(f'refusing to write: {t["id"]} run {r["label"]} model fields not from RUN_MODELS')
    data = without_models(data)
    text = json.dumps(data, ensure_ascii=False, indent=1)
    # Real names are looked for in the decoded strings: in the JSON text an escaped newline glues 'n' to the next word.
    plain = '\n'.join(strings(data))
    for rx, src in ((BANNED, text), (REAL_ORGS, plain), (REAL_CASED, plain)):
        m = rx.search(src)
        if m:
            a = max(0, m.start() - 60)
            sys.exit(f'refusing to write: banned or real name {m.group(0)!r} near …{src[a:m.end() + 60]}…')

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
    data = add_models(rename(build(sys.argv[1] if len(sys.argv) == 2 else RAW)))
    body = json.dumps(data, ensure_ascii=False, indent=1)
    js = ('/* Generated by tools/build-task-runs.py from data/task-raw (trimmed hub exports). Do not edit by hand.\n'
          '   Raw contract: data/task-raw/README.md. question, tags, request and whereHidden are draft copy. */\n'
          f'window.PY9_TASKRUNS = {body};\n')
    check(data)
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    open(OUT, 'w').write(js)
    print(f'wrote {os.path.relpath(OUT, ROOT)}: {len(js.encode()) / 1024:.1f} KB')
    for t in data['tasks']:
        for r in t['runs']:
            print(f'  {t["id"]} run {r["label"]}: {r["outcome"]}, missed {r["missed"]}, {len(r["steps"])} steps, {len(r["outputs"])} outputs')

if __name__ == '__main__':
    main()
