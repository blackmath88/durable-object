// This models a disposable RpcTarget, not storage or a persistent object name.
export const initHandle = (context) => Object.freeze({ context });
export const callHandle = (handle, payload, method) => handle ? method(handle.context, payload) : null;
