export default function ArtistLoading() {
  return (
    <div className="mw-page-enter w-full space-y-9 pb-20 animate-pulse">
      <div className="h-[360px] w-full bg-white/[0.04]" />
      <div className="w-full space-y-8 px-4 sm:px-6 lg:px-10 xl:px-14">
        <div className="space-y-2.5">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-14 w-full rounded-2xl bg-white/[0.04]" />
          ))}
        </div>
      </div>
    </div>
  );
}
