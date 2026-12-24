import { useFrame } from '@react-three/fiber';
import { type RefObject, useRef } from 'react';
import { type Group, MathUtils } from 'three';
import { COLORS } from '../colors';
import { Aircraft, Label, type Point } from '../parts';
import { prefersReducedMotion } from '../playback';
import { Stage } from '../Stage';
import type { SceneProps } from '../Viewport';
import type { Forces } from './model';

/** Length of an arrow worth one weight. */
const UNIT = 1.9;

export default function ForcesScene({
  forces,
  names,
  ...stage
}: SceneProps & {
  forces: Forces;
  names: Record<'lift' | 'weight' | 'thrust' | 'drag', string>;
}) {
  return (
    <Stage {...stage}>
      <Attitude forces={forces}>
        <group scale={2.6}>
          <Aircraft />
        </group>
        <Arrow length={forces.lift} color={COLORS.green} name={names.lift} />
        <Arrow
          length={forces.thrust}
          color={COLORS.blue}
          name={names.thrust}
          turn={[0, 0, -Math.PI / 2]}
          offset={1.15}
        />
        <Arrow
          length={forces.drag}
          color={COLORS.red}
          name={names.drag}
          turn={[0, 0, Math.PI / 2]}
          offset={1.15}
        />
      </Attitude>
      {/* Weight stays vertical whatever the aircraft does. */}
      <Arrow
        length={forces.weight}
        color={COLORS.sign}
        name={names.weight}
        turn={[0, 0, Math.PI]}
      />
      <gridHelper args={[14, 14, COLORS.taxiway, COLORS.apron]} position={[0, -2.6, 0]} />
    </Stage>
  );
}

/** Moves a value smoothly to its goal, then stops asking for frames. */
function useApproach(goal: number, apply: (value: number) => void): void {
  const value = useRef(goal);
  const started = useRef(false);
  useFrame(({ invalidate }, delta) => {
    if (started.current && Math.abs(value.current - goal) < 1e-3) return;
    started.current = true;
    value.current = prefersReducedMotion()
      ? goal
      : MathUtils.damp(value.current, goal, 5, Math.min(delta, 0.05));
    apply(value.current);
    invalidate();
  });
}

function Attitude({ forces, children }: { forces: Forces; children: React.ReactNode }) {
  const group: RefObject<Group | null> = useRef<Group>(null);
  useApproach(forces.climb, (degrees) => {
    group.current?.rotation.set(group.current.rotation.x, 0, MathUtils.degToRad(degrees));
  });
  useApproach(forces.bank, (degrees) => {
    group.current?.rotation.set(MathUtils.degToRad(degrees), 0, group.current.rotation.z);
  });
  return <group ref={group}>{children}</group>;
}

/** Points up by default; `turn` rotates it and `offset` starts it away from the centre. */
function Arrow({
  length,
  color,
  name,
  turn = [0, 0, 0],
  offset = 0.15,
}: {
  length: number;
  color: string;
  name: string;
  turn?: Point;
  offset?: number;
}) {
  const shaft = useRef<Group>(null);
  const head = useRef<Group>(null);
  useApproach(length, (value) => {
    shaft.current?.scale.set(1, value * UNIT, 1);
    head.current?.position.set(0, offset + value * UNIT, 0);
  });
  return (
    <group rotation={turn}>
      <group ref={shaft} position={[0, offset, 0]}>
        <mesh position={[0, 0.5, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 1, 12]} />
          <meshStandardMaterial color={color} />
        </mesh>
      </group>
      <group ref={head}>
        <mesh position={[0, 0.12, 0]}>
          <coneGeometry args={[0.14, 0.32, 16]} />
          <meshStandardMaterial color={color} />
        </mesh>
        <Label text={name} position={[0, 0.5, 0]} />
      </group>
    </group>
  );
}
