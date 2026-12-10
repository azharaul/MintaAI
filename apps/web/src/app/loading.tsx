export default function RootLoading() {
  return (
    <div
      aria-busy="true"
      aria-label="Loading workspace view"
      className="space-y-6 animate-pulse"
    >
      <div className="space-y-2">
        <div className="h-7 w-56 rounded-[var(--radius-md)] bg-[var(--surface-0)]" />
        <div className="h-4 w-96 max-w-full rounded-[var(--radius-sm)] bg-[var(--surface-0)]/70" />
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="h-24 rounded-[var(--radius-lg)] border border-[var(--surface-0)] bg-[var(--bg-mantle)] p-4"
          >
            <div className="h-3 w-24 rounded bg-[var(--surface-0)]" />
            <div className="mt-3 h-7 w-16 rounded bg-[var(--surface-1)]" />
          </div>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="h-48 rounded-[var(--radius-lg)] border border-[var(--surface-0)] bg-[var(--bg-mantle)]" />
        <div className="h-48 rounded-[var(--radius-lg)] border border-[var(--surface-0)] bg-[var(--bg-mantle)]" />
      </div>
    </div>
  );
}
