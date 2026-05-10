import { BPS, abs, maxBigint, mulBps, notional, pnlForSignedSize } from "./fixed.js";
import { openOrderInitialMargin } from "./orderbook.js";
import { ensureAccount, requireMarket } from "./state.js";
import type { Account, AccountRisk, CoreState, Market, Position } from "./types.js";

export function unrealizedPnlForPosition(market: Market, position: Position): bigint {
  return pnlForSignedSize(position.entryPriceTicks, market.markPriceTicks, position.sizeLots);
}

export function accountRisk(state: CoreState, user: string): AccountRisk {
  const account = ensureAccount(state, user);
  let unrealizedPnl = 0n;
  let initialMargin = 0n;
  let maintenanceMargin = 0n;
  const liquidationPriceTicksByMarket: AccountRisk["liquidationPriceTicksByMarket"] = {};

  for (const position of Object.values(account.positions)) {
    const market = requireMarket(state, position.market);
    const positionNotional = notional(market.markPriceTicks, position.sizeLots);
    unrealizedPnl += unrealizedPnlForPosition(market, position);
    initialMargin += mulBps(positionNotional, market.initialMarginBps);
    maintenanceMargin += mulBps(positionNotional, market.maintenanceMarginBps);
    liquidationPriceTicksByMarket[position.market] = estimateLiquidationPrice(account, market, position);
  }

  const openMargin = openOrderInitialMargin(state, user);
  const equity = account.balance + unrealizedPnl;
  const freeCollateral = equity - initialMargin - openMargin;

  return {
    user,
    balance: account.balance,
    unrealizedPnl,
    equity,
    initialMargin,
    openOrderInitialMargin: openMargin,
    maintenanceMargin,
    freeCollateral,
    isLiquidatable: maintenanceMargin > 0n && equity < maintenanceMargin,
    liquidationPriceTicksByMarket
  };
}

export function assertCanPlaceOrder(
  state: CoreState,
  user: string,
  marketId: string,
  referencePriceTicks: bigint,
  sizeLots: bigint
): void {
  const market = requireMarket(state, marketId);
  const requiredMargin = mulBps(notional(referencePriceTicks, sizeLots), market.initialMarginBps);
  const risk = accountRisk(state, user);
  if (risk.freeCollateral < requiredMargin) {
    throw new Error(
      `Insufficient free collateral: required ${requiredMargin.toString()}, available ${risk.freeCollateral.toString()}`
    );
  }
}

function estimateLiquidationPrice(account: Account, market: Market, position: Position): bigint | null {
  const sizeLots = abs(position.sizeLots);
  if (sizeLots === 0n) return null;

  const entryNotional = notional(position.entryPriceTicks, sizeLots);
  if (position.sizeLots > 0n) {
    const numerator = entryNotional - account.balance;
    if (numerator <= 0n) return 0n;
    return (numerator * 1_000_000n * BPS) / (sizeLots * (BPS - market.maintenanceMarginBps));
  }

  const numerator = maxBigint(account.balance + entryNotional, 0n);
  return (numerator * 1_000_000n * BPS) / (sizeLots * (BPS + market.maintenanceMarginBps));
}
