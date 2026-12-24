import { COLORS } from '../colors';
import { Aircraft, CallSign, Moving } from '../parts';
import type { Clock } from '../playback';
import { Stage } from '../Stage';
import type { SceneProps } from '../Viewport';
import { Aerodrome } from './Aerodrome';
import { arrivalPose, departurePose, type Orders } from './model';

export default function AerodromeScene({
  orders,
  apron,
  inTower = false,
  labels = true,
  ...stage
}: SceneProps & {
  clock: Clock;
  orders: Orders;
  apron: string;
  inTower?: boolean;
  labels?: boolean;
}) {
  const flights = [
    { callsign: 'ABC 123', color: COLORS.white, pose: arrivalPose },
    {
      callsign: 'XYZ 456',
      color: COLORS.blue,
      pose: (time: number) => departurePose(time, orders),
    },
  ];
  return (
    <Stage {...stage}>
      <Aerodrome apron={apron} inTower={inTower} labels={labels} />
      {flights.map(({ callsign, color, pose }) => (
        <group key={callsign}>
          <Moving clock={stage.clock} pose={pose}>
            <group position={[0, 0.12, 0]}>
              <Aircraft color={color} />
            </group>
          </Moving>
          {labels && <CallSign text={callsign} clock={stage.clock} pose={pose} />}
        </group>
      ))}
    </Stage>
  );
}
