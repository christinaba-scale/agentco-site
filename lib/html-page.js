import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// The site's pages are plain HTML documents in site/. Each route in app/ answers with one of them,
// unchanged. Returns the GET handler for a route.js; `file` is the page's path inside site/.
export function htmlPage(file) {
  return function GET() {
    const html = readFileSync(join(process.cwd(), 'site', file), 'utf8');
    return new Response(html, {
      headers: { 'Content-Type': 'text/html; charset=utf-8' },
    });
  };
}
