export default function HomeLoading() {
  return (
    <div className="mw-home-page-enter w-full pb-24 animate-pulse">
      <div className="flex items-start justify-between px-5 pt-3 sm:px-6 lg:px-10 xl:px-14">
        <div className="flex items-center gap-3">
          <div className="h-11 w-11 rounded-full bg-[#1b1b1f]" />
          <div className="space-y-1.5">
            <div className="h-3 w-20 rounded bg-[#1b1b1f]" />
            <div className="h-6 w-36 rounded bg-[#1b1b1f]" />
          </div>
        </div>
        <div className="flex gap-2">
          <div className="h-10 w-10 rounded-full bg-[#1b1b1f]" />
          <div className="h-10 w-10 rounded-full bg-[#1b1b1f]" />
        </div>
      </div>

      <div className="mt-5 flex gap-2 overflow-hidden px-5 sm:px-6 lg:px-10 xl:px-14">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="h-9 w-20 shrink-0 rounded-full bg-[#1b1b1f]" />
        ))}
      </div>

      <div className="mt-8 space-y-3 px-5 sm:px-6 lg:px-10 xl:px-14">
        <div className="h-6 w-40 rounded bg-[#1b1b1f]" />
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3">
            <div className="h-[52px] w-[52px] shrink-0 rounded-[15px] bg-[#1b1b1f]" />
            <div className="flex-1 space-y-2">
              <div className="h-3.5 w-2/3 rounded bg-[#1b1b1f]" />
              <div className="h-3 w-1/3 rounded bg-[#1b1b1f]" />
            </div>
            <div className="h-9 w-9 rounded-full bg-[#1b1b1f]" />
          </div>
        ))}
      </div>
    </div>
  );
}
