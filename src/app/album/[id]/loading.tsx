export default function AlbumLoading() {
  return (
    <div className="mw-page-enter w-full space-y-8 px-4 py-6 sm:px-6 sm:py-8 lg:px-10 xl:px-14 animate-pulse">
      <div className="apple-glass rounded-3xl p-5 sm:p-8">
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
          <div className="h-52 w-52 sm:h-64 sm:w-64 shrink-0 rounded-2xl bg-white/[0.06]" />
          <div className="flex-1 w-full space-y-4">
            <div className="h-8 w-2/3 mx-auto sm:mx-0 rounded-lg bg-white/[0.06]" />
            <div className="h-4 w-40 mx-auto sm:mx-0 rounded bg-white/[0.06]" />
            <div className="h-11 w-44 mx-auto sm:mx-0 rounded-full bg-white/[0.08]" />
          </div>
        </div>
      </div>
      <div className="space-y-2.5">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-14 w-full rounded-2xl bg-white/[0.04]" />
        ))}
      </div>
    </div>
  );
}
