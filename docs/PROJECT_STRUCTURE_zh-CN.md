# Mini HyperCore 目录结构与文件说明

更新时间：2026-05-08  
项目路径：`D:\paper\Mini-HyperCore`

## 1. 总览

Mini HyperCore 是一个 TypeScript monorepo，分成三块：

```text
Mini-HyperCore
├─ packages/core   核心交易状态机
├─ apps/node       本地节点、API、WebSocket、block store
├─ apps/web        前端交易界面
├─ docs            中文文档
└─ 根目录配置       npm workspace、TypeScript、Vitest、README
```

三块之间的关系：

```text
apps/web
  ↓ HTTP / WebSocket
apps/node
  ↓ import @mini-hypercore/core
packages/core
```

核心原则：

```text
packages/core 是业务真相
apps/node 是节点投影和 API
apps/web 是用户界面
docs 是学习资料和项目记录
```

## 2. 根目录文件

### `package.json`

项目根 package 配置。

主要作用：

- 定义 monorepo workspaces。
- 统一管理根级开发依赖。
- 提供常用脚本。

关键脚本：

```json
{
  "build": "tsc -b packages/core apps/node && npm run build -w @mini-hypercore/web",
  "bench": "tsx packages/core/src/bench.ts",
  "dev:node": "tsx apps/node/src/server.ts",
  "dev:web": "npm run dev -w @mini-hypercore/web",
  "scenario": "tsx packages/core/src/scenario.ts",
  "test": "vitest run --config vitest.config.ts",
  "typecheck": "tsc -b --pretty false"
}
```

常用命令：

```bash
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
npm.cmd run bench
npm.cmd run scenario
```

### `package-lock.json`

npm 依赖锁文件。

作用：

- 固定依赖版本。
- 保证不同机器安装出来的依赖尽量一致。

### `README.md`

项目英文简版说明。

包含：

- 项目定位。
- 已实现能力。
- 快速启动命令。
- API 列表。
- 项目范围说明。

### `tsconfig.json`

TypeScript project references 根配置。

作用：

- 让根目录 `tsc -b` 可以按引用构建多个子项目。
- 当前引用：

```json
[
  "./packages/core",
  "./apps/node"
]
```

### `tsconfig.base.json`

所有 TypeScript 子项目共享的基础配置。

主要设置：

- `target: ES2022`
- `module: NodeNext`
- `strict: true`
- `noUncheckedIndexedAccess: true`
- `exactOptionalPropertyTypes: true`

这些设置让代码更严格，尤其适合金融状态机项目。

### `vitest.config.ts`

Vitest 测试配置。

作用：

- 固定测试根目录。
- 避免误读父目录 Vite 配置。
- 只运行核心测试：

```text
packages/core/src/**/*.test.ts
```

### `.gitignore`

忽略生成物和依赖目录。

典型忽略项：

```text
node_modules/
dist/
.next/
coverage/
apps/node/data/
*.log
*.tsbuildinfo
```

## 3. `docs` 文档目录

### `docs/PROJECT_REVIEW_zh-CN.md`

中文项目复盘文档。

内容包括：

- 业务定位。
- 产品功能。
- 核心交易逻辑。
- 链化设计。
- API / 前端。
- 技术栈。
- 性能瓶颈。
- 资源引用。
- 下一步路线。

### `docs/PROJECT_STRUCTURE_zh-CN.md`

当前这份文档。

作用：

- 解释项目目录。
- 解释每个重要文件负责什么。
- 帮助后续继续开发时快速定位代码。

## 4. `packages/core` 核心状态机包

`packages/core` 是整个项目最重要的部分。

它不关心 HTTP，也不关心页面。它只关心：

```text
给定旧状态和交易
计算新状态、事件、状态根
```

目录：

```text
packages/core
├─ package.json
├─ tsconfig.json
└─ src
   ├─ types.ts
   ├─ fixed.ts
   ├─ canonical.ts
   ├─ json.ts
   ├─ state.ts
   ├─ orderbook.ts
   ├─ positions.ts
   ├─ risk.ts
   ├─ engine.ts
   ├─ blocks.ts
   ├─ node.ts
   ├─ scenario.ts
   ├─ bench.ts
   ├─ index.ts
   └─ *.test.ts
```

