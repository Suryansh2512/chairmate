import Link from 'next/link'

export default function NotFound() {
  return (
    <div className="mx-auto flex min-h-[70vh] w-full max-w-lg flex-col items-center justify-center px-5 text-center">
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-[var(--accent-ink)]">
        404
      </p>
      <h1 className="mt-3 text-4xl font-semibold tracking-[-0.05em]">This seat is missing</h1>
      <p className="mt-4 leading-7 text-[var(--muted-foreground)]">
        The chair you are looking for does not exist, or it was never part of the catalogue.
      </p>
      <Link
        href="/#explore"
        className="mt-8 rounded-full bg-[var(--primary)] px-5 py-3 text-sm font-semibold text-[var(--primary-foreground)]"
      >
        Back to the feed
      </Link>
    </div>
  )
}
