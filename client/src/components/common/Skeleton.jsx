/**
 * Accessible loading Skeleton matching the 24px card / pill design language.
 * Respects prefers-reduced-motion (animate-pulse disabled globally in index.css).
 */
export function Skeleton({
  variant = 'card', // 'card' | 'row' | 'line' | 'circle'
  count = 1,
  className = '',
}) {
  const items = Array.from({ length: count });

  if (variant === 'line') {
    return (
      <div
        role="status"
        aria-label="Loading"
        className={`flex flex-col gap-2.5 ${className}`}
      >
        {items.map((_, i) => (
          <div
            key={i}
            className="h-4 rounded-[10px] bg-[#e8e8e8] animate-pulse w-full"
          />
        ))}
        <span className="sr-only">Loading...</span>
      </div>
    );
  }

  if (variant === 'circle') {
    return (
      <span
        aria-hidden="true"
        className={`inline-block rounded-full bg-[#e8e8e8] animate-pulse ${className}`}
      />
    );
  }

  if (variant === 'row') {
    return (
      <div
        role="status"
        aria-label="Loading"
        className={`flex flex-col divide-y divide-[#e5e5e5] ${className}`}
      >
        {items.map((_, i) => (
          <div key={i} className="p-5 flex items-center justify-between gap-4 animate-pulse">
            <div className="flex items-center gap-4 flex-1 min-w-0">
              <div className="w-11 h-11 rounded-[12px] bg-[#e8e8e8] shrink-0" />
              <div className="flex flex-col gap-2 flex-1 min-w-0">
                <div className="h-4 rounded-[8px] bg-[#e8e8e8] w-2/5" />
                <div className="h-3 rounded-[8px] bg-[#eeeeee] w-1/4" />
              </div>
            </div>
            <div className="h-9 w-24 rounded-[40px] bg-[#e8e8e8] shrink-0" />
          </div>
        ))}
        <span className="sr-only">Loading...</span>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-label="Loading"
      className={`flex flex-col gap-4 ${className}`}
    >
      {items.map((_, i) => (
        <div
          key={i}
          className="rounded-[24px] bg-white border-[1.5px] border-[#dcdcdc] p-5 sm:p-6 flex items-center gap-5 animate-pulse"
        >
          <div className="w-16 h-16 rounded-[14px] bg-[#e8e8e8] shrink-0" />
          <div className="flex flex-col gap-2.5 flex-1 min-w-0">
            <div className="h-5 rounded-[8px] bg-[#e8e8e8] w-1/2" />
            <div className="h-3.5 rounded-[8px] bg-[#eeeeee] w-1/3" />
          </div>
          <div className="h-10 w-16 rounded-[12px] bg-[#e8e8e8] shrink-0 hidden sm:block" />
        </div>
      ))}
      <span className="sr-only">Loading...</span>
    </div>
  );
}

export default Skeleton;
