import { hashObject } from "./canonical.js";
import { lots, price } from "./fixed.js";
import type { Account, CoreState, Market, MarketId, OrderBook } from "./types.js";

export const DEFAULT_MARKET_ID: MarketId = "BTC-PERP";

export function createDefaultMarket(): Market {
  return {
    id: DEFAULT_MARKET_ID,
    baseSymbol: "BTC",
    quoteSymbol: "USDC",
    markPriceTicks: price("100000"),
    indexPriceTicks: price("100000"),
    initialMarginBps: 1_000n,
    maintenanceMarginBps: 500n,
    liquidationPenaltyBps: 100n,
    minOrderSizeLots: lots("0.001")
  };
}

export function createEmptyBook(market: MarketId): OrderBook {
  return {
    market,
    bids: {},
    asks: {},
    orders: {},
    bidPriceIndex: [],
    askPriceIndex: []
  };
}

export function createGenesisState(chainId = "mini-hypercore-local"): CoreState {
  const market = createDefaultMarket();
  return {
    chainId,
    height: 0,
    lastBlockHash: hashObject({ chainId, genesis: true }),
    accounts: {},
    markets: {
      [market.id]: market
    },
    books: {
      [market.id]: createEmptyBook(market.id)
    },
    insuranceFund: 0n,
    badDebt: 0n,
    nextOrderSequence: 1,
    nextTradeSequence: 1
  };
}

export function cloneState(state: CoreState): CoreState {
  return structuredClone(state) as CoreState;
}

export function ensureAccount(state: CoreState, address: string): Account {
  state.accounts[address] ??= {
    address,
    balance: 0n,
    positions: {}
  };
  return state.accounts[address];
}

export function requireMarket(state: CoreState, market: MarketId): Market {
  const found = state.markets[market];
  if (!found) throw new Error(`Unknown market: ${market}`);
  return found;
}

export function requireBook(state: CoreState, market: MarketId): OrderBook {
  const found = state.books[market];
  if (!found) throw new Error(`Unknown order book: ${market}`);
  return found;
}

export function tradingStateForRoot(state: CoreState): unknown {
  return {
    chainId: state.chainId,
    accounts: state.accounts,
    markets: state.markets,
    books: Object.fromEntries(
      Object.entries(state.books).map(([market, book]) => [
        market,
        {
          market: book.market,
          bids: book.bids,
          asks: book.asks,
          orders: book.orders
        }
      ])
    ),
    insuranceFund: state.insuranceFund,
    badDebt: state.badDebt,
    nextOrderSequence: state.nextOrderSequence,
    nextTradeSequence: state.nextTradeSequence
  };
}

export function computeStateRoot(state: CoreState): string {
  return hashObject(tradingStateForRoot(state));
}
