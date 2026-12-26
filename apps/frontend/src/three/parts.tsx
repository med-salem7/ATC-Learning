import { useFrame, useThree } from '@react-three/fiber';
import { type ReactNode, useEffect, useMemo, useRef } from 'react';
import {
  CanvasTexture,
  type Group,
  LinearFilter,
  Quaternion,
  Shape,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { COLORS } from './colors';
import type { Clock } from './playback';

export type Point = [number, number, number];

/** Degrees, clockwise from north as on a compass. East is +x and north is -z. */
export interface Pose {
  position: Point;
  heading: number;
  pitch?: number;
  bank?: number;
}
const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** A small generic aeroplane, about one unit long, nose towards the heading. */
export function Aircraft({ color = COLORS.white }: { color?: string }) {
  const [wing, tail] = useMemo(() => {
    const swept = (span: number, root: number, tip: number, sweep: number) =>
      new Shape()
        .moveTo(root / 2, 0)
        .lineTo(-sweep + tip / 2, span)
        .lineTo(-sweep - tip / 2, span)
        .lineTo(-root / 2, 0)
        .lineTo(-sweep - tip / 2, -span)
        .lineTo(-sweep + tip / 2, -span)
        .closePath();
    return [swept(0.5, 0.24, 0.09, 0.16), swept(0.2, 0.12, 0.06, 0.07)];
  }, []);
  const flat = { depth: 0.015, bevelEnabled: false };
  return (
    <group>
      <mesh rotation-z={Math.PI / 2}>
        <capsuleGeometry args={[0.055, 0.8, 4, 12]} />
        <meshStandardMaterial color={color} roughness={0.5} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[0.04, -0.02, 0]}>
        <extrudeGeometry args={[wing, flat]} />
        <meshStandardMaterial color={color} roughness={0.5} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2} position={[-0.37, 0.02, 0]}>
        <extrudeGeometry args={[tail, flat]} />
        <meshStandardMaterial color={color} roughness={0.5} />
      </mesh>
      <mesh position={[-0.4, 0.12, 0]} rotation-z={0.35}>
        <boxGeometry args={[0.1, 0.2, 0.015]} />
        <meshStandardMaterial color={color} roughness={0.5} />
      </mesh>
      {[-0.17, 0.17].map((z) => (
        <mesh key={z} position={[0.08, -0.07, z]} rotation-z={Math.PI / 2}>
          <cylinderGeometry args={[0.03, 0.03, 0.14, 10]} />
          <meshStandardMaterial color={COLORS.grey} />
        </mesh>
      ))}
    </group>
  );
}

/** Follows a pose computed from the clock, without re-rendering React. */
export function Moving({
  clock,
  pose,
  children,
}: {
  clock: Clock;
  pose: (time: number) => Pose;
  children: ReactNode;
}) {
  const group = useRef<Group>(null);
  useFrame(() => {
    const { position, heading, pitch = 0, bank = 0 } = pose(clock.get());
    group.current?.position.set(...position);
    group.current?.rotation.set(radians(bank), radians(90 - heading), radians(pitch), 'YZX');
  });
  return <group ref={group}>{children}</group>;
}

/** Text facing the camera, always the same size on screen. */
export function Label({
  text,
  position,
  size = 14,
  sign = false,
}: {
  text: string;
  position: Point;
  size?: number;
  /** Black on yellow, like a taxiway sign. */
  sign?: boolean;
}) {
  const { texture, ratio } = useMemo(() => {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d')!;
    const font = "600 50px 'Barlow Semi Condensed', sans-serif";
    context.font = font;
    canvas.width = Math.ceil(context.measureText(text).width) + 32;
    canvas.height = 72;
    context.font = font;
    context.fillStyle = sign ? COLORS.sign : 'rgb(11 31 58 / 0.75)';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = sign ? '#071426' : COLORS.white;
    context.textBaseline = 'middle';
    context.fillText(text, 16, 38);
    const made = new CanvasTexture(canvas);
    made.colorSpace = SRGBColorSpace;
    made.minFilter = LinearFilter;
    return { texture: made, ratio: canvas.width / canvas.height };
  }, [text, sign]);
  useEffect(() => () => texture.dispose(), [texture]);

  const height = useThree((state) => state.size.height);
  const group = useRef<Group>(null);
  useFrame(({ camera }) => {
    // Without size attenuation, the scale is measured at one unit from the camera.
    const unit = 2 / camera.projectionMatrix.elements[5] / height;
    const scale = size * 1.5 * unit;
    group.current?.scale.set(scale * ratio, scale, 1);
  });
  return (
    <group ref={group} position={position}>
      <sprite renderOrder={10}>
        <spriteMaterial map={texture} depthTest={false} sizeAttenuation={false} transparent />
      </sprite>
    </group>
  );
}

/** A call sign beside a moving aircraft: clear of it from the side and from above. */
export function CallSign({
  text,
  clock,
  pose,
}: {
  text: string;
  clock: Clock;
  pose: (time: number) => Pose;
}) {
  return (
    <Moving clock={clock} pose={(time) => ({ position: pose(time).position, heading: 90 })}>
      <Label text={text} position={[0, 0.6, -0.9]} size={12} />
    </Moving>
  );
}

const UP = new Vector3(0, 1, 0);

/** A straight rod, or a dotted one. Thicker than WebGL lines, which are one pixel wide. */
export function Rod({
  from,
  to,
  color,
  radius = 0.02,
  dotted = false,
}: {
  from: Point;
  to: Point;
  color: string;
  radius?: number;
  dotted?: boolean;
}) {
  const start = new Vector3(...from);
  const way = new Vector3(...to).sub(start);
  const length = way.length();
  const turn = new Quaternion().setFromUnitVectors(UP, way.clone().normalize());
  const count = dotted ? Math.max(2, Math.round(length / 0.18)) : 1;
  const pieces = Array.from({ length: count }, (_, i) =>
    start.clone().addScaledVector(way, (i + 0.5) / count),
  );
  return pieces.map((position, index) => (
    <mesh key={index} position={position} quaternion={turn}>
      <cylinderGeometry args={[radius, radius, dotted ? 0.09 : length, 8]} />
      <meshBasicMaterial color={color} />
    </mesh>
  ));
}
