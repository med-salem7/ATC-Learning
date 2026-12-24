import { COLORS } from '../colors';
import { positionAt } from '../keyframes';
import { Aircraft, Label, Moving, type Point, Rod } from '../parts';
import type { Clock } from '../playback';
import { Stage } from '../Stage';
import type { SceneProps } from '../Viewport';
import { ARRIVAL_X, DEPARTURE_X, flightPose, PATH, type Phase, PHASES, STARTS } from './model';

export default function PhasesScene({
  phase,
  names,
  ...stage
}: SceneProps & { clock: Clock; phase: Phase; names: Record<Phase, string> }) {
  return (
    <Stage {...stage}>
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.05, 0]}>
        <planeGeometry args={[200, 200]} />
        <meshStandardMaterial color={COLORS.ground} />
      </mesh>
      {[DEPARTURE_X, ARRIVAL_X].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <Strip size={[4, 0.7]} color={COLORS.runway} />
          <Rod from={[-1.7, 0, 0]} to={[1.7, 0, 0]} color={COLORS.white} dotted radius={0.03} />
          <Strip size={[4, 0.3]} color={COLORS.taxiway} z={1.6} />
          <Strip size={[0.3, 1.6]} color={COLORS.taxiway} x={-1.6} z={0.9} />
        </group>
      ))}
      {PATH.slice(1).map(([time, ...to], index) => {
        const [start, ...from] = PATH[index]!;
        const current = start >= STARTS[phase] && phaseOf(start) === phase;
        return (
          <Rod
            key={time}
            from={lift(from)}
            to={lift(to)}
            color={current ? COLORS.sign : COLORS.grey}
            radius={current ? 0.045 : 0.02}
          />
        );
      })}
      {PHASES.map((name, index) => {
        const middle = (STARTS[name] + (STARTS[PHASES[index + 1] ?? name] || 36)) / 2;
        const [x, y, z] = positionAt(PATH, name === 'landing' ? 33.5 : middle);
        return (
          name === phase && (
            <Label key={name} text={names[name]} position={[x, y + 1.3, z]} sign size={16} />
          )
        );
      })}
      <Moving clock={stage.clock} pose={flightPose}>
        <group position={[0, 0.1, 0]}>
          <Aircraft />
        </group>
      </Moving>
    </Stage>
  );
}

const phaseOf = (time: number) => PHASES.findLast((name) => time >= STARTS[name]);
const lift = ([x, y, z]: number[]): Point => [x!, y! + 0.04, z!];

function Strip({
  size,
  color,
  x = 0,
  z = 0,
}: {
  size: [number, number];
  color: string;
  x?: number;
  z?: number;
}) {
  return (
    <mesh rotation-x={-Math.PI / 2} position={[x, -0.02, z]}>
      <planeGeometry args={size} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
}
