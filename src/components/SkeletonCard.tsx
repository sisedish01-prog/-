export function SkeletonCard() {
  return (
    <div
      className="flex flex-col bg-white rounded-xl border border-mk-border p-2 animate-pulse"
      aria-hidden="true"
    >
      <div className="aspect-[4/3] w-full rounded-lg bg-mk-border" />
      <div className="p-2 pt-3 space-y-2.5">
        <div className="h-3 w-2/3 rounded bg-mk-border" />
        <div className="h-4 w-full rounded bg-mk-border" />
        <div className="h-4 w-1/2 rounded bg-mk-border" />
        <div className="pt-2 border-t border-mk-divider flex justify-between">
          <div className="h-4 w-24 rounded bg-mk-border" />
          <div className="h-3 w-14 rounded bg-mk-border" />
        </div>
      </div>
    </div>
  );
}