### `packages/core/package.json`

核心包声明。

包名：

```text
@mini-hypercore/core
```

`apps/node` 通过这个包名引用核心逻辑。

### `packages/core/tsconfig.json`

核心包 TypeScript 配置。

作用：

- 设置 `rootDir: src`。
- 输出到 `dist`。
- 生成 declaration 文件。
- 支持 TypeScript project references。

### `packages/core/src/index.ts`

核心包统一导出口。

它把核心模块统一 export：

```ts
export * from "./blocks.js";
export * from "./canonical.js";
export * from "./engine.js";
export * from "./fixed.js";
export * from "./json.js";
export * from "./node.js";
export * from "./orderbook.js";
export * from "./positions.js";
export * from "./risk.js";
export * from "./state.js";
export * from "./types.js";
```

其他包通常只需要从 `@mini-hypercore/core` 导入。

## 5. `packages/core/src/types.ts`

核心类型定义文件。

它定义了整个系统的主要数据结构。

### 市场类型

```ts
Market
```

负责描述一个交易市场，例如当前的 `BTC-PERP`。

关键字段：

- `id`
- `baseSymbol`
- `quoteSymbol`
- `markPriceTicks`
- `indexPriceTicks`
- `initialMarginBps`
- `maintenanceMarginBps`
- `liquidationPenaltyBps`
- `minOrderSizeLots`

### 账户类型

```ts
Account
```

负责描述用户账户。

关键字段：

- `address`
- `balance`
- `positions`

### 仓位类型

```ts
Position
```

负责描述用户在某个市场的永续合约仓位。

当前使用 signed position：

```text
sizeLots > 0  多头
sizeLots < 0  空头
sizeLots = 0  无仓位
```

### 订单类型

```ts
Order
```

负责描述限价单或市价单。

关键字段：

- `id`
- `user`
- `market`
- `side`
- `priceTicks`
- `sizeLots`
- `remainingLots`
- `orderType`
- `timestamp`
- `sequence`

### 订单簿类型

```ts
OrderBook
```

负责保存某个市场的订单簿状态。

字段：

- `bids`：买盘价格档。
- `asks`：卖盘价格档。
- `orders`：订单详情表。
- `bidPriceIndex`：买价有序索引，从高到低。
- `askPriceIndex`：卖价有序索引，从低到高。

`bidPriceIndex` 和 `askPriceIndex` 是派生缓存，不是业务真相。

### 全局状态类型

```ts
CoreState
```

负责描述整条 Mini HyperCore 当前状态。

包括：

- chainId。
- height。
- lastBlockHash。
- accounts。
- markets。
- books。
- insuranceFund。
- badDebt。
- nextOrderSequence。
- nextTradeSequence。

### 交易类型

当前交易类型：

```ts
Deposit
OraclePriceUpdate
PlaceOrder
CancelOrder
LiquidateAccount
```

### 事件类型

当前事件类型：

```text
Deposited
OraclePriceUpdated
OrderAccepted
TradeExecuted
OrderRested
OrderCancelled
OrderExpired
Liquidated
TxRejected
```

事件是状态转换的可观察输出，前端和 WebSocket 主要消费这些事件。

### 区块类型

```ts
Block
```

字段：

- `height`
- `prevHash`
- `timestamp`
- `proposer`
- `txs`
- `events`
- `stateRoot`
- `blockHash`

## 6. `packages/core/src/fixed.ts`

定点数工具。

为什么需要它：

JavaScript `number` 是浮点数，不适合做资金计算。项目用 `bigint` + 固定 scale 避免浮点误差。

核心 scale：

```ts
SCALE = 1_000_000n
```

主要函数：

- `parseFixed()`：把字符串或数字转成 bigint 定点数。
- `formatFixed()`：把 bigint 定点数格式化成人类可读字符串。
- `usdc()`：解析 USDC 金额。
- `price()`：解析价格。
- `lots()`：解析数量。
- `notional()`：计算名义价值。
- `pnlForSignedSize()`：计算 signed position 的 PnL。
- `mulBps()`：按 bps 计算比例。

示例：

```ts
price("100000")
lots("0.01")
usdc("1000")
```

这些最终都会变成 bigint。

