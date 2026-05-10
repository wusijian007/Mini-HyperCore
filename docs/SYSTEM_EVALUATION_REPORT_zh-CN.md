# Mini HyperCore 当前系统全面评估报告

更新时间：2026-05-08  
评估对象：`D:\paper\Mini-HyperCore`  
评估定位：开源前状态评估 / 教学型交易状态机链项目成熟度报告

## 1. 执行摘要

Mini HyperCore 当前已经达到“可开源展示的 Alpha 教学项目”水平。

它已经跑通了最关键的闭环：

```text
前端下单
↓
API 接收交易
↓
mempool 收集
↓
节点打包 block
↓
状态机撮合订单
↓
更新仓位 / 保证金 / 风险
↓
计算 stateRoot / blockHash
↓
block log 持久化
↓
WebSocket / 前端更新
```

综合评分：

```text
76 / 100
```

结论：

- 作为教学项目：完成度较高，已经值得开源。
- 作为金融状态机 demo：核心概念表达清楚，优于普通“玩具链”。
- 作为生产交易系统：还远未达到，需要补性能、审计、安全、真实多节点和交易风控。

当前最亮眼的指标：

```text
sweep match: 2000 档跨档成交，21.57ms，约 92,730 fills/sec
```

这说明订单簿有序价格索引优化已经有效，撮合热路径不再卡在 best price 查找。

当前最大瓶颈：

```text
每笔 tx 都 structuredClone 整个 state
```

这导致：

- resting insert 慢。
- cancel existing 慢。
- replay 慢。

当前最大开源风险：

- 仍有 Next 内部 PostCSS moderate audit 告警，需要持续跟踪。
- 仓库尚未初始化 git、推送 GitHub、创建 release tag。
- 节点服务不应暴露到公网。

## 2. 评估方法

本报告基于以下维度评估：

- 业务定位。
- 产品功能。
- 核心交易逻辑。
- 链化与可验证性。
- 性能效率。
- 测试质量。
- 前端体验。
- 代码结构与可维护性。
- 安全与依赖。
- 开源准备度。

本报告引用的验证命令：

```bash
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
npm.cmd run bench
npm.cmd audit --omit=dev --json
npm.cmd ls --depth=0
```

运行环境：

```text
OS: Windows
Node.js: v24.13.0
npm: 11.6.2
日期: 2026-05-08
```

## 3. 总体评分

| 维度 | 权重 | 评分 | 加权得分 | 结论 |
|---|---:|---:|---:|---|
| 业务定位清晰度 | 10% | 88 | 8.8 | 非常清楚，聚焦交易状态机链 |
| 功能完整度 | 15% | 74 | 11.1 | 核心 demo 已闭环，但 perps 仍简化 |
| 正确性与测试 | 15% | 78 | 11.7 | 核心路径测试通过，覆盖还可继续加 |
| 链化与可验证性 | 10% | 84 | 8.4 | stateRoot / replay / block log 已完成 |
| 性能效率 | 15% | 64 | 9.6 | 撮合热路径更强，但整体执行仍慢 |
| 产品体验 | 10% | 62 | 6.2 | 可用但偏 demo，缺订单管理细节 |
| 可维护性 | 10% | 82 | 8.2 | 模块划分清晰，文档与治理文件已补齐 |
| 开源准备度 | 10% | 86 | 8.6 | LICENSE、CI、贡献指南、模板已补齐 |
| 安全与依赖 | 5% | 62 | 3.1 | high 已清除，仍有 documented moderate |
| **总分** | **100%** |  | **75.7** | **约 76 / 100** |

状态判断：

```text
Open-source Alpha / Educational Demo
```

建议开源标签：

```text
educational
trading-state-machine
orderbook
perpetual-futures
blockchain-learning
not-production-ready
```

## 4. 项目规模指标

统计口径：

- 排除 `node_modules`
- 排除 `dist`
- 排除 `.next`
- 排除 `*.tsbuildinfo`
- 排除 `package-lock.json`
- 排除本地 block data

统计结果：

| 指标 | 数值 |
|---|---:|
| 源码/文档文件数 | 40 |
| 总行数 | 4,385 |
| TypeScript 行数 | 1,946 |
| TSX 行数 | 277 |
| CSS 行数 | 211 |
| Markdown 文档行数 | 1,759 |
| JSON 配置行数 | 136 |
| CJS 工具行数 | 47 |
| MJS 配置行数 | 9 |

结构解读：

