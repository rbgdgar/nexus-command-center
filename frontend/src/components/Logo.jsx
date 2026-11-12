// NEXUS mark: an index card with its catalog head rule, punch hole, and the N.
function Logo({ size = 32 }) {
  return (
    <span className="logo" aria-hidden="true">
      <svg viewBox="0 0 32 32" width={size} height={size}>
        <rect className="logo-card" x="1" y="4" width="30" height="24" rx="3" />
        <path className="logo-rule" d="M1 10.5h30" />
        <path className="logo-n" d="M10 23V14h2.4l5.2 6.2V14H20v9h-2.3L12.4 16.8V23z" />
        <circle className="logo-hole" cx="16" cy="26" r="1" />
      </svg>
    </span>
  );
}

export default Logo;
