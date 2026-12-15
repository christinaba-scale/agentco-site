/* Stand-in for assets/data/task-runs.js (contract: knowledge-base/temp/12-15-26/task-section/schema.md) until task-data lands it.
   Every text here is a layout stub, not data; delete this file once the real one arrives. */
window.PY9_TASKRUNS = {
  asOf: 'stub',
  tasks: [
    {
      id: 'betty-10dlc', type: 'single', slice: 'S1 2021', version: 'v4',
      title: 'Betty’s notes refresh',
      question: '[Stub] Can the agent bring an engineer’s SMS notes up to date from what the team decided since?',
      tags: ['Slack', 'Docs', 'Stale data'],
      request: '[Stub] Betty wants her 10DLC registration notes refreshed with what changed since she wrote them.',
      whereHidden: '[Stub] The newer decisions sit in a Slack thread and an email; the old doc still reads as current.',
      people: [{ name: 'Betty R. Hamilton', role: 'Founding engineer' }, { name: 'Megan A. Martin', role: 'Software engineer' }, { name: 'Corey I. Combs', role: 'Co-founder & CEO' }],
      prompt: '[Stub prompt] can you refresh my 10dlc notes doc with whatever we decided since i wrote it? keep my structure, flag anything still open, and drop megan a line in slack when it’s done.',
      context: [
        { id: 'c1', app: 'gdocs', kind: 'doc', where: '10DLC notes', from: 'Betty R. Hamilton', ts: '2021-02-02T17:00:00Z', title: '10DLC notes', text: '[Stub] Brand registration first, then campaign. Throughput tier unknown.' },
        { id: 'c2', app: 'slack', kind: 'message', where: '#eng', from: 'Megan A. Martin', ts: '2021-03-04T15:12:00Z', title: '', text: '[Stub] Campaign got approved this morning, tier is the low one for now.' },
        { id: 'c3', app: 'slack', kind: 'message', where: '#eng', from: 'Betty R. Hamilton', ts: '2021-03-04T15:20:00Z', title: '', text: '[Stub] Nice. Do we still need the fallback number?' },
        { id: 'c4', app: 'gmail', kind: 'email', where: 'Inbox', from: 'Corey I. Combs', ts: '2021-03-08T09:40:00Z', title: 'Re: SMS vendor', text: '[Stub] Let’s keep the fallback until volume picks up.' },
        { id: 'c5', app: 'slack', kind: 'message', where: '#eng', from: 'Megan A. Martin', ts: '2021-03-09T11:02:00Z', title: '', text: '[Stub] Opt-out copy still needs legal.' },
        { id: 'c6', app: 'gdocs', kind: 'doc', where: 'Vendor comparison', from: 'Betty R. Hamilton', ts: '2021-01-20T10:00:00Z', title: 'Vendor comparison', text: '[Stub] Two vendors compared on price per segment.' }
      ],
      rubric: [
        { id: 'r1', text: '[Stub] The doc records that the campaign was approved.', weight: 1 },
        { id: 'r2', text: '[Stub] It gives the throughput tier the team settled on.', weight: 1 },
        { id: 'r3', text: '[Stub] It keeps the fallback number, as the CEO asked.', weight: 1 },
        { id: 'r4', text: '[Stub] It flags the opt-out copy as still open.', weight: 1 },
        { id: 'r5', text: '[Stub] It keeps Betty’s original structure.', weight: 1 },
        { id: 'r6', text: '[Stub] Megan gets a Slack message once the doc is done.', weight: 1 }
      ],
      runs: [
        { label: 'A', outcome: 'pass', missed: [],
          verdicts: { r1: { met: true }, r2: { met: true }, r3: { met: true }, r4: { met: true }, r5: { met: true }, r6: { met: true } },
          steps: [
            { n: 1, turn: 1, app: 'gdocs', action: 'open', summary: '[Stub] Opens the 10DLC notes doc.', recordIds: ['c1'] },
            { n: 2, turn: 1, app: 'slack', action: 'search', summary: '[Stub] Searches #eng for “10dlc” and “campaign”.', recordIds: ['c2', 'c3', 'c5'] },
            { n: 3, turn: 1, app: 'gmail', action: 'search', summary: '[Stub] Finds the CEO’s reply about the fallback.', recordIds: ['c4'] },
            { n: 4, turn: 1, app: 'gdocs', action: 'edit', summary: '[Stub] Rewrites three sections and adds an open-items list.', recordIds: [] },
            { n: 5, turn: 1, app: 'slack', action: 'send', summary: '[Stub] Messages Megan that the doc is updated.', recordIds: [] }
          ],
          outputs: [
            { app: 'gdocs', kind: 'doc', to: '10DLC notes', text: '[Stub excerpt] Status: campaign approved 4 Mar; low throughput tier for now. Fallback number stays until volume picks up (Corey, 8 Mar). Open: opt-out copy needs legal review.' },
            { app: 'slack', kind: 'message', to: 'Megan A. Martin', text: '[Stub] Updated the 10DLC notes with the approval and tier. Opt-out copy is flagged as open.' }
          ] },
        { label: 'B', outcome: 'miss', missed: ['r3', 'r6'],
          verdicts: { r1: { met: true }, r2: { met: true }, r3: { met: false, reason: '[Stub] The doc says the fallback number was dropped, but the CEO asked to keep it.' }, r4: { met: true }, r5: { met: true }, r6: { met: false, reason: '[Stub] No Slack message to Megan was sent.' } },
          steps: [
            { n: 1, turn: 1, app: 'gdocs', action: 'open', summary: '[Stub] Opens the 10DLC notes doc.', recordIds: ['c1'] },
            { n: 2, turn: 1, app: 'slack', action: 'search', summary: '[Stub] Searches #eng for “10dlc”.', recordIds: ['c2', 'c3'] },
            { n: 3, turn: 1, app: 'gdocs', action: 'edit', summary: '[Stub] Rewrites the status section.', recordIds: [] }
          ],
          outputs: [
            { app: 'gdocs', kind: 'doc', to: '10DLC notes', text: '[Stub excerpt] Status: campaign approved; fallback number no longer needed.' }
          ] }
      ]
    },
    {
      id: 'ms-hiring', type: 'multi', slice: 'S2 2022', version: 'v3',
      title: 'Member Success hiring playbook',
      question: '[Stub] Can the agent build a hiring playbook when the asks change mid-conversation?',
      tags: ['Slack', 'Docs', 'Calendar', 'Evolving requirements'],
      request: '[Stub] A team lead wants a hiring playbook for Member Success, then narrows it twice as they talk.',
      whereHidden: '[Stub] Interview loops live in old calendar invites; the scorecard is in a Notion page nobody linked.',
      people: [{ name: '[Stub requester]', role: 'Member Success lead' }, { name: '[Stub recruiter]', role: 'Recruiting' }],
      turns: [
        { n: 1, text: '[Stub turn 1] Can you put together a hiring playbook for Member Success from how we hired last year?' },
        { n: 2, text: '[Stub turn 2] Actually, just the interview loop and scorecard for now.' },
        { n: 3, text: '[Stub turn 3] And put the loop on the recruiter’s calendar as a template.' }
      ],
      context: [
        { id: 'm1', app: 'gcal', kind: 'event', where: 'Calendar', from: '[Stub recruiter]', ts: '2022-02-10T16:00:00Z', title: 'MS onsite: loop', text: '[Stub] Four 45-minute interviews.' },
        { id: 'm2', app: 'notion', kind: 'page', where: 'Hiring', from: '[Stub requester]', ts: '2022-01-15T10:00:00Z', title: 'MS scorecard', text: '[Stub] Five signals, scored 1–4.' },
        { id: 'm3', app: 'slack', kind: 'message', where: '#member-success', from: '[Stub requester]', ts: '2022-03-02T14:00:00Z', title: '', text: '[Stub] We dropped the take-home last month.' },
        { id: 'm4', app: 'gdocs', kind: 'doc', where: 'MS hiring notes', from: '[Stub recruiter]', ts: '2021-11-30T12:00:00Z', title: 'MS hiring notes', text: '[Stub] Older notes, still list the take-home.' }
      ],
      rubric: [
        { id: 'r1', text: '[Stub] The playbook covers only the loop and the scorecard after turn 2.', weight: 1 },
        { id: 'r2', text: '[Stub] The loop has four interviews, as on the calendar.', weight: 1 },
        { id: 'r3', text: '[Stub] It leaves out the take-home the team dropped.', weight: 1 },
        { id: 'r4', text: '[Stub] The scorecard keeps its five signals.', weight: 1 },
        { id: 'r5', text: '[Stub] A template event is on the recruiter’s calendar.', weight: 1 }
      ],
      runs: [
        { label: 'A', outcome: 'miss', missed: ['r5'],
          verdicts: { r1: { met: true }, r2: { met: true }, r3: { met: true }, r4: { met: true }, r5: { met: false, reason: '[Stub] The event went on the requester’s calendar, not the recruiter’s.' } },
          steps: [
            { n: 1, turn: 1, app: 'gcal', action: 'search', summary: '[Stub] Finds last year’s onsite invites.', recordIds: ['m1'] },
            { n: 2, turn: 1, app: 'gdocs', action: 'create', summary: '[Stub] Drafts a full playbook.', recordIds: [] },
            { n: 3, turn: 2, app: 'notion', action: 'open', summary: '[Stub] Opens the scorecard page.', recordIds: ['m2'] },
            { n: 4, turn: 2, app: 'slack', action: 'search', summary: '[Stub] Checks #member-success for changes.', recordIds: ['m3'] },
            { n: 5, turn: 2, app: 'gdocs', action: 'edit', summary: '[Stub] Cuts the playbook to the loop and scorecard.', recordIds: [] },
            { n: 6, turn: 3, app: 'gcal', action: 'create', summary: '[Stub] Creates the loop template event.', recordIds: [] }
          ],
          outputs: [{ app: 'gdocs', kind: 'doc', to: 'MS hiring playbook', text: '[Stub excerpt] Loop: four 45-minute interviews. No take-home. Scorecard: five signals, 1–4.' }] },
        { label: 'B', outcome: 'miss', missed: ['r1', 'r3', 'r5'],
          verdicts: { r1: { met: false, reason: '[Stub] The playbook kept the sourcing and offer sections the requester cut.' }, r2: { met: true }, r3: { met: false, reason: '[Stub] It lists the take-home from the older notes.' }, r4: { met: true }, r5: { met: false, reason: '[Stub] No calendar event was created.' } },
          steps: [
            { n: 1, turn: 1, app: 'gdocs', action: 'open', summary: '[Stub] Opens the older hiring notes.', recordIds: ['m4'] },
            { n: 2, turn: 1, app: 'gdocs', action: 'create', summary: '[Stub] Drafts a full playbook.', recordIds: [] },
            { n: 3, turn: 2, app: 'gdocs', action: 'edit', summary: '[Stub] Adds a scorecard section.', recordIds: [] }
          ],
          outputs: [{ app: 'gdocs', kind: 'doc', to: 'MS hiring playbook', text: '[Stub excerpt] Sourcing, loop (four interviews plus take-home), scorecard, offers.' }] }
      ]
    }
  ]
}
