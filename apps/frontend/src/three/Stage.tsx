import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { type ReactNode, useEffect, useRef } from 'react';
import { PerspectiveCamera, Vector3 } from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { COLORS } from './colors';
import { type Clock, prefersReducedMotion } from './playback';
import type { SceneProps, View } from './Viewport';

const WIDE = 16 / 9;
const FOV = 40;

/** Canvas shared by all scenes. It draws a frame only when something has changed. */
export function Stage({
  view,
  onLost,
  clock,
  children,
}: SceneProps & { clock?: Clock; children: ReactNode }) {
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 2]}
      camera={{ fov: FOV, near: 0.1, far: 150, position: view.position }}
    >
      <color attach="background" args={[COLORS.sky]} />
      <fog attach="fog" args={[COLORS.sky, 26, 62]} />
      <hemisphereLight args={['#ffffff', COLORS.ground, 2]} />
      <directionalLight position={[-6, 12, 8]} intensity={2.2} />
      <ContextWatch onLost={onLost} />
      <Camera view={view} />
      {clock && <Redraw clock={clock} />}
      {children}
    </Canvas>
  );
}

/** Closing a scene loses its context too: only a scene still on the page reports it. */
function ContextWatch({ onLost }: { onLost: () => void }) {
  const gl = useThree((state) => state.gl);
  useEffect(() => {
    const canvas = gl.domElement;
    // It may already be gone: the event would never come.
    if (gl.getContext().isContextLost()) onLost();
    canvas.addEventListener('webglcontextlost', onLost);
    return () => canvas.removeEventListener('webglcontextlost', onLost);
  }, [gl, onLost]);
  return null;
}

function Redraw({ clock }: { clock: Clock }) {
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => clock.subscribe(() => invalidate()), [clock, invalidate]);
  return null;
}

/** Orbit with the pointer, and smooth travel between the views offered as buttons. */
function Camera({ view }: { view: View }) {
  const gl = useThree((state) => state.gl);
  const camera = useThree((state) => state.camera);
  const invalidate = useThree((state) => state.invalidate);
  const controls = useRef<OrbitControls>(null);
  const goal = useRef<View | null>(null);

  useEffect(() => {
    const orbit = new OrbitControls(camera, gl.domElement);
    orbit.enableDamping = true;
    // The wheel must keep scrolling the page. Viewport does the same for a vertical swipe.
    orbit.enableZoom = false;
    orbit.enablePan = false;
    orbit.maxPolarAngle = Math.PI / 2 - 0.05;
    orbit.addEventListener('change', () => invalidate());
    orbit.addEventListener('start', () => {
      goal.current = null;
    });
    controls.current = orbit;
    return () => orbit.dispose();
  }, [camera, gl, invalidate]);

  useEffect(() => {
    const orbit = controls.current;
    if (!orbit) return;
    if (orbit.target.lengthSq() === 0 || prefersReducedMotion()) {
      camera.position.set(...view.position);
      orbit.target.set(...view.target);
    } else {
      goal.current = view;
    }
    invalidate();
  }, [view, camera, invalidate]);

  useFrame(({ camera: moving, size }, delta) => {
    const orbit = controls.current;
    if (!orbit) return;
    // Narrow screens see the same width as wide ones.
    if (moving instanceof PerspectiveCamera) {
      const aspect = size.width / size.height;
      const half = Math.tan((FOV * Math.PI) / 360) * Math.max(1, WIDE / aspect);
      const fov = (Math.atan(half) * 360) / Math.PI;
      if (Math.abs(moving.fov - fov) > 0.01) {
        moving.fov = fov;
        moving.updateProjectionMatrix();
      }
    }
    if (goal.current) {
      const step = 1 - Math.exp(-5 * Math.min(delta, 0.05));
      const position = new Vector3(...goal.current.position);
      moving.position.lerp(position, step);
      orbit.target.lerp(new Vector3(...goal.current.target), step);
      if (moving.position.distanceTo(position) < 0.02) goal.current = null;
      invalidate();
    }
    orbit.update();
  });
  return null;
}
