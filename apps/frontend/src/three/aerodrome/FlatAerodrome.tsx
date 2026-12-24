import { AerodromeChart } from '../../features/home/AerodromeChart';
import { type Clock, useClock } from '../playback';
import { arrivalPose, departurePose, type Orders } from './model';

/** The aerodrome chart with both aircraft on it. */
export function FlatAerodrome({ clock, orders }: { clock: Clock; orders: Orders }) {
  const time = useClock(clock, 0.1);
  const flights = [
    { name: 'ABC 123', className: 'fill-red-600', pose: arrivalPose(time) },
    { name: 'XYZ 456', className: 'fill-sky-500', pose: departurePose(time, orders) },
  ];
  return (
    <AerodromeChart>
      {flights.map(({ name, className, pose: { position } }) => {
        const [x, , z] = position;
        // The chart is not to the same scale across the runway as along it.
        const [cx, cy] = [280 + x * 21, 93 + z * 26];
        return (
          <g key={name} className={className}>
            <circle cx={cx} cy={cy} r="8" className="stroke-white" strokeWidth="2" />
            <text
              x={cx}
              y={cy - 14}
              textAnchor="middle"
              fontSize="13"
              className="fill-white stroke-navy-900"
              strokeWidth="5"
              paintOrder="stroke"
            >
              {name}
            </text>
          </g>
        );
      })}
    </AerodromeChart>
  );
}
