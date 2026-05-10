import { notional } from "./fixed.js";
import { requireBook, requireMarket } from "./state.js";
import type { CoreState, MarketId, Order, OrderBook, Side } from "./types.js";

export interface PriceLevel {
  priceTicks: bigint;
  sizeLots: bigint;
  orderCount: number;
}

export interface OrderBookSnapshot {
  market: MarketId;
  bids: PriceLevel[];
  asks: PriceLevel[];
}

export function ensureOrderBookIndexes(book: OrderBook): OrderBook {
  book.bidPriceIndex ??= sortedPriceKeys(book.bids, "BUY");
  book.askPriceIndex ??= sortedPriceKeys(book.asks, "SELL");
  return book;
}

export function rebuildOrderBookIndexes(book: OrderBook): OrderBook {
  book.bidPriceIndex = sortedPriceKeys(book.bids, "BUY");
  book.askPriceIndex = sortedPriceKeys(book.asks, "SELL");
  return book;
}

export function addOrderToBook(book: OrderBook, order: Order): void {
  ensureOrderBookIndexes(book);
  if (order.priceTicks === null) throw new Error("Market orders cannot rest on the book");
  const side = order.side === "BUY" ? book.bids : book.asks;
  const priceIndex = priceIndexForSide(book, order.side);
  const key = priceKey(order.priceTicks);
  const isNewPriceLevel = !side[key] || side[key].length === 0;
  side[key] ??= [];
  side[key].push(order.id);
  if (isNewPriceLevel) insertPriceKey(priceIndex, key, order.side);
  book.orders[order.id] = order;
}

export function removeOrderFromBook(book: OrderBook, orderId: string): Order {
  ensureOrderBookIndexes(book);
  const order = book.orders[orderId];
  if (!order) throw new Error(`Open order not found: ${orderId}`);
  if (order.priceTicks === null) throw new Error(`Open order has no price: ${orderId}`);

  const levels = order.side === "BUY" ? book.bids : book.asks;
  const priceIndex = priceIndexForSide(book, order.side);
  const key = priceKey(order.priceTicks);
  const queue = levels[key];
  if (!queue) throw new Error(`Order level missing for ${orderId}`);

  const index = queue.indexOf(orderId);
  if (index === -1) throw new Error(`Order queue missing ${orderId}`);
  queue.splice(index, 1);
  if (queue.length === 0) {
    delete levels[key];
    removePriceKey(priceIndex, key);
  }
  delete book.orders[orderId];
  return order;
}

export function getBestRestingOrder(book: OrderBook, takerSide: Side): Order | null {
  ensureOrderBookIndexes(book);
  const levels = takerSide === "BUY" ? book.asks : book.bids;
  const prices = takerSide === "BUY" ? book.askPriceIndex : book.bidPriceIndex;
  if (!prices) return null;

  while (prices.length > 0) {
    const bestPrice = prices[0];
    if (!bestPrice) return null;

    const queue = levels[bestPrice];
    if (!queue || queue.length === 0) {
      delete levels[bestPrice];
      prices.shift();
      continue;
    }

    while (queue.length > 0) {
      const firstOrderId = queue[0];
      if (!firstOrderId) {
        queue.shift();
        continue;
      }

      const order = book.orders[firstOrderId];
      if (order) return order;
      queue.shift();
    }

    delete levels[bestPrice];
    prices.shift();
  }

  return null;
}

export function crosses(takerSide: Side, takerPriceTicks: bigint | null, makerPriceTicks: bigint): boolean {
  if (takerPriceTicks === null) return true;
  return takerSide === "BUY" ? takerPriceTicks >= makerPriceTicks : takerPriceTicks <= makerPriceTicks;
}

export function getOpenOrdersForUser(state: CoreState, user: string): Order[] {
  return Object.values(state.books).flatMap((book) =>
    Object.values(book.orders).filter((order) => order.user === user)
  );
}

export function cancelAllOrdersForUser(state: CoreState, user: string): Order[] {
  const cancelled: Order[] = [];
  for (const book of Object.values(state.books)) {
    for (const order of Object.values({ ...book.orders })) {
      if (order.user === user) {
        cancelled.push(removeOrderFromBook(book, order.id));
      }
    }
  }
  return cancelled;
}

export function snapshotOrderBook(state: CoreState, market: MarketId, depth = 10): OrderBookSnapshot {
  const book = requireBook(state, market);
  ensureOrderBookIndexes(book);
  return {
    market,
    bids: aggregateLevels(book, "BUY", depth),
    asks: aggregateLevels(book, "SELL", depth)
  };
}

export function openOrderInitialMargin(state: CoreState, user: string): bigint {
  return getOpenOrdersForUser(state, user).reduce((total, order) => {
    const market = requireMarket(state, order.market);
    const referencePrice = order.priceTicks ?? market.markPriceTicks;
    return total + (notional(referencePrice, order.remainingLots) * market.initialMarginBps) / 10_000n;
  }, 0n);
}

function aggregateLevels(book: OrderBook, side: Side, depth: number): PriceLevel[] {
  ensureOrderBookIndexes(book);
  const source = side === "BUY" ? book.bids : book.asks;
  const priceIndex = side === "BUY" ? book.bidPriceIndex : book.askPriceIndex;
  const levels = (priceIndex ?? []).slice(0, depth).map((key) => {
    const orderIds = source[key] ?? [];
    const sizeLots = orderIds.reduce((total, orderId) => total + (book.orders[orderId]?.remainingLots ?? 0n), 0n);
    return {
      priceTicks: BigInt(key),
      sizeLots,
      orderCount: orderIds.length
    };
  });

  return levels;
}

function sortedPriceKeys(levels: Record<string, string[]>, side: Side): string[] {
  return Object.entries(levels)
    .filter(([, orderIds]) => orderIds.length > 0)
    .map(([key]) => key)
    .sort((left, right) => comparePriceKeys(left, right, side));
}

function priceIndexForSide(book: OrderBook, side: Side): string[] {
  const index = side === "BUY" ? book.bidPriceIndex : book.askPriceIndex;
  if (!index) throw new Error(`Missing ${side} price index`);
  return index;
}

function insertPriceKey(index: string[], key: string, side: Side): void {
  if (index.includes(key)) return;

  let low = 0;
  let high = index.length;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    const middleKey = index[middle];
    if (!middleKey) break;
    if (comparePriceKeys(key, middleKey, side) < 0) {
      high = middle;
    } else {
      low = middle + 1;
    }
  }

  index.splice(low, 0, key);
}

function removePriceKey(index: string[], key: string): void {
  const indexPosition = index.indexOf(key);
  if (indexPosition !== -1) index.splice(indexPosition, 1);
}

function comparePriceKeys(left: string, right: string, side: Side): number {
  const leftPrice = BigInt(left);
  const rightPrice = BigInt(right);
  if (leftPrice === rightPrice) return 0;
  if (side === "BUY") return leftPrice > rightPrice ? -1 : 1;
  return leftPrice < rightPrice ? -1 : 1;
}

function priceKey(value: bigint): string {
  return value.toString();
}
