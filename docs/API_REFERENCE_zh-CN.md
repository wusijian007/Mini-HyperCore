# Mini HyperCore API Reference

> English summary: This document describes the local HTTP and WebSocket API for the educational Mini HyperCore node. API inputs use decimal strings, while core state uses bigint fixed-point units.

本文档说明 Mini HyperCore 本地节点 API。当前 API 面向教学 demo，不是生产交易接口。

默认地址：

```text
http://127.0.0.1:8787
```

## 1. Fixed-point 边界

API 边界接受十进制字符串，例如：

```json
{
  "price": "100000.25",
  "size": "0.01",
  "amount": "1000"
}
```

core 内部会转换成整数定点数：

| 字段 | API 输入 | core 内部 |
|---|---|---|
| USDC | `amount` decimal string | `usdcUnits: bigint` |
| Price | `price` / `markPrice` decimal string | `priceTicks: bigint` |
| Size | `size` decimal string | `sizeLots: bigint` |

当前 scale：

```text
1 unit = 1_000_000 internal units
```

资金、价格、数量相关状态不应使用 JS `number` 做核心计算。

## 2. HTTP Endpoints

### GET `/health`

返回节点健康状态。

Example:

```bash
curl http://127.0.0.1:8787/health
```

Response:

```json
{
  "ok": true,
  "height": 2,
  "blockHash": "..."
}
```

### GET `/state`

返回当前公开状态快照。BigInt 会序列化成字符串。

```bash
curl http://127.0.0.1:8787/state
```

### POST `/tx`

提交交易。节点会将交易放入 mempool，然后立刻产出一个本地 block。

支持交易类型：

- `Deposit`
- `OraclePriceUpdate`
- `PlaceOrder`
- `CancelOrder`
- `LiquidateAccount`

#### Deposit

```json
{
  "type": "Deposit",
  "id": "tx-deposit-alice-1",
  "user": "alice",
  "amount": "10000"
}
```

#### OraclePriceUpdate

```json
{
  "type": "OraclePriceUpdate",
  "id": "tx-oracle-1",
  "market": "BTC-PERP",
  "markPrice": "100000"
}
```

#### PlaceOrder

Limit order:

```json
{
  "type": "PlaceOrder",
  "id": "tx-place-1",
  "user": "alice",
  "market": "BTC-PERP",
  "side": "BUY",
  "orderType": "LIMIT",
  "price": "100000",
  "size": "0.01"
}
```

Market order:

```json
{
  "type": "PlaceOrder",
  "id": "tx-market-1",
  "user": "alice",
  "market": "BTC-PERP",
  "side": "BUY",
  "orderType": "MARKET",
  "size": "0.01"
}
```

说明：

- `side` 只能是 `BUY` 或 `SELL`。
- `orderType` 只能是 `LIMIT` 或 `MARKET`。
- `MARKET` 不需要 `price`。
- 撮合产生的 `TradeExecuted` 是内部事件，不是用户提交的 `Match` 交易。

#### CancelOrder

```json
{
  "type": "CancelOrder",
  "id": "tx-cancel-1",
  "user": "alice",
  "market": "BTC-PERP",
  "orderId": "tx-place-1"
}
```

#### LiquidateAccount

```json
{
  "type": "LiquidateAccount",
  "id": "tx-liq-1",
  "liquidator": "keeper-1",
  "target": "alice"
}
```

### POST `/blocks/produce`

手动产块。当前节点通常在 `POST /tx` 后立即产块，此接口主要用于教学和调试。

```bash
curl -X POST http://127.0.0.1:8787/blocks/produce
```

### GET `/markets/:market/orderbook`

查询订单簿快照。

```bash
curl http://127.0.0.1:8787/markets/BTC-PERP/orderbook
```

返回前 20 档 bids / asks。

### GET `/accounts/:address`

查询账户和风险状态。

```bash
curl http://127.0.0.1:8787/accounts/alice
```

返回：

- `account`
- `risk`
- `equity`
- `freeCollateral`
- `maintenanceMargin`
- `isLiquidatable`

### GET `/blocks/:height`

按高度查询 block。

```bash
curl http://127.0.0.1:8787/blocks/1
```

## 3. WebSocket

连接：

```text
ws://127.0.0.1:8787/ws
```

连接后会先收到：

```json
{
  "topic": "snapshot",
  "height": 2,
  "orderbook": {},
  "recentBlocks": []
}
```

后续 topics：

| Topic | 说明 |
|---|---|
| `blocks` | 新 block |
| `orderbook` | 订单簿快照更新 |
| `trades` | 成交事件 |
| `account` | 账户相关事件 |
| `liquidations` | 清算事件 |
| `events` | 其他事件 |

## 4. Error Handling

无效交易会返回 `400`：

```json
{
  "error": "side must be BUY or SELL"
}
```

状态转换层也可能产生 `TxRejected` 事件，例如保证金不足、订单不存在、账户不可清算等。

## 5. 兼容性承诺

`v0.1.0-alpha` 不承诺稳定 API。开源阶段会尽量保持：

- HTTP path 稳定。
- 交易类型稳定。
- block 字段稳定。
- stateRoot replay 逻辑可验证。

任何影响 replay 或 block 格式的改动都必须在 changelog 中说明。
