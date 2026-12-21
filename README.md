# agentco-site

Microsite for CommercialBench (Agentic Co): the benchmark launch page and the PY9 universe viewer.

A Next.js app that serves plain HTML pages under `/agentco`, the path Scale Labs gives it (labs.scale.com/agentco). The pages are in `site/`, and everything they load (CSS, scripts, images, video) is in `public/`:

- `site/index.html`: the benchmark page, at `/agentco`.
- `site/universe/index.html`: the PY9 universe viewer, at `/agentco/universe`. Its scripts are in `public/universe/`.
- `site/classic.html`: the previous benchmark page, at `/agentco/classic`.

`app/` holds one small route per page, which answers with that HTML file; `next.config.mjs` sets the `/agentco` prefix.

**Preview:** run `npm install` once, then `npm run dev`, and go to http://localhost:3000/agentco. The pages no longer open straight from disk, because their paths start with `/agentco/`.

**Paths:** write every link and file path in a page out in full, starting with `/agentco/`. `CLAUDE.md`, "Next.js wrapper", has the rule and the reason.

**Deploy:** every merge to `main` deploys to the project's Vercel address, `<project>.vercel.app/agentco`. The bare `<project>.vercel.app` returns 404, which is expected.

**Add images and animations:** see `MEDIA.md`. Save each file under the name its placeholder shows and it appears.

**Leaderboard:** fill `public/assets/data/leaderboard.js` once results are locked.

**Working on it with Claude Code:** open this folder. It reads `CLAUDE.md`, which holds the brand rules, the to-do list and the open questions.
