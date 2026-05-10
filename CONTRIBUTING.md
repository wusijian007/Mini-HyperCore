# Contributing to Mini HyperCore

> English summary: Contributions are welcome. This is an educational project, so clarity, determinism, tests, and documentation matter more than adding many features quickly.

欢迎贡献 Mini HyperCore。这个项目的目标是帮助社区学习交易状态机链，因此我们更重视：

- 代码可读性。
- 状态转换确定性。
- 可重放测试。
- 清楚的文档。
- 明确的安全边界。

## Project Scope / 项目范围

适合贡献：

- Core state machine correctness.
- Order book, matching, margin, liquidation, replay tests.
- Documentation and diagrams.
- Local development experience.
- Teaching benchmarks.
- Non-production toy consensus learning modules.

暂不接受：

- Real funds.
- Mainnet or production deployment code.
- Bridges, EVM integration, or custody.
- Claims that the project is production safe.
- Large rewrites without a prior issue.

## Setup / 环境

Requirements:

- Node.js `>=22`
- npm `>=10`

```bash
npm install
npm run check
```

Windows PowerShell users may use `npm.cmd`.

## Development Commands / 开发命令

```bash
npm run dev:node
npm run dev:web
npm run scenario
npm run bench
npm run audit:prod
```

Before opening a pull request, run:

```bash
npm run typecheck
npm test
npm run build
```

For dependency or security related changes, also run:

```bash
npm run audit:prod
```

## Pull Requests / PR 流程

PR should include:

- What changed.
- Why it changed.
- How it was tested.
- Whether replay/stateRoot behavior changed.
- Whether API, WS, transaction, or block format changed.

Keep PRs small. Prefer one focused change per PR.

## Code Style / 代码风格

- Use TypeScript strict types.
- Use `bigint` fixed-point values for price, size, and USDC state.
- Do not use JS `number` for money-like state transitions.
- Keep canonical state deterministic.
- Do not add random, time-based, or environment-based behavior inside core reducers.
- Add tests for matching, margin, liquidation, and replay whenever behavior changes.

## Documentation / 文档贡献

文档可以使用中文、英文或中英双语。面向新用户的入口文档优先保持中英双语。

When changing behavior, update the relevant docs:

- `README.md`
- `docs/API_REFERENCE_zh-CN.md`
- `docs/DEVELOPMENT_GUIDE_zh-CN.md`
- `docs/BENCHMARKS_zh-CN.md`
- `docs/SYSTEM_EVALUATION_REPORT_zh-CN.md`

## Security / 安全

Do not report security issues through public issues if they include exploitable details. See [SECURITY.md](SECURITY.md).
