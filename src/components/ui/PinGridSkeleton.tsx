const SKELETON_HEIGHTS = [
  'h-64',
  'h-80',
  'h-52',
  'h-72',
  'h-96',
  'h-60',
  'h-72',
  'h-56',
  'h-80',
  'h-64',
];

export function PinGridSkeleton({ count = 10 }: { count?: number }) {
  return (
    <div className="columns-2 gap-4 sm:columns-3 md:columns-4 lg:columns-5">
      {Array.from({ length: count }).map((_, index) => {
        const heightClass = SKELETON_HEIGHTS[index % SKELETON_HEIGHTS.length] ?? 'h-64';
        return (
          <div key={index} className="mb-4 break-inside-avoid">
            <div className={`w-full rounded-2xl skeleton-shimmer ${heightClass}`} />
            <div className="mt-2 flex items-center gap-2 px-1">
              <div className="h-6 w-6 rounded-full skeleton-shimmer" />
              <div className="h-3.5 w-2/3 rounded-full skeleton-shimmer" />
            </div>
          </div>
        );
      })}
    </div>
  );
}
