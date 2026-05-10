# Mini HyperCore

> English summary: Mini HyperCore is an educational, TypeScript implementation of a HyperCore-like trading state machine chain. It is built for learning order books, margin, liquidations, block replay, and state roots. It is not production ready and must not be used with real funds.

Mini HyperCore 是一个教学型交易状态机链项目。它不是通用公链，而是围绕一个可验证、可重放的交易所内核来学习：

```text
previous state + block transactions -> next state + state root
```

当前版本：`v0.1.0-alpha`

状态：`educational / alpha / not production ready / no real funds`

## What This Project Teaches

这个项目用 TypeScript 从零实现一个 Mini HyperCore-like 系统：

- 固定点整数资金计算，使用 `bigint`，避免 JS `number` 参与资金状态。
- 单市场 `BTC-PERP` 中心限价订单簿。
- 价格优先、时间优先撮合。
- 限价单、市价单、撤单、部分成交、订单剩余入簿。
- 永续合约 signed position 模型，正数为 long，负数为 short。
- 初始保证金、维持保证金、账户权益、可用保证金。
- mark price oracle update。
- 清算、保险基金、坏账记录。
- block production、block hash、state root、replay。
- toy replica voting，用于教学，不是真实 BFT。
- Fastify HTTP API、WebSocket feed、Next.js 交易界面。

## Architecture

```text
Frontend Trading UI
  | orderbook / trades / positions
  v
Fastify API + WebSocket
  | POST /tx
  v
Mempool
  v
MiniCoreNode / Block Producer
  v
State Transition
  |-- OrderBook + Matching Engine
  |-- Margin + Position Engine
  |-- Risk + Liquidation Engine
  v
State Root + Block Hash
  v
JSONL Block Log
  v
Replay / Toy Replicas
```

## Quick Start

Requirements:

- Node.js `>=22`
- npm `>=10`

Install and verify:

```bash
npm install
npm run typecheck
npm test
npm run build
```

Run the local node API:

```bash
npm run dev:node
```

Run the web UI in another terminal:

```bash
npm run dev:web
```

Open:

- API health: [http://127.0.0.1:8787/health](http://127.0.0.1:8787/health)
- Web UI: [http://127.0.0.1:3000](http://127.0.0.1:3000)

Windows PowerShell users can also use `npm.cmd` instead of `npm`.

## Scripts

| Command | Purpose |
|---|---|
| `npm run typecheck` | TypeScript project reference check |
| `npm test` | Run Vitest tests |
| `npm run build` | Build core, node, and web |
| `npm run check` | Run typecheck, tests, and build |
| `npm run scenario` | Run a deterministic demo scenario |
| `npm run bench` | Run local benchmark scenarios |
| `npm run audit:prod` | Audit production dependencies |
| `npm run dev:node` | Start local API and WebSocket service |
| `npm run dev:web` | Start local Next.js UI |

## API Overview

HTTP:

- `GET /health`
- `GET /state`
- `POST /tx`
- `POST /blocks/produce`
- `GET /markets/:market/orderbook`
- `GET /accounts/:address`
- `GET /blocks/:height`

WebSocket:

- `GET /ws`
- Topics: `snapshot`, `blocks`, `orderbook`, `trades`, `account`, `liquidations`, `events`

Example transaction:

```json
{
  "type": "PlaceOrder",
  "id": "order-1",
  "user": "alice",
  "market": "BTC-PERP",
  "side": "BUY",
  "orderType": "LIMIT",
  "price": "100000",
  "size": "0.01"
}
```

API accepts decimal strings at the boundary. Core state stores integer fixed-point values internally.

## Current Benchmark Snapshot

Last recorded local run on Windows, Node.js `v24.13.0`, npm `11.6.2`:

| Benchmark | Result |
|---|---:|
| `resting insert` | 2,000 units in 4,093.56ms, about 489/sec |
| `sweep match` | 2,000 units in 21.57ms, about 92,730/sec |
| `cancel existing` | 2,000 units in 11,757.62ms, about 170/sec |
| `replay` | 4,002 units in 16,058.47ms, about 249/sec |

Interpretation:

- Ordered price indexes make cross-level sweep matching fast for the current teaching scale.
- The next major performance bottleneck is whole-state `structuredClone` per transaction.
- Benchmarks are local development signals, not production claims.

## Documentation

| Document | Description |
|---|---|
| [Project Review](docs/PROJECT_REVIEW_zh-CN.md) | 当前项目业务、产品、功能、逻辑、实现方式复盘 |
| [Project Structure](docs/PROJECT_STRUCTURE_zh-CN.md) | 目录、结构、文件职责说明 |
| [System Evaluation Report](docs/SYSTEM_EVALUATION_REPORT_zh-CN.md) | 当前状态、效率、指标、风险和开源成熟度评估 |
| [API Reference](docs/API_REFERENCE_zh-CN.md) | HTTP、WebSocket、交易格式和 fixed-point 边界 |
| [Development Guide](docs/DEVELOPMENT_GUIDE_zh-CN.md) | 安装、启动、验证、常见问题 |
| [Benchmarks](docs/BENCHMARKS_zh-CN.md) | 压测指标和瓶颈解释 |
| [Open Source Checklist](docs/OPEN_SOURCE_CHECKLIST_zh-CN.md) | 开源前检查表 |
| [Roadmap](ROADMAP.md) | 后续路线图 |
| [Security](SECURITY.md) | 安全边界和漏洞报告 |
| [Disclaimer](DISCLAIMER.md) | 免责声明 |

## Safety Boundary

Mini HyperCore is for education only.

Mini HyperCore 仅用于学习：

- 不处理真实资金。
- 不提供金融建议。
- 不实现生产级 BFT。
- 不实现真实交易所风控。
- 不应直接暴露到公网。
- 不与 Hyperliquid 官方存在隶属关系、合作关系或背书关系。

## References

- [HyperCore Overview](https://hyperliquid.gitbook.io/hyperliquid-docs/hypercore/overview)
- [HyperEVM Docs](https://hyperliquid.gitbook.io/hyperliquid-docs/hyperevm)
- [Hyperliquid Docs](https://hyperliquid.gitbook.io/hyperliquid-docs)

## License

MIT. See [LICENSE](LICENSE).
