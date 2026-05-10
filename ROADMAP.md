# Roadmap / 路线图

> English summary: The roadmap keeps Mini HyperCore focused on learning. The priority is correctness, replayability, documentation, and safe local demos before larger features.

## P0 - Open Source Readiness

- MIT license.
- Bilingual README, contributing guide, security policy, and disclaimer.
- GitHub Actions CI.
- Issue and PR templates.
- Dependabot configuration.
- Production dependency audit with no critical/high findings.

## P1 - Teaching Quality

- More scenario tests for order life cycle, margin, liquidation, and replay.
- More API examples and troubleshooting docs.
- Benchmark report updates after major performance changes.
- UI improvements for open orders, fills, and account risk.

## P2 - State Machine Performance

- Replace whole-state `structuredClone` with scoped mutation journal or copy-on-write state updates.
- Split root calculation into account, book, market, and risk roots.
- Add more replay and determinism benchmarks.
- Add stress tests for large order books and many accounts.

## P3 - Advanced Learning Modules

- Add `ETH-PERP`.
- Add spot order book in a separate teaching module.
- Add networked replica process demo.
- Add more explicit toy BFT phases.
- Add funding settlement as a system transaction.

## Non-goals / 非目标

- Real funds.
- Production exchange deployment.
- Mainnet validator network.
- Custody, bridge, or EVM production integration.
- Claims of production-grade BFT or financial safety.
