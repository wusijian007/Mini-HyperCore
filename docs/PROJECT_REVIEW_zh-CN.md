# Mini HyperCore 项目复盘与总结

更新时间：2026-05-08  
项目路径：`D:\paper\Mini-HyperCore`

## 1. 项目一句话定位

Mini HyperCore 是一个用于学习“链上订单簿 + 保证金交易状态机”的教学项目。

它不是一条通用公链，也不是生产级交易所，而是一个聚焦交易核心逻辑的 Mini HyperCore-like 系统：

```text
账户系统
+ 保证金系统
+ BTC-PERP 中心限价订单簿
+ 撮合引擎
+ 清算引擎
+ 区块打包
+ 状态根
+ replay 验证
+ toy BFT 复制状态机
+ API / WebSocket / 前端交易界面
```

项目的核心学习目标是理解：

```text
上一状态 + 一批交易 = 下一状态 + 状态根
```

也就是：

```text
State[n+1] = apply(Block[n], State[n])
```

这正是“金融状态机链”的关键思维。

## 2. 业务视角：这个系统在模拟什么

Mini HyperCore 模拟的是一个简化版链上永续合约交易系统。

用户可以：

- 存入 mock USDC。
- 在 `BTC-PERP` 市场挂限价单或市价单。
- 与订单簿中的对手方成交。
- 形成多头或空头仓位。
- 随 mark price 变化产生未实现盈亏。
- 在保证金不足时被清算。
- 通过区块和状态根验证所有状态变化。

从业务上看，它不是“转账链”，而是“交易风险状态链”。订单不是资产转移，订单表达的是：

```text
用户愿意在某个价格承担某种仓位风险。
```

成交后，系统真正更新的是：

- 仓位方向。
- 仓位大小。
- 入场均价。
- 已实现盈亏。
- 未实现盈亏。
- 保证金占用。
- 账户 equity。
- 清算风险。

## 3. 产品视角：当前前端体验

当前前端是一个小型交易终端，运行在：

```text
http://127.0.0.1:3000
```

主要区域包括：

- 顶部：当前 block height。
- 左侧：`BTC-PERP` Order Book。
- 中间：下单面板。
- 右侧：账户风险面板。
- 底部：仓位列表与成交记录。

前端可以完成的核心 demo 流程：

```text
选择用户 alice / bob / carol
↓
提交 BUY / SELL 订单
↓
订单进入 API
↓
节点立即打包一个 block
↓
状态机执行撮合
↓
WebSocket / refresh 更新前端
↓
订单簿、仓位、风险面板变化
```

一个容易误解的点：

```text
如果订单立刻成交，它不会留在 Order Book 里。
```

Order Book 只显示尚未成交、仍然挂在簿上的剩余订单。例如：

- `BUY @ 100100` 如果正好吃到卖一，会变成成交和仓位。
- `BUY @ 99700` 如果低于卖一，才会作为 bid 留在订单簿中。

## 4. 功能完成情况

### 4.1 已完成

- TypeScript monorepo 项目骨架。
- `packages/core` 核心状态机。
- `apps/node` Fastify API + WebSocket 节点服务。
- `apps/web` Next.js 前端界面。
- 定点数金额体系，使用 `bigint`。
- BTC-PERP 单市场。
- 限价单、市价单、撤单。
- 价格优先、时间优先撮合。
- 多空 signed position 模型。
- 开仓、加仓、减仓、平仓、反手。
- 已实现 / 未实现 PnL。
- initial margin、maintenance margin。
- mark price oracle update。
- 清算引擎、保险基金、坏账记录。
- block producer。
- state root。
- block hash。
- replay 验证。
- toy BFT 三节点复制状态机。
- JSONL block store。
- WebSocket 行情/状态推送。
- CORS 支持。
- 订单簿有序价格索引优化。
- 单元测试与 benchmark。

### 4.2 明确未做

这些是刻意不做，而不是遗漏：

- 真实资金。
- 私钥签名。
- EVM。
- 跨链桥。
- 真实多节点网络。
- 生产级 BFT。
- MEV 防护。
- funding rate。
- 多市场风控。
- 真实 oracle。
- 高性能撮合存储引擎。
- 生产级数据库。

当前系统是教学版，不应直接用于真实交易。

## 5. 核心业务逻辑

### 5.1 账户模型

账户状态位于 `packages/core/src/types.ts`。

核心字段：

```ts
Account {
  address
  balance
  positions
}
```

`balance` 表示已实现 USDC 余额。未实现盈亏不直接写进 balance，而是通过 mark price 实时计算。

