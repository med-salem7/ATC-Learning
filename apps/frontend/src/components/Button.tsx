import type { ButtonHTMLAttributes } from 'react';
import { Link, type LinkProps } from 'react-router';

const BASE =
  'inline-flex min-h-11 items-center justify-center rounded-md px-5 py-2 text-center font-semibold transition-colors disabled:opacity-60';
const VARIANTS = {
  primary: `${BASE} bg-aviation-600 text-white hover:bg-aviation-700`,
  secondary: `${BASE} border border-navy-500 bg-white text-navy-900 hover:border-aviation-600 hover:bg-aviation-50`,
  danger: `${BASE} bg-red-700 text-white hover:bg-red-800`,
  /** On dark pictures, beside `sign`. */
  outline: `${BASE} border border-white bg-navy-950/60 text-white hover:bg-navy-700`,
  sign: `${BASE} bg-sign text-navy-950 hover:bg-white`,
};
type Variant = keyof typeof VARIANTS;

export function Button({
  variant = 'primary',
  className = '',
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return <button type={type} className={`${VARIANTS[variant]} ${className}`} {...props} />;
}

export function ButtonLink({
  variant = 'primary',
  className = '',
  ...props
}: LinkProps & { variant?: Variant; className?: string }) {
  return <Link className={`${VARIANTS[variant]} ${className}`} {...props} />;
}
