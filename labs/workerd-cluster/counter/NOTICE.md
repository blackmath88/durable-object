# Upstream counter

`index.js` and `cloudflare.config.json` come from Cloudflare workerd,
commit `33db745f9b9c8c8588521e76fc589ac1b79c62ae`. The JSON is unchanged.
The only Worker changes are the opt-in `x-cluster-lab-probe: read` branch and
its read-only RPC method. All other calls run the original code.
Copyright Cloudflare, Inc. Licensed under Apache License 2.0; see `LICENSE`.
[Pinned example](https://github.com/cloudflare/workerd/tree/33db745f9b9c8c8588521e76fc589ac1b79c62ae/site/docs-site/content/examples/counter).