账户 equity：

```text
equity = balance + unrealizedPnl
```

可用保证金：

```text
freeCollateral = equity - initialMargin - openOrderInitialMargin
```

### 5.2 订单模型

订单核心字段：

```ts
Order {
  id
  user
  market
  side
  priceTicks
  sizeLots
  remainingLots
  orderType
  timestamp
  sequence
}
```

设计重点：

- `priceTicks` 为整数定点价格。
- `sizeLots` 为整数定点数量。
- `remainingLots` 支持部分成交。
- `sequence` 用于同价 FIFO。

### 5.3 订单簿模型

当前订单簿结构：

```ts
OrderBook {
  market
  bids
  asks
  orders
  bidPriceIndex
  askPriceIndex
}
```

其中：

- `bids` / `asks` 保存每个价格档下的订单队列。
- `orders` 保存订单详情。
- `bidPriceIndex` 保存从高到低排列的买价。
- `askPriceIndex` 保存从低到高排列的卖价。

优化前，找 best bid / best ask 需要：

```text
Object.keys(levels) -> map(BigInt) -> min/max
```

优化后：

```text
best bid = bidPriceIndex[0]
best ask = askPriceIndex[0]
```

这让跨多价格档撮合明显变快。

### 5.4 撮合逻辑

撮合入口位于 `packages/core/src/engine.ts`。

限价买单撮合规则：

```text
如果买入价格 >= 当前最低卖价
则可以成交
```

限价卖单撮合规则：

```text
如果卖出价格 <= 当前最高买价
则可以成交
```

成交价格采用 maker order 的挂单价格。

撮合结果会生成事件：

```text
OrderAccepted
TradeExecuted
OrderRested
OrderExpired
```

重要设计：`Match` 不是用户交易类型。撮合是 `PlaceOrder` 执行时产生的内部状态转换。

### 5.5 仓位逻辑

仓位逻辑位于 `packages/core/src/positions.ts`。

项目使用 signed position：

```text
sizeLots > 0 表示 long
sizeLots < 0 表示 short
sizeLots = 0 表示无仓位
```

这比单独维护 `LONG | SHORT` 更适合状态机：

- 加多：正数变大。
- 减多：正数变小。
- 平多：正数归零。
- 反手：正数跨过 0 变负数。
- 开空：负数变小。

PnL 计算：

```text
long PnL  = (markPrice - entryPrice) * size
short PnL = (entryPrice - markPrice) * size
```

### 5.6 风控与清算

风控逻辑位于 `packages/core/src/risk.ts`。

清算逻辑位于 `packages/core/src/engine.ts` 的 `applyLiquidation()`。

最小清算规则：

```text
equity < maintenanceMargin
```

触发后：

```text
取消目标账户所有挂单
↓
按 mark price 关闭全部仓位
↓
扣 liquidation penalty
↓
penalty 进入 insuranceFund
↓
如果余额为负，记录 badDebt
```

这是教学版清算，没有做真实撮合平仓、阶梯保证金、ADL 或 keeper 激励。

## 6. 链化逻辑

### 6.1 交易类型

当前支持：

```ts
Deposit
OraclePriceUpdate
PlaceOrder
CancelOrder
LiquidateAccount
```

交易定义位于 `packages/core/src/types.ts`。

### 6.2 区块结构

区块字段：

```ts
Block {
  height
  prevHash
  timestamp
  proposer
  txs
  events
  stateRoot
  blockHash
}
```

区块生产逻辑位于 `packages/core/src/blocks.ts`。

### 6.3 State Root

状态根通过 canonical serialization + SHA-256 计算。

实现位于：

- `packages/core/src/canonical.ts`
- `packages/core/src/state.ts`

当前状态根包含：

- chainId。
- accounts。
- markets。
- books 的核心数据。
- insuranceFund。
- badDebt。
- nextOrderSequence。
- nextTradeSequence。

状态根刻意排除了订单簿派生索引：

```text
bidPriceIndex / askPriceIndex 不进入 stateRoot
```

原因是它们是可重建缓存，不是业务真相。业务真相仍然是：

```text
bids / asks / orders
```

这样可以保持 replay 语义清晰，也避免内部性能索引污染链上状态承诺。

### 6.4 Replay

Replay 逻辑：

```text
genesis state
↓
block 1 txs
↓
block 2 txs
↓
...
↓
最终 stateRoot
```

每个节点只要拿到同样的 block log，就应该计算出相同的 state root。

## 7. 节点、API 与前端

### 7.1 Node 服务

节点服务位于：

```text
apps/node/src/server.ts
```

