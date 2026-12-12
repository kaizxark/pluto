export default function SearchLoading() {
  return (
    <div className="mw-page-enter w-full space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-10 xl:px-14 animate-pulse">
      <div className="h-12 w-full max-w-2xl rounded-full bg-white/[0.06]" />
      <div className="flex gap-2 overflow-hidden">
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className="h-8 w-20 shrink-0 rounded-full bg-white/[0.06]" />
        ))}
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7">
        {Array.from({ length: 14 }).map((_, i) => (
          <div key={i} className="space-y-2">
            <div className="aspect-square w-full rounded-2xl bg-white/[0.06]" />
            <div className="h-3.5 w-3/4 rounded bg-white/[0.06]" />
          </div>
        ))}
      </div>
    </div>
  );
}
