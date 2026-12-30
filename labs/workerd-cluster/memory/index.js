import { DurableObject } from "cloudflare:workers";
export class Counter extends DurableObject {
  field = 0;
  born = crypto.randomUUID().slice(0, 4);
  increment() {
    const { kv } = this.ctx.storage;
    const saved = (kv.get("count") ?? 0) + 1;
    kv.put("count", saved);
    return { saved, field: ++this.field, instance: this.born };
  }
}
export default {
  async fetch(request, env, ctx) {
    const path = new URL(request.url).pathname;
    return Response.json({ path, ...(await ctx.exports.Counter.getByName(path).increment()) });
  },
};
