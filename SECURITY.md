# Security Policy / 安全政策

> English summary: Mini HyperCore is an educational local demo. It does not handle real funds and must not be exposed as production financial infrastructure.

Mini HyperCore 是教学型本地 demo，不处理真实资金，不适合公网部署，也不提供生产级交易、共识或风控安全保证。

## Supported Version / 支持版本

| Version | Supported |
|---|---|
| `v0.1.0-alpha` | Best-effort educational support |

Only the latest alpha branch is supported on a best-effort basis.

## Reporting a Vulnerability / 漏洞报告

If you find a vulnerability:

1. Do not publish exploitable details in a public issue.
2. Open a private vulnerability report on GitHub if the repository has that feature enabled.
3. If private reporting is not available, open a minimal public issue saying that you have a security report, without exploit details.

如果你发现安全问题：

1. 请不要在公开 issue 中发布可利用细节。
2. 如果 GitHub 仓库启用了 private vulnerability reporting，请优先使用该功能。
3. 如果没有启用，请只创建一个不含利用细节的简短 issue，说明你有安全报告。

## Security Boundaries / 安全边界

This project is intentionally limited:

- No real funds.
- No real private keys.
- No custody.
- No bridge.
- No production validator network.
- No production BFT.
- No guarantee of financial correctness.
- No guarantee of latency, throughput, or exchange-grade risk controls.

本项目仅适合本地学习，不应直接暴露到公网。默认 API 绑定本地地址 `127.0.0.1`，如手动修改 `HOST` 暴露服务，风险由运行者自行承担。

## Dependency Policy / 依赖安全策略

Before an open-source release, run:

```bash
npm run audit:prod
```

Release target:

- No critical production dependency findings.
- No high production dependency findings.
- Moderate findings must be documented here if they cannot be safely upgraded yet.

## Known Advisories / 已知告警

Current status after the open-source hardening pass:

- Critical: none.
- High: none.
- Moderate: two production audit entries currently reported through Next.js internal PostCSS.

Known moderate advisory:

| Package | Advisory | Current handling |
|---|---|---|
| `postcss` via `next` | `GHSA-qx2v-qp2m-jg93`, XSS via CSS stringify output in PostCSS versions `<8.5.10` | The app is a local teaching UI and does not process untrusted user-authored CSS. Root `postcss` is overridden to `^8.5.10`; Next currently carries its own `postcss@8.4.31`, so this remains documented until a safe Next upgrade resolves it. |

The Fastify high advisory present in the initial assessment was addressed by upgrading Fastify and the WebSocket plugin.

If an advisory appears in a dependency that only affects production deployment paths not used by this local demo, the project may temporarily document the risk while keeping the educational release available. Critical and high production advisories should block a release unless there is a clear documented non-applicability reason.

## Out of Scope / 不在安全承诺范围内

The following are out of scope for this educational project:

- Loss of real assets connected by a fork or modification.
- Public deployment incidents caused by exposing the local API.
- MEV protection.
- Exchange-grade abuse prevention.
- Production consensus attacks.
- Economic attacks against simplified margin or liquidation logic.
