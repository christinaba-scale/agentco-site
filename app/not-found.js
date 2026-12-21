import Link from 'next/link';

// next/link adds the /agentco prefix, so "/" here is the site's front page.
export default function NotFound() {
  return (
    <main
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeContent: 'center',
        gap: 16,
        padding: 24,
        textAlign: 'center',
        fontFamily: 'Inter, system-ui, sans-serif',
        color: '#000',
        background: '#fff',
      }}
    >
      <h1 style={{ margin: 0, fontSize: 32, fontWeight: 400 }}>Page not found.</h1>
      <p style={{ margin: 0, fontSize: 18 }}>
        <Link href="/" style={{ color: '#193A29' }}>
          Back to Enterprise Atlas: Agentic Co.
        </Link>
      </p>
    </main>
  );
}
