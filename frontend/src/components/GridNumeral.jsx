// Figures built cell by cell on the construction grid: the NEXUS signature.
// Each glyph is a 5x7 cell matrix; outer corners are cut on the diagonal.
const GLYPHS = {
  0: ["11111", "10001", "10001", "10001", "10001", "10001", "11111"],
  1: ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  2: ["11111", "00001", "00001", "11111", "10000", "10000", "11111"],
  3: ["11111", "00001", "00001", "01111", "00001", "00001", "11111"],
  4: ["10001", "10001", "10001", "11111", "00001", "00001", "00001"],
  5: ["11111", "10000", "10000", "11111", "00001", "00001", "11111"],
  6: ["11111", "10000", "10000", "11111", "10001", "10001", "11111"],
  7: ["11111", "00001", "00001", "00010", "00100", "00100", "00100"],
  8: ["11111", "10001", "10001", "11111", "10001", "10001", "11111"],
  9: ["11111", "10001", "10001", "11111", "00001", "00001", "11111"],
  ".": ["0", "0", "0", "0", "0", "0", "1"],
  "-": ["000", "000", "000", "111", "000", "000", "000"],
  $: ["00100", "11111", "10100", "11111", "00101", "11111", "00100"],
};

const ROWS = 7;
const CUT = 0.34;

function cellPath(glyph, row, col, x) {
  const on = (r, c) => glyph[r]?.[c] === "1";
  const up = on(row - 1, col);
  const down = on(row + 1, col);
  const left = on(row, col - 1);
  const right = on(row, col + 1);
  const x0 = x + col;
  const y0 = row;
  const x1 = x0 + 1;
  const y1 = y0 + 1;
  const points = [];
  if (!up && !left) points.push([x0, y0 + CUT], [x0 + CUT, y0]); else points.push([x0, y0]);
  if (!up && !right) points.push([x1 - CUT, y0], [x1, y0 + CUT]); else points.push([x1, y0]);
  if (!down && !right) points.push([x1, y1 - CUT], [x1 - CUT, y1]); else points.push([x1, y1]);
  if (!down && !left) points.push([x0 + CUT, y1], [x0, y1 - CUT]); else points.push([x0, y1]);
  return `M${points.map((point) => point.join(" ")).join("L")}Z`;
}

function GridNumeral({ value, label, className = "" }) {
  const text = String(value);
  const cells = [];
  let x = 0;
  for (const character of text) {
    const glyph = GLYPHS[character];
    if (!glyph) { x += 2; continue; }
    const width = glyph[0].length;
    for (let row = 0; row < ROWS; row += 1) {
      for (let col = 0; col < width; col += 1) {
        if (glyph[row][col] === "1") cells.push({ d: cellPath(glyph, row, col, x), order: x + col + row });
      }
    }
    x += width + 1;
  }
  const totalWidth = Math.max(x - 1, 1);
  return (
    <svg
      className={className ? `grid-numeral ${className}` : "grid-numeral"}
      viewBox={`0 0 ${totalWidth} ${ROWS}`}
      style={{ aspectRatio: `${totalWidth} / ${ROWS}` }}
      role="img"
      aria-label={label || text}
      key={text}
    >
      {cells.map((cell, index) => (
        <path key={index} d={cell.d} style={{ "--order": cell.order }} />
      ))}
    </svg>
  );
}

export default GridNumeral;
