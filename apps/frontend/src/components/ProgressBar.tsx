/** The visible text beside it carries the figures; this adds the shape. */
export function ProgressBar({
  value,
  max,
  label,
  onDark = false,
}: {
  value: number;
  max: number;
  /** Without a label, the bar only repeats the text beside it and is not announced. */
  label?: string;
  onDark?: boolean;
}) {
  const percent = max > 0 ? (value / max) * 100 : 0;
  return (
    <div
      {...(label
        ? {
            role: 'progressbar',
            'aria-label': label,
            'aria-valuemin': 0,
            'aria-valuemax': max,
            'aria-valuenow': value,
          }
        : { 'aria-hidden': true })}
      className={`h-1.5 w-full overflow-hidden rounded-full ${onDark ? 'bg-navy-500' : 'bg-mist-200'}`}
    >
      <div
        className={`h-full rounded-full ${onDark ? 'bg-white' : 'bg-aviation-600'}`}
        style={{ width: `${percent}%` }}
      />
    </div>
  );
}
