# Mini HyperCore Open Source Checklist

> English summary: This checklist tracks what must be true before publishing Mini HyperCore as a GitHub-only `v0.1.0-alpha` educational release.

本文档用于开源前逐项检查。

## 1. Legal / 许可证与免责声明

- [x] `LICENSE` 使用 MIT。
- [x] `DISCLAIMER.md` 明确无 Hyperliquid 官方隶属关系。
- [x] `DISCLAIMER.md` 明确不构成金融建议。
- [x] `DISCLAIMER.md` 明确不处理真实资金。
- [x] README 明确 `not production ready`。

## 2. Community / 社区治理

- [x] `CONTRIBUTING.md`。
- [x] `CODE_OF_CONDUCT.md`。
- [x] `SECURITY.md`。
- [x] Issue templates。
- [x] PR template。
- [x] Roadmap。
- [x] Changelog。

## 3. Documentation / 文档

- [x] README 中英双语入口。
- [x] Quick Start。
- [x] API reference。
- [x] Development guide。
- [x] Benchmark report。
- [x] System evaluation report。
- [x] Project structure document。
- [x] Project review document。

## 4. Engineering / 工程质量

开源前运行：

```bash
npm install
npm run typecheck
npm test
npm run build
npm run bench
npm run audit:prod
```

目标：

- [x] TypeScript check passed。
- [x] Vitest passed。
- [x] Build passed。
- [x] Bench produced all four benchmark groups。
- [x] `audit:prod` has no critical/high advisories。
- [x] Any remaining moderate advisories are documented in `SECURITY.md`。

当前备注：关闭残留 dev server / esbuild 进程后，`npm ci` 已通过。`npm run check`、`npm run bench`、`npm run audit:prod` 已通过。

## 5. GitHub Automation / GitHub 自动化

- [x] CI workflow。
- [x] Manual benchmark workflow。
- [x] Dependabot npm updates。
- [x] Dependabot GitHub Actions updates。

## 6. Repository Hygiene / 仓库清理

不应提交：

- [ ] `node_modules/`
- [ ] `.next/`
- [ ] `dist/`
- [ ] `*.tsbuildinfo`
- [ ] `apps/node/data/`
- [ ] `*.log`
- [ ] `.env*`

## 7. Release / 发布

建议 GitHub topics：

- `educational`
- `trading-state-machine`
- `orderbook`
- `perpetual-futures`
- `blockchain-learning`
- `typescript`
- `not-production-ready`

Release plan:

- [ ] Initialize git repo if needed。
- [ ] Create initial commit。
- [ ] Push to GitHub。
- [ ] Enable Dependabot alerts。
- [ ] Enable private vulnerability reporting。
- [ ] Create tag `v0.1.0-alpha`。
- [ ] Use `CHANGELOG.md` as release notes。

## 8. Open Source Positioning / 开源定位

公开描述应保持：

```text
Mini HyperCore is an educational trading state machine chain demo.
It is not production ready and does not handle real funds.
```

不要写：

- 生产级交易所。
- 真实 BFT 安全性。
- 可用于真实资金。
- Hyperliquid 官方实现。
