// Trusted fixture interpreter, not a sandbox for running submitted JavaScript.
// The cartridge receives one settings accessor, not the table or a name lookup.
export function dispatch(program, allowance, readOwn) {
  const notes = [];
  for (const [i, op] of program.entries()) {
    if (i >= allowance) return { stopped: true, notes: [] };
    if (op === "note") notes.push(readOwn().pitch);
  }
  return { stopped: false, notes };
}

export function inside(points, width, height) {
  return Array.isArray(points) && points.length >= 2 && points.every(([x, y]) =>
    Number.isFinite(x) && Number.isFinite(y) && x >= 2 && x <= width - 2 && y >= 0 && y <= height
  );
}
