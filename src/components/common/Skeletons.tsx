export function ReaderSkeleton() {
  return (
    <div className="space-y-4 animate-pulse" aria-busy="true" aria-label="جاري تحميل الآيات">
      <div className="h-28 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]" />
      {Array.from({ length: 5 }).map((_, idx) => (
        <div
          key={idx}
          className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <div className="h-6 w-20 rounded-full bg-[var(--bg-elevated)]" />
            <div className="flex gap-2">
              <div className="h-7 w-7 rounded-lg bg-[var(--bg-elevated)]" />
              <div className="h-7 w-7 rounded-lg bg-[var(--bg-elevated)]" />
              <div className="h-7 w-7 rounded-lg bg-[var(--bg-elevated)]" />
            </div>
          </div>
          <div className="h-7 w-full rounded-lg bg-[var(--bg-elevated)]" />
          <div className="h-7 w-4/5 rounded-lg bg-[var(--bg-elevated)]" />
        </div>
      ))}
    </div>
  );
}

export function TafsirSkeleton() {
  return (
    <div className="space-y-4 animate-pulse" aria-busy="true">
      <div className="h-24 rounded-xl bg-[var(--bg-elevated)]" />
      <div className="h-5 w-32 rounded bg-[var(--bg-elevated)]" />
      <div className="space-y-2">
        <div className="h-4 w-full rounded bg-[var(--bg-elevated)]" />
        <div className="h-4 w-11/12 rounded bg-[var(--bg-elevated)]" />
        <div className="h-4 w-3/4 rounded bg-[var(--bg-elevated)]" />
      </div>
    </div>
  );
}
