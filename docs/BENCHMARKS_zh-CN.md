# Mini HyperCore Benchmarks

> English summary: Benchmarks are local teaching signals. They help identify state machine bottlenecks, but they are not production performance claims.

本文档记录 Mini HyperCore 当前本地压测指标和解释方式。

## 1. 运行方式

```bash
npm run bench
```

Windows PowerShell:

```powershell
npm.cmd run bench
```

## 2. 当前记录

最近记录环境：

```text
OS: Windows
Node.js: v24.13.0
npm: 11.6.2
Date: 2026-05-08
```

结果：

| Benchmark | Units | Time | Throughput |
|---|---:|---:|---:|
| `resting insert` | 2,000 | 4,093.56ms | 489/sec |
| `sweep match` | 2,000 | 21.57ms | 92,730/sec |
| `cancel existing` | 2,000 | 11,757.62ms | 170/sec |
| `replay` | 4,002 | 16,058.47ms | 249/sec |

## 3. 指标解释

### resting insert

大量唯一价格档挂单。

它主要测试：

- 插入订单。
- 创建价格档。
- 有序价格索引二分插入。
- 状态转换的整体成本。
- state root 计算成本。

当前较慢的主要原因不是 best price 扫描，而是每笔 tx 都对整个 state 做 `structuredClone`。

### sweep match

一笔订单跨越大量价格档成交。

它主要测试：

- best bid / best ask 读取。
- 多档撮合。
- FIFO maker 队列。
- 订单簿价格索引是否有效。

当前结果约 `92,730 fills/sec`，说明 `bidPriceIndex` / `askPriceIndex` 已经让撮合热路径不再依赖 `Object.keys(levels)` 全量扫描。

### cancel existing

撤掉真实存在的订单。

它主要测试：

- order id 查找。
- 从价格档队列删除订单。
- 价格档清空后更新价格索引。
- 整体 reducer 成本。

当前较慢，同样主要受 whole-state clone 和 state root 计算影响。

### replay

从 block log 重放状态根。

它主要测试：

- block tx replay。
- deterministic reducer。
- stateRoot 稳定性。
- canonical serialization 成本。

当前 replay 是正确性优先实现，性能仍有明显优化空间。

## 4. 当前结论

已经超预期的地方：

- 跨多档 sweep match 很快。
- 有序价格索引优化有效。
- 行为仍保持 replay deterministic。

主要瓶颈：

```text
per-tx structuredClone(state)
stateRoot / canonical serialization
cancel path removal cost
```

## 5. 后续优化方向

优先级建议：

1. 用 mutation journal 或 copy-on-write 替代 whole-state clone。
2. 将 state root 拆成 accountRoot、orderBookRoot、marketRoot、riskRoot。
3. 为 cancel path 维护 order location index。
4. 增加大账户数和大订单簿 benchmark。
5. 将 benchmark 输出保存为 markdown 或 JSON 供 CI artifact 使用。

## 6. 注意事项

Benchmark 不等于生产性能。

原因：

- 当前是单进程本地 Node.js。
- 没有真实网络。
- 没有真实共识。
- 没有生产级持久化。
- 没有公网流量和大量 WebSocket fanout。

本项目 benchmark 的价值是帮助学习系统瓶颈在哪里。
