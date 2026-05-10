# Mini HyperCore Development Guide

> English summary: This guide explains how to install, run, test, troubleshoot, and verify the Mini HyperCore local teaching demo.

本文档面向第一次打开项目的社区用户，帮助你在本地跑通 Mini HyperCore。

## 1. 环境要求

推荐：

```text
Node.js >= 22
npm >= 10
```

检查版本：

```bash
node -v
npm -v
```

Windows PowerShell 可以使用 `npm.cmd`，例如：

```powershell
npm.cmd install
```

## 2. 安装

```bash
npm install
```

这个仓库使用 npm workspaces：

```text
packages/core
apps/node
apps/web
```

## 3. 验证项目

推荐先跑完整检查：

```bash
npm run check
```

等价于：

```bash
npm run typecheck
npm test
npm run build
```

也可以单独运行：

```bash
npm run scenario
npm run bench
npm run audit:prod
```

## 4. 启动本地节点

Terminal 1:

```bash
npm run dev:node
```

默认监听：

```text
http://127.0.0.1:8787
```

健康检查：

```bash
curl http://127.0.0.1:8787/health
```

如果需要修改端口：

```bash
PORT=8790 npm run dev:node
```

Windows PowerShell:

```powershell
$env:PORT="8790"
npm.cmd run dev:node
```

默认绑定本地地址 `127.0.0.1`。不要把它直接暴露到公网。

## 5. 启动前端

Terminal 2:

```bash
npm run dev:web
```

默认访问：

```text
http://127.0.0.1:3000
```

## 6. Demo Flow

打开页面后可以观察：

- order book。
- trade feed。
- account risk。
- positions。
- latest blocks。

典型流程：

```text
Deposit
-> Place limit order
-> Matching or resting in book
-> TradeExecuted event
-> Position and margin update
-> Block/stateRoot update
-> WebSocket pushes UI update
```

## 7. 常见问题

### 127.0.0.1:3000 refused connection

原因通常是前端没有启动。

处理：

```bash
npm run dev:web
```

如果 3000 被占用，可以先关闭旧进程，或者使用 Next.js 自定义端口：

```bash
npm run dev -w @mini-hypercore/web -- -p 3001
```

### 前端下单后 Order Book 没变化

先确认 API 正在运行：

```bash
curl http://127.0.0.1:8787/health
```

再确认订单是否会立即成交：

- 如果订单价格跨过对手盘，订单会成交，不会留在 order book。
- 如果订单没有成交，剩余部分才会进入 order book。
- Market order 不会 resting，只会吃现有流动性。

### API 8787 refused connection

启动节点：

```bash
npm run dev:node
```

确认没有端口冲突：

```bash
netstat -ano | findstr ":8787"
```

### npm audit 有告警

运行：

```bash
npm run audit:prod
```

本项目开源目标是没有 critical/high 生产依赖告警。moderate 告警如无法立即安全升级，必须记录在 `SECURITY.md`。

## 8. 数据与重启

节点本地 block log 默认写到：

```text
apps/node/data/blocks.jsonl
```

这个目录被 `.gitignore` 忽略，不应提交。

节点重启时会从 block log replay。

## 9. 开发注意事项

- 核心状态机应保持确定性。
- 资金、价格、数量用 `bigint` fixed-point。
- 影响 replay/stateRoot 的改动必须加测试。
- 不要把 `Match` 当作用户交易；撮合是 `PlaceOrder` 的内部结果。
- 不要把 toy BFT 描述成真实 BFT。
