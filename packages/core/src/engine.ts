import { abs, minBigint, mulBps, notional } from "./fixed.js";
import {
  addOrderToBook,
  cancelAllOrdersForUser,
  crosses,
  getBestRestingOrder,
  removeOrderFromBook
} from "./orderbook.js";
import { applyPositionFill } from "./positions.js";
import { accountRisk, assertCanPlaceOrder } from "./risk.js";
import { cloneState, ensureAccount, requireBook, requireMarket } from "./state.js";
import type { CoreState, Event, Order, PlaceOrderTx, Tx } from "./types.js";

export interface TxContext {
  height: number;
  timestamp: number;
}

export function reduceTransaction(state: CoreState, tx: Tx, context: TxContext): { state: CoreState; events: Event[] } {
  const next = cloneState(state);
  try {
    const events = applyTransaction(next, tx, context);
    return { state: next, events };
  } catch (error) {
    return {
      state,
      events: [
        {
          type: "TxRejected",
          txId: tx.id,
          reason: error instanceof Error ? error.message : String(error)
        }
      ]
    };
  }
}

function applyTransaction(state: CoreState, tx: Tx, context: TxContext): Event[] {
  switch (tx.type) {
    case "Deposit":
      return applyDeposit(state, tx.id, tx.user, tx.amount);
    case "OraclePriceUpdate":
      return applyOraclePriceUpdate(state, tx.id, tx.market, tx.markPriceTicks);
    case "PlaceOrder":
      return applyPlaceOrder(state, tx, context);
    case "CancelOrder":
      return applyCancelOrder(state, tx.id, tx.user, tx.market, tx.orderId);
    case "LiquidateAccount":
      return applyLiquidation(state, tx.id, tx.liquidator, tx.target);
  }
}

function applyDeposit(state: CoreState, txId: string, user: string, amount: bigint): Event[] {
  if (amount <= 0n) throw new Error("Deposit amount must be positive");
  const account = ensureAccount(state, user);
  account.balance += amount;
  return [{ type: "Deposited", txId, user, amount, balance: account.balance }];
}

function applyOraclePriceUpdate(state: CoreState, txId: string, marketId: string, markPriceTicks: bigint): Event[] {
  if (markPriceTicks <= 0n) throw new Error("Mark price must be positive");
  const market = requireMarket(state, marketId);
  market.markPriceTicks = markPriceTicks;
  market.indexPriceTicks = markPriceTicks;
  return [{ type: "OraclePriceUpdated", txId, market: marketId, markPriceTicks }];
}

function applyPlaceOrder(state: CoreState, tx: PlaceOrderTx, context: TxContext): Event[] {
  const market = requireMarket(state, tx.market);
  const book = requireBook(state, tx.market);
  const account = ensureAccount(state, tx.user);

  if (book.orders[tx.id]) throw new Error(`Duplicate open order id: ${tx.id}`);
  if (tx.sizeLots < market.minOrderSizeLots) throw new Error("Order size below market minimum");
  if (tx.orderType === "LIMIT" && (!tx.priceTicks || tx.priceTicks <= 0n)) {
    throw new Error("Limit orders require a positive price");
  }

  const referencePrice = tx.priceTicks ?? market.markPriceTicks;
  assertCanPlaceOrder(state, account.address, tx.market, referencePrice, tx.sizeLots);

  const order: Order = {
    id: tx.id,
    user: tx.user,
    market: tx.market,
    side: tx.side,
    priceTicks: tx.orderType === "MARKET" ? null : tx.priceTicks ?? null,
    sizeLots: tx.sizeLots,
    remainingLots: tx.sizeLots,
    orderType: tx.orderType,
    timestamp: context.timestamp,
    sequence: state.nextOrderSequence++
  };

  const events: Event[] = [{ type: "OrderAccepted", txId: tx.id, order: structuredClone(order) as Order }];
  matchIncomingOrder(state, order, events, tx.id);

  if (order.remainingLots > 0n) {
    if (order.orderType === "LIMIT") {
      addOrderToBook(book, order);
      events.push({ type: "OrderRested", txId: tx.id, order: structuredClone(order) as Order });
    } else {
      events.push({
        type: "OrderExpired",
        txId: tx.id,
        orderId: order.id,
        user: order.user,
        market: order.market,
        unfilledLots: order.remainingLots
      });
    }
  }

  return events;
}

