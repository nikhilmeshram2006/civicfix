import { useState } from 'react';
import { MoveHorizontal } from 'lucide-react';

export function BeforeAfterSlider({
  beforeSrc,
  afterSrc,
  beforeLabel = 'Before • Citizen Report',
  afterLabel = 'After • Resolution Evidence',
}) {
  const [position, setPosition] = useState(50);

  return (
    <div className="space-y-2">
      <div className="relative aspect-16/10 w-full select-none overflow-hidden rounded-2xl border border-slate-200/80 bg-[#E8EDF4]">
        {/* After (base layer) */}
        <img
          src={afterSrc}
          alt={afterLabel}
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover"
        />

        {/* Before (clipped overlay) */}
        <div
          className="absolute inset-0"
          style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
        >
          <img
            src={beforeSrc}
            alt={beforeLabel}
            draggable={false}
            className="h-full w-full object-cover"
          />
        </div>

        {/* Labels */}
        <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-[#172033]/80 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
          {beforeLabel}
        </span>
        <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-[#16865C]/90 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur-xs">
          {afterLabel}
        </span>

        {/* Divider line + handle */}
        <div
          className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-md"
          style={{ left: `${position}%` }}
        >
          <div className="absolute left-1/2 top-1/2 flex h-9 w-9 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white text-[#172033] shadow-lg">
            <MoveHorizontal className="h-4 w-4 text-[#16865C]" />
          </div>
        </div>

        {/* Full-overlay accessible slider input */}
        <input
          type="range"
          min={0}
          max={100}
          value={position}
          onChange={(e) => setPosition(Number(e.target.value))}
          aria-label="Compare before and after evidence photos"
          className="absolute inset-0 z-10 h-full w-full cursor-ew-resize opacity-0"
        />
      </div>

      <p className="text-center text-xs text-slate-400">
        Drag slider or use Left/Right arrow keys to compare before and after photos
      </p>
    </div>
  );
}
