import { useEffect, useRef, useState } from 'react';
import { useSaveProgress } from './queries';

const SAVE_DELAY = 1_500;

export const sectionId = (position: number) => `section-${position}`;

/** Follows the section being read and saves it once the student has stayed there a moment. */
export function useReadingProgress(slug: string, positions: number[]): number | undefined {
  const [current, setCurrent] = useState(positions[0]);
  const { mutate } = useSaveProgress(slug);
  const furthest = useRef(0);
  const key = positions.join();

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) {
          if (isIntersecting) setCurrent(Number(target.id.replace('section-', '')));
        }
      },
      // A section counts once it crosses the upper part of the screen.
      { rootMargin: '-25% 0px -65% 0px' },
    );
    for (const position of key.split(',')) {
      const element = document.getElementById(sectionId(Number(position)));
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, [key]);

  useEffect(() => {
    if (current === undefined) return;
    const timer = setTimeout(() => {
      const order = key.split(',').map(Number);
      furthest.current = Math.max(furthest.current, order.indexOf(current) + 1);
      mutate({
        sectionPosition: current,
        percentRead: Math.round((furthest.current / order.length) * 100),
      });
    }, SAVE_DELAY);
    return () => clearTimeout(timer);
  }, [current, key, mutate]);

  return current;
}