## 7. `packages/core/src/canonical.ts`

规范序列化和 hash 工具。

作用：

- 把对象稳定序列化。
- 确保 key 排序稳定。
- 让 bigint 可被稳定编码。
- 用 SHA-256 计算 hash。

核心函数：

- `canonicalize(value)`
- `sha256Hex(input)`
- `hashObject(value)`

它用于：

- stateRoot。
- blockHash。
- genesis hash。

## 8. `packages/core/src/json.ts`

JSON 读写辅助。

因为标准 `JSON.stringify()` 不支持 bigint，所以这里提供：

- `stringifyRich()`：支持 bigint 的 JSON stringify。
- `parseRich()`：把 JSON 中的 bigint 标记恢复为 bigint。
- `publicJson()`：把 bigint 转成字符串，方便 API 返回给前端。

它主要被 `apps/node` 使用。

## 9. `packages/core/src/state.ts`

状态创建、读取、状态根计算。

主要职责：

- 创建默认市场。
- 创建空订单簿。
- 创建 genesis state。
- clone state。
- 确保账户存在。
- 查找市场。
- 查找订单簿。
- 计算 stateRoot。

核心函数：

- `createDefaultMarket()`
- `createEmptyBook()`
- `createGenesisState()`
- `cloneState()`
- `ensureAccount()`
- `requireMarket()`
- `requireBook()`
- `tradingStateForRoot()`
- `computeStateRoot()`

重要设计：

`tradingStateForRoot()` 会排除订单簿派生索引：

```text
bidPriceIndex
askPriceIndex
```

原因：

```text
索引可以从 bids / asks 重建，不应污染 stateRoot。
```

## 10. `packages/core/src/orderbook.ts`

订单簿逻辑。

主要职责：

- 添加订单到订单簿。
- 从订单簿移除订单。
- 查找当前 best resting order。
- 判断 taker order 是否 cross maker order。
- 获取用户所有 open orders。
- 取消用户所有 open orders。
- 生成前端订单簿 snapshot。
- 维护价格索引。

核心函数：

- `ensureOrderBookIndexes(book)`
- `rebuildOrderBookIndexes(book)`
- `addOrderToBook(book, order)`
- `removeOrderFromBook(book, orderId)`
- `getBestRestingOrder(book, takerSide)`
- `crosses(takerSide, takerPriceTicks, makerPriceTicks)`
- `getOpenOrdersForUser(state, user)`
- `cancelAllOrdersForUser(state, user)`
- `snapshotOrderBook(state, market, depth)`
- `openOrderInitialMargin(state, user)`

价格索引逻辑：

```text
bidPriceIndex: 高价在前
askPriceIndex: 低价在前
```

因此：

```text
best bid = bidPriceIndex[0]
best ask = askPriceIndex[0]
```

这避免了每次撮合都扫描全部价格档。

## 11. `packages/core/src/positions.ts`

仓位更新逻辑。

主要职责：

- 根据成交更新账户仓位。
- 处理加仓。
- 处理减仓。
- 处理平仓。
- 处理反手。
- 计算并落账 realized PnL。

核心函数：

```ts
applyPositionFill(account, market, side, fillLots, priceTicks)
```

核心逻辑：

- 同方向成交：更新加权平均入场价。
- 反方向成交：先平旧仓，产生 realized PnL。
- 反方向成交超过旧仓：剩余部分变成反向新仓。

## 12. `packages/core/src/risk.ts`

账户风险与保证金计算。

主要职责：

- 计算未实现盈亏。
- 计算账户 equity。
- 计算 initial margin。
- 计算 maintenance margin。
- 计算 open order initial margin。
- 判断账户是否可清算。
- 粗略估算 liquidation price。
- 校验新订单是否有足够 free collateral。

核心函数：

- `unrealizedPnlForPosition()`
- `accountRisk()`
- `assertCanPlaceOrder()`

清算判断：

```text
equity < maintenanceMargin
```

## 13. `packages/core/src/engine.ts`

核心状态转换引擎。

这是交易状态机最核心的文件之一。

主要职责：

- 执行单笔交易。
- 捕获交易失败并生成 `TxRejected`。
- 执行存款。
- 执行 oracle price update。
- 执行下单。
- 撮合订单。
- 执行撤单。
- 执行清算。