- 项目规模适中，适合社区用户阅读。
- Markdown 行数较高，说明当前文档资产已经不弱。
- 核心 TypeScript 约 2,000 行，仍处在“可完整理解”的范围。
- 前端 TSX 只有 277 行，说明 UI 是轻量 demo，而不是复杂产品。

## 5. 功能状态评估

### 5.1 已完成能力

| 功能 | 状态 | 质量评估 |
|---|---|---|
| 账户系统 | 已完成 | 支持 balance + positions |
| mock deposit | 已完成 | API 和测试可用 |
| BTC-PERP 市场 | 已完成 | 单市场教学版 |
| 限价单 | 已完成 | 支持 rest / cross |
| 市价单 | 已完成 | 支持吃簿，未成交过期 |
| 撤单 | 已完成 | 支持按 orderId 撤单 |
| CLOB 订单簿 | 已完成 | bids / asks / orders |
| 价格优先 | 已完成 | 有测试覆盖 |
| 时间优先 | 已完成 | 同价 FIFO 有测试覆盖 |
| 有序价格索引 | 已完成 | best price 查询已优化 |
| 撮合引擎 | 已完成 | maker price 成交 |
| signed position | 已完成 | long/short 用正负数表达 |
| 开仓/加仓/减仓/平仓/反手 | 已完成 | 有测试覆盖 |
| realized PnL | 已完成 | 平仓落账 |
| unrealized PnL | 已完成 | mark price 实时计算 |
| initial margin | 已完成 | 固定 bps |
| maintenance margin | 已完成 | 固定 bps |
| liquidation | 已完成 | 教学版强平 |
| insurance fund | 已完成 | 清算 penalty 进入 |
| bad debt | 已完成 | 负余额归零并记录 |
| block producer | 已完成 | 单节点出块 |
| stateRoot | 已完成 | canonical hash |
| blockHash | 已完成 | canonical hash |
| replay | 已完成 | 测试通过 |
| toy BFT cluster | 已完成 | 三节点状态一致 |
| HTTP API | 已完成 | Fastify |
| WebSocket | 已完成 | snapshot / block / orderbook / trades |
| 前端交易 UI | 已完成 | 可下单、看订单簿、看风险 |
| CORS | 已完成 | 浏览器可跨端口请求 |
| benchmark | 已完成 | 已分离 insert/match/cancel/replay |

### 5.2 尚未完成能力

| 功能 | 缺失影响 | 优先级 |
|---|---|---|
| Open Orders UI | 用户无法方便撤单 | P1 |
| Block Explorer | 链化价值展示不足 | P1 |
| Funding Rate | 永续合约业务不完整 | P1 |
| 多市场 | 只有 BTC-PERP | P2 |
| 真实签名 | 当前 tx 可伪造 | P2 |
| 真实网络复制 | toy BFT 不是真实节点网络 | P2 |
| SQLite/RocksDB 投影 | JSONL 可读但不适合大规模查询 | P2 |
| 生产风控 | 清算、oracle、保险基金都简化 | P2 |
| 安全审计 | 依赖有告警，业务未审计 | P0/P1 |

## 6. 正确性与测试评估

最新测试结果：

```text
Test Files: 4 passed
Tests: 12 passed
Duration: 2.54s
```

测试文件：

| 测试文件 | 测试数 | 覆盖重点 |
|---|---:|---|
| `orderbook.test.ts` | 6 | 价格优先、时间优先、撤单、索引、partial fill、stateRoot 排除索引 |
| `margin.test.ts` | 2 | 开仓、平仓、反手、PnL |
| `liquidation.test.ts` | 1 | 价格暴跌触发清算 |
| `replay.test.ts` | 3 | replay 一致、toy BFT 一致、fast-check 确定性 |

正确性评分：

```text
78 / 100
```

优点：

- 核心交易路径有测试。
- replay 语义有测试。
- 有 fast-check 生成式测试。
- TypeScript strict 模式通过。

不足：

- 测试数量仍少。
- 没有 HTTP API 集成测试。
- 没有 WebSocket 集成测试。
- 没有前端组件测试。
- 没有异常输入 fuzz。
- 没有长序列随机交易 invariant test。

建议新增 invariant：

```text
总仓位净敞口应在合理范围内可解释
remainingLots 不应为负
已清空价格档不应留在 priceIndex
replay 后 stateRoot 必须一致
任何 account equity 不应出现无法解释的突变
```

## 7. 构建与类型质量

最新验证：

```text
npm.cmd run typecheck: 通过
npm.cmd run build: 通过
```

Next.js 构建结果：