运行端口：

```text
http://127.0.0.1:8787
```

主要 API：

```text
POST /tx
POST /blocks/produce
GET  /markets/:market/orderbook
GET  /accounts/:address
GET  /blocks/:height
GET  /state
GET  /health
GET  /ws
```

当前节点策略：

```text
收到 tx
↓
放入 mempool
↓
立即 produce block
↓
append 到 JSONL block store
↓
广播 WebSocket
```

### 7.2 数据持久化

当前使用 JSONL block store：

```text
apps/node/data/blocks.jsonl
```

它保存的是 block log，而不是数据库投影。

这是有意设计：

```text
block log 是真相
数据库 / 前端 / WebSocket 都只是投影
```

### 7.3 WebSocket

WebSocket 路径：

```text
ws://127.0.0.1:8787/ws
```

推送 topic：

```text
snapshot
blocks
orderbook
trades
liquidations
account
events
```

### 7.4 前端

前端位于：

```text
apps/web/app/page.tsx
```

预览服务：

```text
apps/web/serve-preview.cjs
```

页面访问：

```text
http://127.0.0.1:3000
```

前端默认 API：

```ts
http://127.0.0.1:8787
```

曾经遇到的问题：

- 页面在 `3000`。
- API 在 `8787`。
- 浏览器 fetch 需要 CORS。

当前已在 Node 服务中加入 CORS 和 OPTIONS preflight 支持。

## 8. 技术栈

### 8.1 Monorepo

```text
packages/core  核心状态机
apps/node      API / WebSocket / block store
apps/web       Next.js 前端
```

### 8.2 核心技术

- TypeScript。
- Node.js。
- Fastify。
- `@fastify/websocket`。
- Next.js。
- React。
- Vitest。
- fast-check。
- tsx。
- SHA-256。
- BigInt 定点数。

### 8.3 金额系统

项目禁止用 JS `number` 做资金核心计算。

使用：

```text
priceTicks
sizeLots
usdcUnits
```

统一 scale：

```ts
1_000_000n
```

好处：

- 避免浮点误差。
- replay 更稳定。
- stateRoot 更确定。

## 9. 当前性能与瓶颈

最近一次 benchmark：

```text
resting insert: 2000 units in 5026.88ms (398/sec)
sweep match: 2000 units in 35.07ms (57029/sec)
cancel existing: 2000 units in 21529.94ms (93/sec)
replay: 4002 units in 27978.54ms (143/sec)
```

结论：

- 跨多档成交已经通过 `bidPriceIndex` / `askPriceIndex` 得到明显优化。
- 现在最大的瓶颈不是找 best price。
- 当前瓶颈主要转移到每笔交易执行时的 `structuredClone(state)`。
- `cancel existing` 和 `replay` 慢，是因为每笔 tx 都复制大状态。

下一步性能优化方向：

```text
block 内批量执行
或
状态 journal / rollback
```

也就是：

```text
不要每笔 tx clone 整个 state
而是在 block 执行层做一次工作状态
失败 tx 用局部变更回滚
```

## 10. 测试覆盖

测试位于：

```text
packages/core/src/*.test.ts
```

当前覆盖：

- 价格优先。
- 时间优先。
- 撤单。
- partial fill。
- best price index 移动。
- legacy order book index 重建。
- stateRoot 排除派生索引。
- 开仓、平仓、反手。
- realized / unrealized PnL。
- 清算。
- replay。
- toy BFT 三节点状态一致。
- fast-check 生成式确定性测试。

验证命令：

```bash
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
npm.cmd run bench
```

## 11. 与 Hyperliquid / HyperCore 的关系

这个项目是学习版，并不是 Hyperliquid 实现。

它参考的核心思想包括：

- HyperCore 包含 margin 和 matching engine state。
- HyperCore 不依赖链下订单簿。
- 交易顺序通过共识获得一致性。
- HyperCore 和 HyperEVM 属于同一条 Hyperliquid blockchain 的两个关键部分。
- WebSocket 用于实时数据流。
- Exchange endpoint 用于提交订单、撤单等交易动作。

Mini HyperCore 对这些概念做了教学化简：

| Hyperliquid / HyperCore | Mini HyperCore |
|---|---|
| HyperBFT | toy BFT / 单 leader + replica replay |
| 生产级撮合 | TypeScript 教学撮合 |
| 多市场 | 单 `BTC-PERP` |
| 真实签名 | mock tx |
| 真实资金 | mock USDC |
| 高性能执行 | 确定性 reducer + replay |
| API servers | Fastify local API |
| WebSocket streaming | 本地 `ws://127.0.0.1:8787/ws` |

