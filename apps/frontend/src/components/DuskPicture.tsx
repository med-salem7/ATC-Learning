import large from '../assets/dusk-2400.webp';
import small from '../assets/dusk-1200.webp';

/** Rendered with Blender: media/blender/hero.py. Decorative, so it has no description. */
export function DuskPicture({ className, sizes }: { className: string; sizes: string }) {
  return (
    <img
      src={large}
      srcSet={`${small} 1200w, ${large} 2400w`}
      sizes={sizes}
      width={2400}
      height={1200}
      alt=""
      className={`object-cover ${className}`}
    />
  );
}