```text
Route "/": 2.29 kB
First Load JS: 105 kB
Shared JS: 102 kB
```

评分：

```text
76 / 100
```

优点：

- TypeScript strict 通过。
- monorepo project references 可用。
- Next build 可通过。
- 前端 bundle 很小。

不足：

- 还没有 lint。
- 还没有 format。
- CI 已补齐，但还没有 lint / format job。
- apps/node 的 WebSocket 类型适配用了窄类型转换，长期应整理类型方案。

## 8. 性能评估

最新 benchmark：

```text
resting insert: 2000 units in 4093.56ms (489/sec)
sweep match: 2000 units in 21.57ms (92730/sec)
cancel existing: 2000 units in 11757.62ms (170/sec)
replay: 4002 units in 16058.47ms (249/sec)
summary: insertRoot=ffd35a14 sweepTrades=2000 cancelEvents=2000
```

### 8.1 指标解释

| 指标 | 含义 | 当前表现 |
|---|---|---:|
| resting insert | 大量唯一价格档挂单 | 489 orders/sec |
| sweep match | 一笔市价单跨越大量价格档成交 | 92,730 fills/sec |
| cancel existing | 撤掉真实存在的订单 | 170 cancels/sec |
| replay | 重放 block log 中的 tx | 249 tx/sec |

### 8.2 性能结论

性能总评分：

```text
64 / 100
```

分项评分：

| 分项 | 评分 | 解释 |
|---|---:|---|
| 撮合热路径 | 90 | 有序价格索引后，跨档成交非常快 |
| 挂单吞吐 | 45 | 受每笔 tx clone state 影响 |
| 撤单吞吐 | 35 | 同样受 clone 和批量取消影响 |
| replay 吞吐 | 38 | 每笔 tx 复制大状态，重放慢 |
| 状态根计算 | 60 | 可用，但未做 Merkle 增量化 |
| 前端性能 | 75 | 页面小，当前 demo 足够 |

### 8.3 超越预期的指标

最超预期的是：

```text
sweep match: 约 92,730 fills/sec
```

原因：

- `getBestRestingOrder()` 不再扫描全部价格档。
- `bidPriceIndex[0]` / `askPriceIndex[0]` 可直接取得最优价。
- 订单簿 hot path 已经从“教学版全量扫描”升级为“有序索引”。

对于一个 TypeScript 教学项目来说，这个跨档撮合指标已经很亮眼。

### 8.4 低于预期的指标

最低的是：

```text
cancel existing: 170 cancels/sec
replay: 249 tx/sec
```

主要原因不是订单簿索引，而是：

```text
reduceTransaction() 每笔 tx 都 structuredClone(state)
```

这让每笔交易都复制整个状态。

下一步性能优化建议：

```text
block 内批量执行
局部 journal / rollback
增量 stateRoot
订单 id -> price level 直接索引
按账户维护 open orders index
```

## 9. 链化与可验证性评估

评分：

```text
84 / 100
```

已实现：

- Block。
- prevHash。
- blockHash。
- stateRoot。
- event log。
- replay。
- toy replica 节点。
- 2/3 toy finalization 判断。

优点：

- 项目不是简单撮合服务器，而是状态机链。
- 区块和状态根是核心路径，不是后补展示。
- replay 测试通过。
- 派生索引不进入 stateRoot，保持状态承诺干净。

不足：

- 状态根是整体 hash，不是 Merkle root。
- 没有 accountRoot / orderBookRoot / positionRoot 拆分。
- 没有真实 p2p 网络。
- 没有真实 BFT。
- 没有 block explorer 页面。

社区理解价值：

```text
非常适合学习“交易所内核如何链化”
```

## 10. 产品体验评估

评分：

```text
62 / 100
```

已完成体验：

- 订单簿展示。
- 下单面板。
- 用户切换。
- BUY / SELL 切换。
- LIMIT / MARKET 切换。
- 账户风险展示。
- 仓位展示。
- 成交流展示。
- mark price 快捷按钮。
- liquidation 按钮。

优点：

- 用户打开页面即可体验交易状态机。
- 前端能展示订单簿、仓位、风险三件最关键的事。
- UI 轻量，适合作为 demo。

不足：

- 没有 Open Orders 表。
- 没有 Cancel 按钮。
- 没有 block explorer。
- 下单后状态反馈还不够解释性。
- 成交订单不会留在 Order Book，这一点需要 UI 文案解释。
- 错误处理较弱。
- 没有 loading / reconnect 状态。

