import { describe, expect, it } from "vitest";
import {
  buildBlock,
  computeStateRoot,
  createGenesisState,
  getBestRestingOrder,
  lots,
  price,
  snapshotOrderBook,
  usdc
} from "./index.js";

describe("order book and matching", () => {
  it("matches by price priority then time priority", () => {
    let state = createGenesisState();
    state = buildBlock(
      state,
      [
        { type: "Deposit", id: "d1", user: "alice", amount: usdc("100000") },
        { type: "Deposit", id: "d2", user: "bob", amount: usdc("100000") },
        { type: "Deposit", id: "d3", user: "carol", amount: usdc("100000") }
      ],
      { proposer: "test", timestamp: 1 }
    ).state;

    state = buildBlock(
      state,
      [
        {
          type: "PlaceOrder",
          id: "ask-late-better",
          user: "bob",
          market: "BTC-PERP",
          side: "SELL",
          orderType: "LIMIT",
          priceTicks: price("100010"),
          sizeLots: lots("0.01")
        },
        {
          type: "PlaceOrder",
          id: "ask-early",
          user: "carol",
          market: "BTC-PERP",
          side: "SELL",
          orderType: "LIMIT",
          priceTicks: price("100020"),
          sizeLots: lots("0.01")
        },
        {
          type: "PlaceOrder",
          id: "ask-late",
          user: "bob",
          market: "BTC-PERP",
          side: "SELL",
          orderType: "LIMIT",
          priceTicks: price("100020"),
          sizeLots: lots("0.01")
        }
      ],
      { proposer: "test", timestamp: 2 }
    ).state;

    const result = buildBlock(
      state,
      [
        {
          type: "PlaceOrder",
          id: "cross",
          user: "alice",
          market: "BTC-PERP",
          side: "BUY",
          orderType: "LIMIT",
          priceTicks: price("100020"),
          sizeLots: lots("0.02")
        }
      ],
      { proposer: "test", timestamp: 3 }
    );

    const trades = result.block.events.filter((event) => event.type === "TradeExecuted");
    expect(trades).toHaveLength(2);
    expect(trades[0]).toMatchObject({ makerOrderId: "ask-late-better" });
    expect(trades[1]).toMatchObject({ makerOrderId: "ask-early" });
    expect(result.state.books["BTC-PERP"]?.orders["ask-late"]?.remainingLots).toEqual(lots("0.01"));
  });

  it("removes cancelled orders from the book", () => {
    let state = createGenesisState();
    state = buildBlock(
      state,
      [
        { type: "Deposit", id: "d1", user: "alice", amount: usdc("100000") },
        {
          type: "PlaceOrder",
          id: "bid",
          user: "alice",
          market: "BTC-PERP",
          side: "BUY",
          orderType: "LIMIT",
          priceTicks: price("99000"),
          sizeLots: lots("0.01")
        }
      ],
      { proposer: "test", timestamp: 1 }
    ).state;

    state = buildBlock(
      state,
      [{ type: "CancelOrder", id: "cancel", user: "alice", market: "BTC-PERP", orderId: "bid" }],
      { proposer: "test", timestamp: 2 }
    ).state;

    expect(snapshotOrderBook(state, "BTC-PERP").bids).toHaveLength(0);
    expect(state.books["BTC-PERP"]?.orders["bid"]).toBeUndefined();
  });

  it("moves the best price through the ordered index after a level is filled", () => {
    let state = createGenesisState();
    state = buildBlock(
      state,
      [
        { type: "Deposit", id: "d1", user: "alice", amount: usdc("100000") },
        { type: "Deposit", id: "d2", user: "bob", amount: usdc("100000") },
        { type: "Deposit", id: "d3", user: "carol", amount: usdc("100000") },
        {
          type: "PlaceOrder",
          id: "ask-best",
          user: "bob",
          market: "BTC-PERP",
          side: "SELL",
          orderType: "LIMIT",
          priceTicks: price("100010"),
          sizeLots: lots("0.01")
        },
        {
          type: "PlaceOrder",
          id: "ask-next",
          user: "carol",
          market: "BTC-PERP",
          side: "SELL",
          orderType: "LIMIT",
          priceTicks: price("100020"),
          sizeLots: lots("0.01")
        },
        {
          type: "PlaceOrder",
          id: "take-best",
          user: "alice",
          market: "BTC-PERP",
          side: "BUY",
          orderType: "LIMIT",
          priceTicks: price("100010"),
          sizeLots: lots("0.01")
        }
      ],
      { proposer: "test", timestamp: 1 }
    ).state;

    const bestAsk = snapshotOrderBook(state, "BTC-PERP").asks[0];
    expect(bestAsk?.priceTicks).toEqual(price("100020"));
    expect(state.books["BTC-PERP"]?.askPriceIndex).toEqual([price("100020").toString()]);
  });

  it("keeps the best level after a partial fill", () => {
    let state = createGenesisState();
    state = buildBlock(
      state,
      [
        { type: "Deposit", id: "d1", user: "alice", amount: usdc("100000") },
        { type: "Deposit", id: "d2", user: "bob", amount: usdc("100000") },
        {
          type: "PlaceOrder",
          id: "ask",
          user: "bob",
          market: "BTC-PERP",
          side: "SELL",
          orderType: "LIMIT",
          priceTicks: price("100010"),
          sizeLots: lots("0.02")
        },
        {
          type: "PlaceOrder",
          id: "partial-take",
          user: "alice",
          market: "BTC-PERP",
          side: "BUY",
          orderType: "LIMIT",
          priceTicks: price("100010"),
          sizeLots: lots("0.01")
        }
      ],
      { proposer: "test", timestamp: 1 }
    ).state;

    const bestAsk = snapshotOrderBook(state, "BTC-PERP").asks[0];
    expect(bestAsk?.priceTicks).toEqual(price("100010"));
    expect(bestAsk?.sizeLots).toEqual(lots("0.01"));
    expect(state.books["BTC-PERP"]?.askPriceIndex).toEqual([price("100010").toString()]);
  });

  it("rebuilds indexes for legacy books that do not contain derived indexes", () => {
    let state = createGenesisState();
    state = buildBlock(
      state,
      [
        { type: "Deposit", id: "d1", user: "alice", amount: usdc("100000") },
        {
          type: "PlaceOrder",
          id: "bid-low",
          user: "alice",
          market: "BTC-PERP",
          side: "BUY",
          orderType: "LIMIT",
          priceTicks: price("99000"),
          sizeLots: lots("0.01")
        },
        {
          type: "PlaceOrder",
          id: "bid-high",
          user: "alice",
          market: "BTC-PERP",
          side: "BUY",
          orderType: "LIMIT",
          priceTicks: price("99100"),
          sizeLots: lots("0.01")
        }
      ],
      { proposer: "test", timestamp: 1 }
    ).state;

    const legacyBook = state.books["BTC-PERP"];
    if (!legacyBook) throw new Error("missing test book");
    delete legacyBook.bidPriceIndex;
    delete legacyBook.askPriceIndex;

    expect(getBestRestingOrder(legacyBook, "SELL")?.id).toBe("bid-high");
    expect(legacyBook.bidPriceIndex).toEqual([price("99100").toString(), price("99000").toString()]);
  });

  it("does not include derived price indexes in the state root", () => {
    let state = createGenesisState();
    state = buildBlock(
      state,
      [
        { type: "Deposit", id: "d1", user: "alice", amount: usdc("100000") },
        {
          type: "PlaceOrder",
          id: "bid",
          user: "alice",
          market: "BTC-PERP",
          side: "BUY",
          orderType: "LIMIT",
          priceTicks: price("99000"),
          sizeLots: lots("0.01")
        }
      ],
      { proposer: "test", timestamp: 1 }
    ).state;

    const indexedRoot = computeStateRoot(state);
    const stripped = structuredClone(state);
    const strippedBook = stripped.books["BTC-PERP"];
    if (!strippedBook) throw new Error("missing stripped book");
    strippedBook.bidPriceIndex = ["1", "2", "3"];
    strippedBook.askPriceIndex = ["4", "5", "6"];

    expect(computeStateRoot(stripped)).toEqual(indexedRoot);
  });
});
