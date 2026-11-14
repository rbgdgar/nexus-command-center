// NEXUS mark: an N built on the construction grid, outer corners cut on the diagonal.
function Logo({ size = 28 }) {
  return (
    <span className="logo" aria-hidden="true">
      <svg viewBox="0 0 28 28" width={size} height={size}>
        <rect width="28" height="28" fill="var(--blue)" />
        <path d="M6 22V7.500L7.500 6H10.500L18 15V6h4v14.500L20.500 22H17.500L10 13v9Z" fill="#fff" />
      </svg>
    </span>
  );
}

export default Logo;