建议优先补：

```text
Open Orders + Cancel
Block list
Trade detail
API connection status
```

## 11. 代码结构与可维护性评估

评分：

```text
76 / 100
```

优点：

- `packages/core` 与 `apps/node` / `apps/web` 分离清楚。
- 核心状态机不依赖 HTTP 或 React。
- 类型定义集中在 `types.ts`。
- 业务逻辑分层明确：

```text
fixed.ts       定点数
orderbook.ts   订单簿
positions.ts   仓位
risk.ts        风控
engine.ts      状态转换
blocks.ts      区块/replay
node.ts        节点/toy BFT
```

不足：

- `engine.ts` 已经开始变成大文件。
- 清算逻辑可以进一步拆到 `liquidation.ts`。
- tx validation 和 tx apply 尚未分层。
- benchmark 与 scenario 仍是脚本式写法。
- 没有 ADR 文档记录关键设计决策。

## 12. 安全与依赖评估

评分：

```text
62 / 100
```

### 12.1 npm audit 结果

命令：

```bash
npm.cmd audit --omit=dev --json
```

结果：

```text
生产依赖漏洞总数: 2
critical: 0
high: 0
moderate: 2
low: 0
```

主要告警：

| 包 | 严重级别 | 说明 |
|---|---|---|
| fastify | 已处理 | 已升级到 Fastify 5 系列，high 告警已清除 |
| next/postcss | moderate | Next 内部 `postcss@8.4.31` 仍触发 CSS stringify XSS advisory |

### 12.2 业务安全状态

当前项目没有实现：

- 用户签名。
- 交易 nonce。
- 权限控制。
- 真实余额验证。
- 真实 oracle。
- 防重放攻击。
- API rate limit。
- auth。
- CSRF 防护。
- 输入 schema 严格校验。

因此：

```text
只能本地学习运行
不应暴露到公网
不应接真实资金
```

### 12.3 安全建议

后续安全建议：

- README 已明确 `not production ready`。
- `SECURITY.md` 已补齐。
- 增加 API 输入 schema 校验。
- 持续跟踪 Next 内部 PostCSS moderate 告警。
- Fastify 与 `@fastify/websocket` 已升级，high 告警已清除。
- 增加 rate limit。

## 13. 开源准备度评估

评分：

```text
86 / 100
```

当前已有：

- README。
- MIT LICENSE。
- CONTRIBUTING / CODE_OF_CONDUCT / SECURITY / DISCLAIMER。
- GitHub Actions CI。
- Issue templates / PR template。
- 中文项目复盘文档。
- 中文目录结构文档。
- 系统评估报告。
- API / 开发 / benchmark / 开源 checklist 文档。
- 可运行 demo。
- 测试。
- benchmark。
- package-lock。

当前缺失：

| 项目 | 状态 | 影响 |
|---|---|---|
| GitHub repo / release tag | 未完成 | 仍需用户创建远端仓库并发布 |
| Architecture diagram | 文档中有文字版 | 可补 Mermaid 图 |
| Demo GIF / screenshots | 缺失 | 开源展示吸引力不足 |

建议开源前最低补齐：

```text
git init
initial commit
push GitHub
enable Dependabot alerts
enable private vulnerability reporting
create v0.1.0-alpha release
```

## 14. 社区用户视角评估

如果社区用户第一次看到这个项目，他们会关心：

### 14.1 能不能跑起来

当前评分：

```text
75 / 100
```

原因：

- npm install 后可以跑。
- 有前端。
- 有 API。
- 有 scenario。
- 有 benchmark。

风险：

- Windows 后台启动服务有过兼容问题。
- 预览服务用了自定义 `serve-preview.cjs`。
- 需要明确推荐启动方式。

### 14.2 能不能看懂

当前评分：

```text
82 / 100
```

原因：

- 核心文件拆分清晰。
- 中文文档已经较完整。
- 代码规模不大。
- `types.ts` 可以作为入口。

### 14.3 能不能参与贡献

当前评分：

```text
78 / 100
```

原因：

- 贡献指南、CI、issue 模板已经补齐。
- task labels 仍需在 GitHub 仓库创建后配置。
- Demo GIF / screenshots 仍可增强首屏吸引力。

### 14.4 能不能用于生产

当前评分：

```text
5 / 100
```

原因：

- 项目定位就是教学版。
- 缺签名、真实资金、安全、审计、生产风控。

应该在 README 明确写：

```text
This project is for education only. Do not use it with real funds.
```

## 15. 与同类教学项目相比的优势

