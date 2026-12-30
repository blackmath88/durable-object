// A delivery event advances a particular reader, not a global clock.
export function deliver(copies, reader, published) {
  return copies.map((copy, i) => i === reader ? published : copy);
}
