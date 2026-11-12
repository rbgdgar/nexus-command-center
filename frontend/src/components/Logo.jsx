import { useId } from "react";

// NEXUS mark: a gradient tile with a geometric N whose diagonal is the bright stroke.
function Logo({ size = 30 }) {
  const id = useId();
  return (
    <span className="logo" aria-hidden="true">
      <svg viewBox="0 0 32 32" width={size} height={size}>
        <defs>
          <linearGradient id={`${id}-tile`} x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
            <stop offset="0" stopColor="#7c6cff" />
            <stop offset="1" stopColor="#4338ca" />
          </linearGradient>
        </defs>
        <rect width="32" height="32" rx="8" fill={`url(#${id}-tile)`} />
        <rect x="0.5" y="0.5" width="31" height="31" rx="7.5" fill="none" stroke="#ffffff" strokeOpacity="0.18" />
        <path d="M10 22V10l12 12V10" fill="none" stroke="#ffffff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

export default Logo;