Mini HyperCore 当前的优势：

1. 不是只做订单簿，而是做到了交易状态机链。
2. 不是只做链，而是先做金融状态机。
3. 有 stateRoot 和 replay。
4. 有前端能直观看到订单流和风险状态。
5. 使用 bigint 定点数，避免浮点资金错误。
6. 有清算引擎，即使是简化版。
7. 有 benchmark，并且已经体现真实瓶颈。
8. 有中文文档，适合中文学习者。

最超预期的部分：

```text
有序价格索引后的 sweep match 性能
```

最有学习价值的部分：

```text
撮合 + 仓位 + 保证金 + 区块 + replay 组合在一个项目里
```

## 16. 主要风险清单

| 风险 | 严重性 | 当前状态 | 建议 |
|---|---|---|---|
| 无 LICENSE | 高 | 已解决 | MIT |
| npm audit 有 high | 高 | 已解决 | Fastify high 已清除 |
| 无真实签名 | 高 | 教学版可接受 | README 明确说明 |
| 无 CI | 中高 | 已解决 | 已加 GitHub Actions |
| 每 tx clone state | 中高 | 已知瓶颈 | 下一阶段优化 |
| 清算过于简化 | 中 | 教学版可接受 | 文档说明 |
| 无 funding rate | 中 | 未完成 | perps 下一步 |
| 前端缺撤单 | 中 | 未完成 | 补 Open Orders |
| JSONL 不适合大规模查询 | 中 | 教学版可接受 | 后续加 SQLite |
| WebSocket 重连弱 | 低中 | 未完成 | 前端补状态 |

## 17. 推荐开源版本标签

建议当前版本标记为：

```text
v0.1.0-alpha
```

适合 README 写法：

```text
Mini HyperCore is an educational TypeScript implementation of a HyperCore-like trading state machine chain.

Status: alpha, local demo only, not production ready, no real funds.
```

建议 GitHub Topics：

```text
typescript
orderbook
matching-engine
perpetual-futures
blockchain
state-machine
defi
hyperliquid
education
websocket
nextjs
fastify
```

## 18. 下一阶段路线建议

### P0：开源前必须完成

- 增加 LICENSE。
- 增加 CI。
- 增加 SECURITY.md。
- README 中明确非生产、无真实资金。
- 处理或记录 npm audit 告警。

### P1：提高社区体验

- Open Orders 表。
- Cancel 按钮。
- Block Explorer。
- API connection status。
- Demo 截图或 GIF。
- Mermaid 架构图。

### P2：提高系统能力

- block 内批量执行，减少 state clone。
- journal rollback。
- funding rate。
- 多市场。
- 更完整的 liquidation flow。
- account/order indexes。
- SQLite projection。

### P3：研究型增强

- Merkle state tree。
- replica 网络同步。
- 简化 BFT 投票消息。
- deterministic snapshot。
- property-based long sequence fuzz。

## 19. 公开展示建议

社区用户通常不想先读长文档，可以在 README 顶部展示：

```text
Status: v0.1.0-alpha
Tests: 12 passed
Typecheck: passed
Build: passed
Core market: BTC-PERP
Benchmark sweep match: ~92,730 fills/sec
Warning: educational only, no real funds
```

建议 README 增加一个“Current Metrics”表：

| 指标 | 当前值 |
|---|---:|
| Tests | 12 passed |
| Source files | 40 |
| Source/docs LOC | 4,385 |
| First Load JS | 105 kB |
| Sweep match | 92,730 fills/sec |
| Replay | 249 tx/sec |
| npm audit | 0 high, 2 moderate |
| Production ready | No |

这样社区用户不用跑项目，也能快速判断状态。

## 20. 最终结论

Mini HyperCore 当前是一个完成度不错的开源教学项目雏形。

它已经超越了普通 demo 的地方：

- 有完整交易状态机闭环。
- 有订单簿、撮合、保证金、清算。
- 有区块、状态根、replay。
- 有前端和 API。
- 有性能压测。
- 有中文文档。

它当前不适合作为生产系统的地方：

- 性能执行层还粗糙。
- 安全模型还不存在。
- 依赖审计有告警。
- 开源治理文件不完整。
- 风控与永续业务仍是简化版。

一句话判断：

```text
适合开源为“学习 HyperCore-like 交易状态机链的 TypeScript 教学项目”，
不适合作为“可接真实资金的链上交易系统”。
```

建议当前开源状态：

```text
可以开源，但应标记为 alpha / educational / not production ready。
```
