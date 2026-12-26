// Legacy import compatibility. All API implementations live in ultratechApi.js.
// Keeping this shim prevents older feature modules from loading a stale stub.
export * from './ultratechApi.js';
