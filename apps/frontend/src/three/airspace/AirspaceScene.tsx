import type { ThreeEvent } from '@react-three/fiber';
import { DoubleSide } from 'three';
import { COLORS } from '../colors';
import { Aircraft, Label, type Point, Rod } from '../parts';
import { Stage } from '../Stage';
import type { SceneProps } from '../Viewport';
import { type AirspaceClass, CLASSES, type Service, SERVICES } from './model';

const SIZE: Point = [2.2, 2.6, 2.6];
const STEP = 2.6;
const xOf = (index: number) => (index - 3) * STEP;

const FLIGHTS = {
  ifr1: [-0.6, 0.65, -0.7],
  ifr2: [0.6, 0.65, -0.7],
  vfr1: [-0.6, -0.5, 0.7],
  vfr2: [0.6, -0.5, 0.7],
} satisfies Record<string, Point>;

export default function AirspaceScene({
  selected,
  onSelect,
  ...stage
}: SceneProps & { selected: AirspaceClass; onSelect: (airspace: AirspaceClass) => void }) {
  return (
    <Stage {...stage}>
      {CLASSES.map((name, index) => (
        <group key={name} position={[xOf(index), 0, 0]}>
          <Volume name={name} selected={name === selected} onSelect={() => onSelect(name)} />
        </group>
      ))}
    </Stage>
  );
}

const setCursor = ({ nativeEvent: { target } }: ThreeEvent<PointerEvent>, cursor: string) => {
  if (target instanceof HTMLElement) target.style.cursor = cursor;
};

function Volume({
  name,
  selected,
  onSelect,
}: {
  name: AirspaceClass;
  selected: boolean;
  onSelect: () => void;
}) {
  const { ifrIfr, ifrVfr, vfrVfr } = SERVICES[name];
  return (
    <>
      <mesh
        // A drag that ends on a volume turns the scene; it is not a choice.
        onClick={(event) => event.delta < 5 && onSelect()}
        onPointerOver={(event) => setCursor(event, 'pointer')}
        onPointerOut={(event) => setCursor(event, '')}
      >
        <boxGeometry args={SIZE} />
        <meshStandardMaterial
          color={selected ? COLORS.sign : COLORS.blue}
          transparent
          opacity={selected ? 0.16 : 0.3}
          side={DoubleSide}
          depthWrite={false}
        />
      </mesh>
      <Edges color={selected ? COLORS.sign : COLORS.blue} />
      <Label text={name} position={[0, 1.75, 0]} size={selected ? 20 : 15} sign={selected} />
      {selected && (
        <>
          <Flight at={FLIGHTS.ifr1} rules="IFR" />
          <Flight at={FLIGHTS.ifr2} rules="IFR" />
          <Pair from={FLIGHTS.ifr1} to={FLIGHTS.ifr2} service={ifrIfr} />
          {ifrVfr !== 'excluded' && (
            <>
              <Flight at={FLIGHTS.vfr1} rules="VFR" />
              <Flight at={FLIGHTS.vfr2} rules="VFR" />
              <Pair from={FLIGHTS.ifr1} to={FLIGHTS.vfr1} service={ifrVfr} />
              <Pair from={FLIGHTS.ifr2} to={FLIGHTS.vfr2} service={ifrVfr} />
              <Pair from={FLIGHTS.vfr1} to={FLIGHTS.vfr2} service={vfrVfr} />
            </>
          )}
        </>
      )}
    </>
  );
}

function Edges({ color }: { color: string }) {
  const [x, y, z] = SIZE.map((side) => side / 2) as Point;
  const signs = [-1, 1];
  return signs.flatMap((a) =>
    signs.flatMap((b) => [
      <Rod key={`x${a}${b}`} from={[-x, a * y, b * z]} to={[x, a * y, b * z]} color={color} />,
      <Rod key={`y${a}${b}`} from={[a * x, -y, b * z]} to={[a * x, y, b * z]} color={color} />,
      <Rod key={`z${a}${b}`} from={[a * x, b * y, -z]} to={[a * x, b * y, z]} color={color} />,
    ]),
  );
}

function Flight({ at, rules }: { at: Point; rules: 'IFR' | 'VFR' }) {
  return (
    <group position={at}>
      <group scale={0.7}>
        <Aircraft color={rules === 'IFR' ? COLORS.blue : COLORS.white} />
      </group>
      <Label text={rules} position={[0, 0.3, 0]} size={11} />
    </group>
  );
}

function Pair({ from, to, service }: { from: Point; to: Point; service: Service }) {
  if (service === 'none' || service === 'excluded') return null;
  const separated = service === 'separated' || service === 'limited';
  return (
    <Rod
      from={from}
      to={to}
      color={separated ? COLORS.green : COLORS.sign}
      radius={0.03}
      dotted={service !== 'separated'}
    />
  );
}
