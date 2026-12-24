/** The visible text beside it carries the figures; this adds the shape. */
export function ProgressBar({
  value,
  max,
  label,
  onDark = false,
}: {
  value: number;
  max: number;
  label: string;
  onDark?: boolean;
}) {
  const percent = max > 0 ? (value / max) * 100 : 0;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      className={`h-2 w-full ${onDark ? 'bg-navy-700' : 'bg-mist-200'}`}
    >
      <div
        className={`h-full ${onDark ? 'bg-white' : 'bg-aviation-600'}`}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
