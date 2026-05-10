import { abs, minBigint, sign } from "./fixed.js";
import type { Account, MarketId, Side } from "./types.js";

export interface PositionFillResult {
  realizedPnl: bigint;
  newSizeLots: bigint;
  newEntryPriceTicks: bigint;
}

export function applyPositionFill(
  account: Account,
  market: MarketId,
  side: Side,
  fillLots: bigint,
  priceTicks: bigint
): PositionFillResult {
  if (fillLots <= 0n) throw new Error("Fill size must be positive");

  const deltaLots = side === "BUY" ? fillLots : -fillLots;
  const existing = account.positions[market] ?? {
    market,
    sizeLots: 0n,
    entryPriceTicks: 0n,
    realizedPnl: 0n
  };

  const oldSize = existing.sizeLots;
  const oldEntry = existing.entryPriceTicks;
  let realizedPnl = 0n;
  let newSize = oldSize + deltaLots;
  let newEntry = oldEntry;

  if (oldSize === 0n || sign(oldSize) === sign(deltaLots)) {
    const totalLots = abs(oldSize) + abs(deltaLots);
    newEntry =
      totalLots === 0n ? 0n : (oldEntry * abs(oldSize) + priceTicks * abs(deltaLots)) / totalLots;
  } else {
    const closingLots = minBigint(abs(oldSize), abs(deltaLots));
    realizedPnl =
      oldSize > 0n
        ? ((priceTicks - oldEntry) * closingLots) / 1_000_000n
        : ((oldEntry - priceTicks) * closingLots) / 1_000_000n;

    if (newSize === 0n) {
      newEntry = 0n;
    } else if (sign(newSize) === sign(oldSize)) {
      newEntry = oldEntry;
    } else {
      newEntry = priceTicks;
    }
  }

  account.balance += realizedPnl;

  if (newSize === 0n) {
    delete account.positions[market];
  } else {
    account.positions[market] = {
      market,
      sizeLots: newSize,
      entryPriceTicks: newEntry,
      realizedPnl: existing.realizedPnl + realizedPnl
    };
  }

  return {
    realizedPnl,
    newSizeLots: newSize,
    newEntryPriceTicks: newEntry
  };
}