核心函数：

- `reduceTransaction(state, tx, context)`
- `applyTransaction(state, tx, context)`
- `applyPlaceOrder(state, tx, context)`
- `matchIncomingOrder(state, takerOrder, events, txId)`
- `applyCancelOrder(...)`
- `applyLiquidation(...)`

重要设计：

每笔 tx 当前都会：

```text
clone 当前 state
↓
在 clone 上执行
↓
成功则返回新 state
↓
失败则返回旧 state + TxRejected
```

优点：

- 逻辑简单。
- 失败 tx 不会污染原状态。

缺点：

- 性能较慢。
- 当前 benchmark 显示瓶颈已经转移到 `structuredClone(state)`。

## 14. `packages/core/src/blocks.ts`

区块、状态根、replay。

主要职责：

- 用 txs 构建 block。
- 执行 block 中所有 tx。
- 计算 stateRoot。
- 计算 blockHash。
- 验证并应用外部 block。
- 从 genesis replay 一串 blocks。

核心函数：

- `buildBlock(previousState, txs, options)`
- `computeBlockHash(block)`
- `verifyAndApplyBlock(previousState, block)`
- `replayBlocks(genesis, blocks)`

关键流程：

```text
previousState
↓
逐笔 reduceTransaction
↓
workingState.height = height
↓
computeStateRoot
↓
computeBlockHash
↓
返回 block + newState
```

## 15. `packages/core/src/node.ts`

教学节点与 toy BFT。

主要职责：

- 实现 mempool。
- 实现单节点 block producer。
- 实现 replica receive/replay block。
- 实现三节点 toy BFT cluster。

核心类：

```ts
Mempool
MiniCoreNode
ToyBftCluster
```

### `Mempool`

保存待打包 tx。

方法：

- `add(tx)`
- `drain(maxTxs)`
- `size()`

### `MiniCoreNode`

单节点状态机。

方法：

- `submit(tx)`
- `produceBlock(maxTxs, timestamp)`
- `receiveBlock(block)`

### `ToyBftCluster`

三节点教学复制状态机。

流程：

```text
leader 收 tx
↓
leader produce block
↓
replicas receiveBlock
↓
votes > 2/3
↓
finalized = true
```

注意：这是 toy BFT，不是生产级 BFT。

## 16. `packages/core/src/scenario.ts`

命令行教学场景。

运行：

```bash
npm.cmd run scenario
```

它会演示：

- alice / bob 存款。
- bob 挂卖单。
- alice 买入成交。
- mark price 下跌。
- 输出订单簿和账户风险。

适合快速确认核心链路是否跑通。

## 17. `packages/core/src/bench.ts`

性能压测脚本。

运行：

```bash
npm.cmd run bench
```

当前 benchmark 分成四段：

- `resting insert`：大量唯一价格档挂单。
- `sweep match`：一笔订单跨越大量价格档成交。
- `cancel existing`：撤掉真实存在的订单。
- `replay`：从 block log replay 状态。

它用于观察当前瓶颈。

当前结论：

```text
跨多档撮合已经快了
主要瓶颈在 structuredClone / replay / cancel 批处理
```

## 18. 测试文件

测试都在：

```text
packages/core/src/*.test.ts
```

### `orderbook.test.ts`

测试订单簿和撮合规则。

覆盖：

- 价格优先。
- 时间优先。
- 撤单。
- best price index 移动。
- partial fill 不破坏索引。
- legacy book 自动重建索引。
- stateRoot 排除派生索引。

### `margin.test.ts`

测试保证金和仓位。

覆盖：

- 开多。
- mark price 变化后的 unrealized PnL。
- 平仓后的 realized PnL。
- long 反手 short。

### `liquidation.test.ts`

测试清算。

覆盖：

- 价格暴跌。
- equity 低于 maintenance margin。
- 触发清算。
- 清仓。
- 保险基金增加。

### `replay.test.ts`

测试区块和 replay。

覆盖：

- replay 后 stateRoot 一致。
- toy BFT 三节点状态根一致。
- fast-check 生成式 deposit batch 确定性。

## 19. `apps/node` 节点服务

目录：

