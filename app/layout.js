// The site's pages are plain HTML documents in site/, answered by the route.js files here. This layout only
// wraps the one page Next renders itself: the "not found" page.
export const metadata = {
  title: 'Enterprise Atlas: Agentic Co.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body style={{ margin: 0 }}>{children}</body>
    </html>
  );
}
