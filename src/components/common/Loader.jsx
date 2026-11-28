export function Loader({ label = 'Loading...', fullScreen = false }) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 text-slate-500 ${
        fullScreen ? 'min-h-[60vh]' : 'py-12'
      }`}
    >
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#E8EDF4] border-t-[#16865C]" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}

export function CardSkeletonGrid({ count = 3 }) {
  return (
    <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="animate-pulse rounded-2xl bg-white p-5 shadow-xs border border-slate-200/70"
        >
          <div className="h-44 rounded-xl bg-[#E8EDF4]" />
          <div className="mt-4 h-4 w-1/3 rounded bg-[#E8EDF4]" />
          <div className="mt-3 h-5 w-4/5 rounded bg-[#E8EDF4]" />
          <div className="mt-2 h-4 w-2/3 rounded bg-[#E8EDF4]" />
        </div>
      ))}
    </div>
  );
}
