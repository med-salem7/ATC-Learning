import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import type { Group } from 'three';
import { COLORS } from '../colors';
import { Aircraft, CallSign, Label, Moving, Rod } from '../parts';
import type { Clock } from '../playback';
import { Stage } from '../Stage';
import type { SceneProps } from '../Viewport';
import { LATERAL_NM, poseOf, type Scenario, type Track } from './model';

export default function RadarScene({
  scenario,
  runway,
  relief,
  ...stage
}: SceneProps & { clock: Clock; scenario: Scenario; runway: boolean; relief: boolean }) {
  const { range, tracks, duration } = scenario;
  const scale = 10 / range;
  const ringStep = range > 20 ? 10 : 5;
  const rings = Array.from({ length: Math.floor(range / ringStep) }, (_, i) => (i + 1) * ringStep);
  return (
    <Stage {...stage}>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.02}>
        <circleGeometry args={[10, 64]} />
        <meshBasicMaterial color={COLORS.runway} />
      </mesh>
      {rings.map((distance) => (
        <group key={distance}>
          <mesh rotation-x={-Math.PI / 2}>
            <ringGeometry args={[distance * scale - 0.02, distance * scale + 0.02, 96]} />
            <meshBasicMaterial color={COLORS.taxiway} />
          </mesh>
          <Label text={`${distance} NM`} position={[0, 0, -distance * scale]} size={10} />
        </group>
      ))}
      {runway && (
        <>
          <Rod from={[0, 0.02, 0]} to={[1.4, 0.02, 0]} color={COLORS.white} radius={0.07} />
          <Rod from={[-10, 0.02, 0]} to={[0, 0.02, 0]} color={COLORS.grey} dotted />
        </>
      )}
      {tracks.map((track, index) => (
        <Target
          key={track.callsign}
          track={track}
          scenario={scenario}
          clock={stage.clock}
          color={index === 0 ? COLORS.white : COLORS.blue}
          duration={duration}
          relief={relief}
        />
      ))}
    </Stage>
  );
}

function Target({
  track,
  scenario,
  clock,
  color,
  duration,
  relief,
}: {
  track: Track;
  scenario: Scenario;
  clock: Clock;
  color: string;
  duration: number;
  relief: boolean;
}) {
  const shadow = useRef<Group>(null);
  const stem = useRef<Group>(null);
  const pose = (time: number) => poseOf(scenario, track, time, relief);
  const radius = ((LATERAL_NM / 2) * 10) / scenario.range;
  useFrame(() => {
    const [x, y, z] = pose(clock.get()).position;
    shadow.current?.position.set(x, 0.03, z);
    stem.current?.scale.set(1, Math.max(0.001, y), 1);
  });
  // The path, as points on the ground: where the aircraft was and where it is going.
  const dots = Array.from({ length: 25 }, (_, i) => pose((duration * i) / 24).position);
  return (
    <>
      {dots.map(([x, , z], index) => (
        <mesh key={index} position={[x, 0.01, z]} rotation-x={-Math.PI / 2}>
          <circleGeometry args={[0.05, 8]} />
          <meshBasicMaterial color={color} />
        </mesh>
      ))}
      <group ref={shadow}>
        <mesh rotation-x={-Math.PI / 2}>
          <ringGeometry args={[radius - 0.035, radius, 64]} />
          <meshBasicMaterial color={color} />
        </mesh>
        <group ref={stem}>
          <mesh position={[0, 0.5, 0]}>
            <cylinderGeometry args={[0.012, 0.012, 1, 6]} />
            <meshBasicMaterial color={color} />
          </mesh>
        </group>
      </group>
      <Moving clock={clock} pose={pose}>
        <group scale={0.9}>
          <Aircraft color={color} />
        </group>
      </Moving>
      <CallSign text={track.callsign} clock={clock} pose={pose} />
    </>
  );
}
