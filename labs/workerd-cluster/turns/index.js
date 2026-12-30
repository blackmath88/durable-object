import { DurableObject } from "cloudflare:workers";

export class Counter extends DurableObject {
  read() {
    return this.ctx.storage.kv.get("count") ?? 0;
  }

  // The published counter: read and write without a pause.
  increment() {
    const { kv } = this.ctx.storage;
    const before = kv.get("count") ?? 0;
    kv.put("count", before + 1);
    return { before, after: before + 1 };
  }

  // Our variant, not in Cloudflare's example: something outside storage is awaited in between.
  async incrementWithPause() {
    const { kv } = this.ctx.storage;
    const before = kv.get("count") ?? 0;
    await new Promise((resolve) => setTimeout(resolve, 300));
    kv.put("count", before + 1);
    return { before, after: before + 1 };
  }
}

export default {
  async fetch(request, env, ctx) {
    const { pathname, searchParams } = new URL(request.url);
    return Response.json(await ctx.exports.Counter.getByName(pathname)[searchParams.get("do")]());
  },
};
