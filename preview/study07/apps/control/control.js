// Delivery is explicit and reader-specific, even when the office published once.
export function receive(copies, reader, version) {
  return copies.map((old, i) => i === reader ? version : old);
}

export const lagging = (copies, version) => copies.findIndex((copy) => copy !== version);
