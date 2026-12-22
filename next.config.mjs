// The site is served under /agentco, the path Scale Labs uses for it: labs.scale.com/agentco is
// rewritten to <project>.vercel.app/agentco. Next adds this prefix to every route and redirect, and
// serves the files in public/ under it (public/assets/x is /agentco/assets/x).
//
// The pages are the plain HTML documents in site/, each answered by a route in app/:
//   /agentco           app/route.js            site/index.html
//   /agentco/classic   app/classic/route.js    site/classic.html
//   /agentco/universe  app/universe/route.js   site/universe/index.html
//   /agentco/people    app/people/route.js     site/people.html
// Their links and file paths are written out in full, starting with /agentco/, because Next only
// prefixes what goes through next/link. Next drops trailing slashes by default (trailingSlash is
// off), so /agentco/universe/ redirects to /agentco/universe.
// If the slug ever changes, change it here and in those paths (see CLAUDE.md, "Next.js wrapper").

/** @type {import('next').NextConfig} */
const nextConfig = {
  basePath: '/agentco',

  // immersive/ was the front page's own address until it became the front page.
  async redirects() {
    return [
      { source: '/immersive', destination: '/', permanent: false },
      { source: '/immersive/index.html', destination: '/', permanent: false },
    ];
  },
};

export default nextConfig;