function matchIncomingOrder(state: CoreState, takerOrder: Order, events: Event[], txId: string): void {
  const book = requireBook(state, takerOrder.market);
  const takerAccount = ensureAccount(state, takerOrder.user);

  while (takerOrder.remainingLots > 0n) {
    const makerOrder = getBestRestingOrder(book, takerOrder.side);
    if (!makerOrder || makerOrder.priceTicks === null) break;
    if (!crosses(takerOrder.side, takerOrder.priceTicks, makerOrder.priceTicks)) break;

    const makerAccount = ensureAccount(state, makerOrder.user);
    const fillLots = minBigint(takerOrder.remainingLots, makerOrder.remainingLots);
    const tradePrice = makerOrder.priceTicks;

    applyPositionFill(takerAccount, takerOrder.market, takerOrder.side, fillLots, tradePrice);
    applyPositionFill(makerAccount, makerOrder.market, makerOrder.side, fillLots, tradePrice);

    takerOrder.remainingLots -= fillLots;
    makerOrder.remainingLots -= fillLots;

    events.push({
      type: "TradeExecuted",
      txId,
      tradeId: `T-${state.nextTradeSequence++}`,
      market: takerOrder.market,
      priceTicks: tradePrice,
      sizeLots: fillLots,
      taker: takerOrder.user,
      maker: makerOrder.user,
      takerSide: takerOrder.side,
      takerOrderId: takerOrder.id,
      makerOrderId: makerOrder.id
    });

    if (makerOrder.remainingLots === 0n) {
      removeOrderFromBook(book, makerOrder.id);
    }
  }
}

function applyCancelOrder(state: CoreState, txId: string, user: string, market: string, orderId: string): Event[] {
  const book = requireBook(state, market);
  const order = book.orders[orderId];
  if (!order) throw new Error(`Open order not found: ${orderId}`);
  if (order.user !== user) throw new Error(`Order ${orderId} belongs to ${order.user}`);

  const removed = removeOrderFromBook(book, orderId);
  return [
    {
      type: "OrderCancelled",
      txId,
      orderId,
      user,
      market,
      remainingLots: removed.remainingLots
    }
  ];
}

function applyLiquidation(state: CoreState, txId: string, liquidator: string, target: string): Event[] {
  const targetAccount = ensureAccount(state, target);
  const risk = accountRisk(state, target);
  if (!risk.isLiquidatable) {
    throw new Error(`Account ${target} is not liquidatable`);
  }

  cancelAllOrdersForUser(state, target);

  const closedLotsByMarket: Record<string, bigint> = {};
  let penaltyBase = 0n;
  for (const position of Object.values({ ...targetAccount.positions })) {
    const market = requireMarket(state, position.market);
    const closeLots = abs(position.sizeLots);
    const closeSide = position.sizeLots > 0n ? "SELL" : "BUY";
    penaltyBase += notional(market.markPriceTicks, closeLots);
    closedLotsByMarket[position.market] = closeLots;
    applyPositionFill(targetAccount, position.market, closeSide, closeLots, market.markPriceTicks);
  }

  const averagePenaltyBps = Object.values(state.markets)[0]?.liquidationPenaltyBps ?? 100n;
  const penalty = minBigint(maxAvailable(targetAccount.balance), mulBps(penaltyBase, averagePenaltyBps));
  targetAccount.balance -= penalty;
  state.insuranceFund += penalty;

  let badDebt = 0n;
  if (targetAccount.balance < 0n) {
    badDebt = -targetAccount.balance;
    state.badDebt += badDebt;
    targetAccount.balance = 0n;
  }

  ensureAccount(state, liquidator);
  return [
    {
      type: "Liquidated",
      txId,
      target,
      liquidator,
      closedLotsByMarket,
      penalty,
      badDebt
    }
  ];
}

function maxAvailable(balance: bigint): bigint {
  return balance > 0n ? balance : 0n;
}
