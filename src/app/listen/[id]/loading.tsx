export default function ListenLoading() {
  return (
    <div className="mw-page-enter w-full px-3.5 py-4 sm:px-6 sm:py-6 lg:px-10 xl:px-14 animate-pulse">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-8 xl:col-span-9 min-w-0">
          <div className="mx-auto apple-glass aspect-square w-full max-w-[30rem] rounded-2xl bg-white/[0.04]" />
          <div className="apple-glass h-24 w-full rounded-2xl bg-white/[0.04]" />
          <div className="apple-glass h-20 w-full rounded-2xl bg-white/[0.04]" />
        </div>
        <aside className="lg:col-span-4 xl:col-span-3">
          <div className="apple-glass h-[430px] sm:h-[500px] lg:h-[580px] rounded-2xl bg-white/[0.04]" />
        </aside>
      </div>
    </div>
  );
}
