// The fence, copy and publication are distinct steps; a stale route is not permission to write.
export function handoff(s, action, to) {
  if (action === "close" && s.writer === s.owner && to !== s.owner) {
    s.writer = null;
    s.move = { from: s.owner, to, copy: null };
    return true;
  }
  if (action === "copy" && s.move && s.move.copy === null) {
    s.move.copy = [...s.data];
    return true;
  }
  if (action === "publish" && s.move?.copy != null) {
    s.forwards[s.move.from] = s.move.to;
    delete s.forwards[s.move.to];
    s.owner = s.move.to;
    s.data = s.move.copy;
    s.writer = s.owner;
    s.move = null;
    return true;
  }
  return false;
}

export function placement(owner, data) {
  return { owner, writer: owner, data: [...data], forwards: {}, move: null };
}
