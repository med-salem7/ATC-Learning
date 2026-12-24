export type WebGlSupport = 'good' | 'slow' | 'none';

let cached: WebGlSupport | undefined;

function probe(failIfMajorPerformanceCaveat: boolean): boolean {
  const context = document
    .createElement('canvas')
    .getContext('webgl2', { failIfMajorPerformanceCaveat });
  context?.getExtension('WEBGL_lose_context')?.loseContext();
  return context !== null;
}

/** `slow` is software rendering: possible, but only if the student asks for it. */
export function webGlSupport(): WebGlSupport {
  cached ??= probe(true) ? 'good' : probe(false) ? 'slow' : 'none';
  return cached;
}

/** Browsers that support it tell us when the student wants to download less. */
export const savesData = (): boolean =>
  (navigator as { connection?: { saveData?: boolean } }).connection?.saveData === true;