```text
apps/node
├─ package.json
├─ tsconfig.json
├─ data
│  └─ blocks.jsonl
└─ src
   ├─ server.ts
   ├─ tx-parser.ts
   └─ block-store.ts
```

### `apps/node/package.json`

节点服务 package 配置。

依赖：

- `@mini-hypercore/core`
- `fastify`
- `@fastify/websocket`

### `apps/node/tsconfig.json`

节点服务 TypeScript 配置。

引用：

```json
{ "path": "../../packages/core" }
```

### `apps/node/src/server.ts`

本地 API 和 WebSocket 服务。

运行：

```bash
npm.cmd run dev:node
```

默认端口：

```text
8787
```

主要职责：

- 创建 genesis state。
- 读取 `blocks.jsonl`。
- replay 已有 blocks。
- 没有数据时 seed demo state。
- 启动 Fastify。
- 注册 CORS。
- 注册 WebSocket。
- 提供 HTTP API。
- 收 tx 后 produce block。
- append block 到 JSONL。
- 广播事件到 WebSocket。

主要接口：

```text
GET  /health
GET  /state
GET  /markets/:market/orderbook
GET  /accounts/:address
GET  /blocks/:height
POST /tx
POST /blocks/produce
GET  /ws
```

### `apps/node/src/tx-parser.ts`

API 请求体解析器。

职责：

- 把浏览器传来的 JSON 转成核心 `Tx` 类型。
- 把字符串金额转换成 bigint 定点数。

例如：

```json
{
  "type": "PlaceOrder",
  "price": "99700",
  "size": "0.001"
}
```

会转换成：

```ts
priceTicks: price("99700")
sizeLots: lots("0.001")
```

### `apps/node/src/block-store.ts`

JSONL block store。

职责：

- 读取全部 block。
- append 新 block。
- replace block log。

当前数据文件：

```text
apps/node/data/blocks.jsonl
```

这是教学版持久化，不是生产数据库。

### `apps/node/data/blocks.jsonl`

本地 block log。

说明：

- 由节点服务运行时生成。
- 保存已打包区块。
- 启动节点时会读取并 replay。
- 已在 `.gitignore` 中忽略。

## 20. `apps/web` 前端应用

目录：

```text
apps/web
├─ package.json
├─ tsconfig.json
├─ next.config.mjs
├─ next-env.d.ts
├─ serve-preview.cjs
└─ app
   ├─ layout.tsx
   ├─ page.tsx
   └─ globals.css
```

### `apps/web/package.json`

前端 package 配置。

脚本：

```json
{
  "build": "next build",
  "dev": "next dev -p 3000",
  "preview": "node serve-preview.cjs",
  "start": "next start -p 3000"
}
```

### `apps/web/next.config.mjs`

Next.js 配置。

主要作用：

- 设置 `outputFileTracingRoot`。
- 配置 `transpilePackages: ["@mini-hypercore/core"]`。

### `apps/web/tsconfig.json`

前端 TypeScript 配置。

包含：

- Next.js 类型支持。
- JSX 设置。
- `isolatedModules`。

### `apps/web/next-env.d.ts`

Next.js 自动类型声明入口。

通常不用手动改。

### `apps/web/serve-preview.cjs`

稳定本地预览服务器。

背景：

在当前 Windows / Codex 环境中，`next start` 后台进程有时不稳定，所以加了一个轻量静态预览服务。

职责：

- 服务 `.next/server/app/index.html`。
- 服务 `/_next/static/*`。
- 监听 `127.0.0.1:3000`。

运行：

```bash
npm.cmd run preview -w @mini-hypercore/web
```

### `apps/web/app/layout.tsx`

Next App Router 根布局。

职责：

- 设置 HTML 结构。
- 引入 `globals.css`。
- 设置页面 metadata。

### `apps/web/app/page.tsx`

前端主页面。

这是交易界面的核心文件。

主要职责：

- 连接 API：

```ts
http://127.0.0.1:8787
```

- 连接 WebSocket：

```ts
ws://127.0.0.1:8787/ws
```

- 拉取订单簿。
- 拉取账户风险。
- 提交订单。
- 提交 mark price 更新。
- 提交清算交易。
- 展示 orderbook。
- 展示下单面板。
- 展示风险面板。
- 展示仓位。
- 展示成交记录。

