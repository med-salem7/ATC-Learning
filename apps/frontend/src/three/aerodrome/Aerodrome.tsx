import { COLORS } from '../colors';
import { Label } from '../parts';
import { HOLDING_Z, POINTS, RUNWAY_HALF, TAXIWAY_Z, TOWER } from './model';

function Slab({
  size,
  at,
  color,
  height = 0,
}: {
  size: [number, number];
  at: [number, number];
  color: string;
  height?: number;
}) {
  return (
    <mesh rotation-x={-Math.PI / 2} position={[at[0], height, at[1]]}>
      <planeGeometry args={size} />
      <meshStandardMaterial color={color} />
    </mesh>
  );
}

const range = (from: number, to: number, step: number) =>
  Array.from({ length: Math.floor((to - from) / step) + 1 }, (_, i) => from + i * step);

/** Runway, taxiways, apron and tower. Boxes and planes only: nothing to download. */
export function Aerodrome({
  inTower = false,
  labels = true,
  apron,
}: {
  inTower?: boolean;
  labels?: boolean;
  apron: string;
}) {
  const [towerX, towerZ] = TOWER;
  return (
    <>
      <Slab size={[200, 200]} at={[0, 0]} color={COLORS.ground} height={-0.06} />
      <Slab size={[RUNWAY_HALF * 2, 1.4]} at={[0, 0]} color={COLORS.runway} height={-0.02} />
      <Slab size={[18.6, 0.6]} at={[0, TAXIWAY_Z]} color={COLORS.taxiway} height={-0.04} />
      {Object.entries(POINTS).map(([name, x]) => (
        <group key={name}>
          <Slab size={[0.6, 2.5]} at={[x, 1.95]} color={COLORS.taxiway} height={-0.035} />
          {[0, 0.12].map((offset) => (
            <Slab
              key={offset}
              size={[0.6, 0.05]}
              at={[x, HOLDING_Z + offset]}
              color={COLORS.sign}
              height={-0.01}
            />
          ))}
          {labels && (
            <Label text={name} position={[x + 0.8, 0.35, HOLDING_Z + 0.4]} sign size={12} />
          )}
        </group>
      ))}
      <Slab size={[7, 2.4]} at={[0, 5]} color={COLORS.apron} height={-0.045} />
      <Slab size={[0.6, 1]} at={[1.5, 3.6]} color={COLORS.taxiway} height={-0.035} />
      {labels && <Label text={apron} position={[-1.5, 0.3, 5.4]} size={11} />}

      {/* Centre line, thresholds and edge lights */}
      {range(-7.5, 7.5, 1).map((x) => (
        <Slab key={x} size={[0.5, 0.05]} at={[x, 0]} color={COLORS.white} height={-0.01} />
      ))}
      {[-1, 1].flatMap((end) =>
        range(-0.5, 0.5, 0.2).map((z) => (
          <Slab
            key={`${end}${z}`}
            size={[0.7, 0.09]}
            at={[end * 9.5, z]}
            color={COLORS.white}
            height={-0.01}
          />
        )),
      )}
      {range(-10, 10, 1).flatMap((x) =>
        [-0.78, 0.78].map((z) => (
          <mesh key={`${x}${z}`} position={[x, 0.02, z]}>
            <boxGeometry args={[0.06, 0.06, 0.06]} />
            <meshBasicMaterial color={COLORS.white} />
          </mesh>
        )),
      )}
      {labels && <Label text="09" position={[-10.6, 0.3, 0]} size={12} />}
      {labels && <Label text="27" position={[10.6, 0.3, 0]} size={12} />}

      {/* From inside the tower, its walls would hide the view. */}
      {!inTower && (
        <group position={[towerX, 0, towerZ]}>
          <mesh position={[0, 0.9, 0]}>
            <cylinderGeometry args={[0.28, 0.38, 1.8, 16]} />
            <meshStandardMaterial color={COLORS.white} />
          </mesh>
          <mesh position={[0, 2.05, 0]}>
            <cylinderGeometry args={[0.75, 0.55, 0.5, 8]} />
            <meshStandardMaterial color={COLORS.blue} roughness={0.2} />
          </mesh>
          <mesh position={[0, 2.37, 0]}>
            <cylinderGeometry args={[0.8, 0.8, 0.12, 8]} />
            <meshStandardMaterial color={COLORS.white} />
          </mesh>
          <mesh position={[0, 0.3, 0.9]}>
            <boxGeometry args={[2.6, 0.6, 1.2]} />
            <meshStandardMaterial color={COLORS.grey} />
          </mesh>
          {labels && <Label text="TWR" position={[0, 2.8, 0]} size={12} />}
        </group>
      )}
    </>
  );
}
