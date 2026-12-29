import { AXIS_COPY, axisReading } from "@/lib/color/explain";
import type { Axis } from "@/lib/color/types";

/** `fill` lets the result page borrow one color from the user's season. */
export function Meter({ axis, value, fill }: { axis: Axis; value: number; fill?: string }) {
  const copy = AXIS_COPY[axis];
  const percent = Math.round(((value + 1) / 2) * 100);
  const reading = axisReading(axis, value);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3"><span className="font-semibold">{copy.name}</span><span className="text-sm text-berry">{reading}</span></div>
      <div role="img" aria-label={`${copy.name}: ${reading}, between ${copy.low} and ${copy.high}`} className="relative mt-2 h-3 rounded-full bg-blush-100 ring-1 ring-blush-200 ring-inset">
        <span className="block h-full min-w-3 rounded-full" style={{ width: `${percent}%`, backgroundColor: fill ?? "var(--primary)" }} />
        <span className="absolute -inset-y-1 left-1/2 w-px bg-ink/30" />
      </div>
      <div className="mt-1.5 flex justify-between text-sm text-muted"><span>{copy.low}</span><span>{copy.high}</span></div>
    </div>
  );
}