页面内部状态：

- `height`
- `orderbook`
- `account`
- `trades`
- `user`
- `side`
- `orderType`
- `price`
- `size`
- `status`

### `apps/web/app/globals.css`

前端样式文件。

职责：

- 定义暗色主题变量。
- 定义整体布局。
- 定义 panel、orderbook、trade、position、risk 等样式。
- 定义响应式布局。

## 21. 生成目录和依赖目录

这些目录不应该当作源码阅读重点。

### `node_modules/`

根依赖目录。

由 `npm.cmd install` 生成。

### `apps/node/node_modules/`

workspace 相关依赖目录。

由 npm workspace / package 安装生成。

不需要手动修改。

### `packages/core/dist/`

核心包编译输出。

由 TypeScript build 生成。

### `apps/node/dist/`

节点服务编译输出。

由 TypeScript build 生成。

### `apps/web/.next/`

Next.js build 输出。

由 `next build` 生成。

### `.next/`

根目录下可能出现的 Next.js 临时输出。

不是主要源码。

### `*.tsbuildinfo`

TypeScript 增量构建缓存。

不是源码。

### `apps/web/next-start.log` / `next-start.err.log`

本地启动调试日志。

不是业务代码。

## 22. 数据流：一次下单从前端到状态机

以用户在前端点 `Submit Order` 为例：

```text
apps/web/app/page.tsx
  submitOrder()
    ↓ fetch POST /tx
apps/node/src/server.ts
  fastify.post("/tx")
    ↓ parseApiTx()
apps/node/src/tx-parser.ts
  JSON -> Tx
    ↓ node.submit(tx)
packages/core/src/node.ts
  Mempool.add()
    ↓ node.produceBlock()
packages/core/src/blocks.ts
  buildBlock()
    ↓ reduceTransaction()
packages/core/src/engine.ts
  applyPlaceOrder()
    ↓ matchIncomingOrder()
packages/core/src/orderbook.ts
  getBestRestingOrder()
    ↓ applyPositionFill()
packages/core/src/positions.ts
  update positions / realized PnL
    ↓ computeStateRoot()
packages/core/src/state.ts
  stateRoot
    ↓ append block
apps/node/src/block-store.ts
  blocks.jsonl
    ↓ broadcast
apps/node/src/server.ts
  WebSocket topics
    ↓ UI update
apps/web/app/page.tsx
```

## 23. 状态根相关文件关系

```text
types.ts
  定义 CoreState / Block

state.ts
  选择哪些字段进入 stateRoot

canonical.ts
  稳定序列化 + hash

blocks.ts
  buildBlock 时调用 computeStateRoot

replay.test.ts
  验证 replay 后 root 一致
```

核心思想：

```text
stateRoot 承诺业务真相
不承诺派生缓存
```

所以：

```text
bids / asks / orders 进入 root
bidPriceIndex / askPriceIndex 不进入 root
```

## 24. 订单簿相关文件关系

```text
types.ts
  定义 Order / OrderBook

orderbook.ts
  维护 bids / asks / orders / price indexes

engine.ts
  撮合时调用 getBestRestingOrder()

risk.ts
  计算 openOrderInitialMargin()

server.ts
  API 输出 snapshotOrderBook()

page.tsx
  前端显示 bids / asks
```

## 25. 风控清算相关文件关系

```text
types.ts
  Account / Position / Market / AccountRisk

fixed.ts
  notional / pnl / bps 计算

positions.ts
  成交后更新仓位

risk.ts
  计算 equity / margin / liquidation risk

engine.ts
  applyLiquidation()

liquidation.test.ts
  验证清算行为

page.tsx
  展示账户风险
```

## 26. API 相关文件关系

```text
apps/node/src/server.ts
  注册 HTTP / WS 路由

apps/node/src/tx-parser.ts
  解析 API 请求体

packages/core/src/json.ts
  把 bigint 转成前端可读字符串

apps/web/app/page.tsx
  调用 HTTP API / WS
```

## 27. 测试与验证文件关系

