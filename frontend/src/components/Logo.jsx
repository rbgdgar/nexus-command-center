// NEXUS mark: a cut-corner N on a rounded navy tile, over the amber sign-off line.
function Logo({ size = 28 }) {
  return (
    <span className="logo" aria-hidden="true">
      <svg viewBox="0 0 28 28" width={size} height={size}>
        <rect width="28" height="28" rx="6" fill="var(--color-primary)" />
        <path d="M6 22V7.500L7.500 6H10.500L18 15V6h4v14.500L20.500 22H17.500L10 13v9Z" fill="var(--color-on-primary)" transform="translate(0 -1)" />
        <rect x="6" y="22.200" width="16" height="1.500" fill="var(--color-accent)" />
      </svg>
    </span>
  );
}

export default Logo;
