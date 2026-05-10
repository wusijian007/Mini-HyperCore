# Changelog

All notable changes to Mini HyperCore are documented here.

## v0.1.0-alpha - 2026-05-08

Initial open-source alpha release.

### Added

- TypeScript monorepo with `packages/core`, `apps/node`, and `apps/web`.
- `bigint` fixed-point accounting for USDC, price ticks, and size lots.
- Single-market `BTC-PERP` central limit order book.
- Price-time priority matching with limit orders, market orders, partial fills, and cancellations.
- Ordered bid/ask price indexes for faster best price lookup.
- Perpetual signed position model.
- Initial margin, maintenance margin, equity, free collateral, and liquidation checks.
- Oracle mark price updates.
- Liquidation flow with insurance fund and bad debt accounting.
- Block production, block hash, state root, JSONL block log, and replay.
- Toy replica voting for teaching replicated state machines.
- Fastify HTTP API and WebSocket feed.
- Next.js trading UI.
- Vitest tests for order book, margin, liquidation, and replay behavior.
- Local benchmark runner.
- Chinese project review, structure, and evaluation reports.

### Known Limitations

- Not production ready.
- No real funds.
- No real BFT consensus.
- No networked validator set.
- No EVM, bridge, vault, or custody layer.
- Single main market: `BTC-PERP`.
- Performance is limited by whole-state `structuredClone` on each transaction.

### Verification

Expected pre-release commands:

```bash
npm run typecheck
npm test
npm run build
npm run bench
npm run audit:prod
```
