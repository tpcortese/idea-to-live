// Shown while a private page waits for the signed-in user. It is also what
// lets these pages build: reading the session needs a real request, and this
// file gives Next.js something to show until one arrives.
export default function Loading() {
  return <p className="p-6 text-fg-muted">Loading…</p>;
}