```text
vitest.config.ts
  测试配置

packages/core/src/orderbook.test.ts
  订单簿测试

packages/core/src/margin.test.ts
  保证金仓位测试

packages/core/src/liquidation.test.ts
  清算测试

packages/core/src/replay.test.ts
  replay / BFT / deterministic root 测试

packages/core/src/bench.ts
  benchmark
```

## 28. 推荐阅读顺序

如果你想理解这个项目，建议按下面顺序读：

```text
1. README.md
2. docs/PROJECT_REVIEW_zh-CN.md
3. packages/core/src/types.ts
4. packages/core/src/fixed.ts
5. packages/core/src/orderbook.ts
6. packages/core/src/positions.ts
7. packages/core/src/risk.ts
8. packages/core/src/engine.ts
9. packages/core/src/blocks.ts
10. packages/core/src/node.ts
11. apps/node/src/server.ts
12. apps/web/app/page.tsx
13. packages/core/src/*.test.ts
14. packages/core/src/bench.ts
```

这个顺序从概念到核心类型，再到状态转换、链化、API、前端、测试，比较不容易迷路。

## 29. 修改项目时的定位指南

### 想新增交易类型

主要看：

```text
types.ts
engine.ts
tx-parser.ts
tests
```

### 想改订单簿规则

主要看：

```text
types.ts
orderbook.ts
engine.ts
orderbook.test.ts
```

### 想改保证金规则

主要看：

```text
risk.ts
positions.ts
engine.ts
margin.test.ts
liquidation.test.ts
```

### 想改前端展示

主要看：

```text
apps/web/app/page.tsx
apps/web/app/globals.css
```

### 想改 API

主要看：

```text
apps/node/src/server.ts
apps/node/src/tx-parser.ts
packages/core/src/json.ts
```

### 想改 stateRoot

主要看：

```text
state.ts
canonical.ts
blocks.ts
replay.test.ts
```

改 stateRoot 要格外小心，因为它会影响 replay 和历史 block 兼容。

## 30. 当前目录结构简图

```text
D:\paper\Mini-HyperCore
├─ README.md
├─ package.json
├─ package-lock.json
├─ tsconfig.json
├─ tsconfig.base.json
├─ vitest.config.ts
├─ docs
│  ├─ PROJECT_REVIEW_zh-CN.md
│  └─ PROJECT_STRUCTURE_zh-CN.md
├─ packages
│  └─ core
│     ├─ package.json
│     ├─ tsconfig.json
│     └─ src
│        ├─ index.ts
│        ├─ types.ts
│        ├─ fixed.ts
│        ├─ canonical.ts
│        ├─ json.ts
│        ├─ state.ts
│        ├─ orderbook.ts
│        ├─ positions.ts
│        ├─ risk.ts
│        ├─ engine.ts
│        ├─ blocks.ts
│        ├─ node.ts
│        ├─ scenario.ts
│        ├─ bench.ts
│        ├─ orderbook.test.ts
│        ├─ margin.test.ts
│        ├─ liquidation.test.ts
│        └─ replay.test.ts
├─ apps
│  ├─ node
│  │  ├─ package.json
│  │  ├─ tsconfig.json
│  │  ├─ data
│  │  │  └─ blocks.jsonl
│  │  └─ src
│  │     ├─ server.ts
│  │     ├─ tx-parser.ts
│  │     └─ block-store.ts
│  └─ web
│     ├─ package.json
│     ├─ tsconfig.json
│     ├─ next.config.mjs
│     ├─ next-env.d.ts
│     ├─ serve-preview.cjs
│     └─ app
│        ├─ layout.tsx
│        ├─ page.tsx
│        └─ globals.css
└─ generated / ignored
   ├─ node_modules
   ├─ packages/core/dist
   ├─ apps/node/dist
   ├─ apps/web/.next
   └─ *.tsbuildinfo
```

## 31. 总结

这个项目的代码结构比较清晰：

```text
核心业务状态机在 packages/core
节点与网络接口在 apps/node
用户界面在 apps/web
文档在 docs
```

如果只记住一句话：

```text
先读 packages/core/src/types.ts，再读 engine.ts 和 blocks.ts。
```

`types.ts` 告诉你系统“有什么”，`engine.ts` 告诉你交易“如何改变状态”，`blocks.ts` 告诉你这些状态变化“如何变成链”。