## 12. 资源引用

官方资料：

- [HyperCore Overview](https://hyperliquid.gitbook.io/hyperliquid-docs/hypercore/overview)  
  参考点：HyperCore 包含 margin 与 matching engine state；不依赖链下订单簿；通过 HyperBFT 得到一致交易顺序；官方也说明当前瓶颈偏 execution。

- [HyperEVM](https://hyperliquid.gitbook.io/hyperliquid-docs/hyperevm)  
  参考点：HyperCore 与 HyperEVM 是 Hyperliquid blockchain 的两个关键部分；HyperEVM 与 HyperCore 共享 HyperBFT 安全性，并能与 spot/perp order books 交互。

- [Hyperliquid WebSocket API](https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/api/websocket)  
  参考点：WebSocket 用于实时数据流和替代 HTTP 请求发送；客户端需要处理断线重连。

- [Hyperliquid Exchange endpoint](https://hyperliquid.gitbook.io/hyperliquid-docs/for-developers/api/exchange-endpoint)  
  参考点：交易 endpoint 用于在 Hyperliquid chain 上交互和交易；订单字段包含资产、方向、价格、数量、订单类型等概念。

本项目关键文件：

- `packages/core/src/types.ts`：核心类型定义。
- `packages/core/src/fixed.ts`：定点数工具。
- `packages/core/src/orderbook.ts`：订单簿与价格索引。
- `packages/core/src/engine.ts`：状态转换、撮合、清算。
- `packages/core/src/positions.ts`：仓位更新。
- `packages/core/src/risk.ts`：保证金与风控。
- `packages/core/src/blocks.ts`：区块、状态根、replay。
- `packages/core/src/node.ts`：mempool、节点、toy BFT cluster。
- `apps/node/src/server.ts`：API、WebSocket、CORS。
- `apps/node/src/block-store.ts`：JSONL block store。
- `apps/web/app/page.tsx`：交易界面。
- `apps/web/serve-preview.cjs`：本地稳定预览服务。

## 13. 当前已知问题

### 13.1 性能问题

现在最明显的性能瓶颈是：

```text
每笔 tx 都 structuredClone 整个 state
```

这在教学上很安全，因为失败 tx 可以直接丢弃 clone；但性能上很慢。

### 13.2 业务简化

当前清算是按 mark price 直接关闭仓位，不经过真实订单簿冲击成本。

当前保证金也是单市场、固定 bps，不支持：

- 分层保证金。
- 多资产抵押。
- funding payment。
- portfolio margin。
- oracle 延迟保护。

### 13.3 产品体验

当前 UI 是最小可用交易界面，还缺：

- 更清楚的成交反馈。
- 订单表。
- 撤单按钮。
- 账户历史。
- block explorer 页面。
- 风险解释。
- CORS / API 连接错误提示。

## 14. 推荐下一步

### 14.1 下一步优先级最高：减少状态复制

目标：

```text
让 block 内多笔 tx 共用一个 working state
```

建议路线：

```text
V1：保留安全语义，先减少不必要 clone
V2：引入 tx validation / apply 分层
V3：实现 journal rollback
```

### 14.2 第二优先级：补订单管理

前端应该新增：

- Open Orders 表。
- Cancel 按钮。
- 成交记录稳定展示。
- 当前 best bid / best ask / spread。

### 14.3 第三优先级：做 block explorer

新增页面：

```text
/blocks
/blocks/:height
/accounts/:address
```

用于展示：

- txs。
- events。
- stateRoot。
- blockHash。
- replay 状态。

### 14.4 第四优先级：funding rate

永续合约真正像 perps，需要加入：

```text
FundingPayment
mark price
index price
premium
funding interval
```

这会让系统从“保证金撮合 demo”更接近“永续合约状态机”。

## 15. 总结

Mini HyperCore 当前已经跑通了最关键的学习闭环：

```text
用户下单
↓
订单进入状态机
↓
撮合生成成交
↓
成交更新仓位
↓
价格变化影响 PnL
↓
风险不足触发清算
↓
状态写入 block
↓
stateRoot 可 replay 验证
↓
前端实时看到订单簿、成交、仓位、风险变化
```

它的价值不在于“像生产交易所一样快”，而在于把 HyperCore 类系统最重要的概念拆成了可以阅读、运行、测试和继续扩展的 TypeScript 教学工程。

下一阶段的主线应该是：

```text
从正确的教学状态机
走向更高性能的交易状态机
```

也就是先解决执行层瓶颈，再继续补 perps 的业务完整性。
