export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-24 text-center">
      <h1 className="text-3xl font-semibold tracking-tight">Your app starts here</h1>
      <p className="max-w-md text-lg text-fg-muted">
        This page is live on the internet. Open Claude, say &ldquo;let&rsquo;s begin&rdquo;, and
        the first slice of your idea replaces it.
      </p>
    </main>
  );
}
