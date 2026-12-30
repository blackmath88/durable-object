import { DurableObject } from "cloudflare:workers";

export class Counter extends DurableObject {
  // Lab-only read path; normal requests keep the upstream increment behavior.
  readCount() {
    return this.ctx.storage.kv.get("count") ?? 0;
  }

  increment() {
    const { kv } = this.ctx.storage;
    const count = (kv.get("count") ?? 0) + 1;
    kv.put("count", count);
    return count;
  }
}

export default {
  async fetch(request, env, ctx) {
    const path = new URL(request.url).pathname;
    const counter = ctx.exports.Counter.getByName(path);
    if (request.headers.get("x-cluster-lab-probe") === "read") {
      return Response.json({ path, count: await counter.readCount() });
    }
    return Response.json({ path, count: await counter.increment() });
  },
};
