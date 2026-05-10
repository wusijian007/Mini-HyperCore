import { describe, expect, it } from "vitest";
import { accountRisk, buildBlock, createGenesisState, lots, price, usdc } from "./index.js";

describe("perp margin and positions", () => {
  it("opens, marks, and closes a long with realized pnl", () => {
    let state = createGenesisState();
    state = buildBlock(
      state,
      [
        { type: "Deposit", id: "da", user: "alice", amount: usdc("10000") },
        { type: "Deposit", id: "db", user: "bob", amount: usdc("10000") },
        {
          type: "PlaceOrder",
          id: "ask",
          user: "bob",
          market: "BTC-PERP",
          side: "SELL",
          orderType: "LIMIT",
          priceTicks: price("100000"),
          sizeLots: lots("0.1")
        },
        {
          type: "PlaceOrder",
          id: "buy",
          user: "alice",
          market: "BTC-PERP",
          side: "BUY",
          orderType: "LIMIT",
          priceTicks: price("100000"),
          sizeLots: lots("0.1")
        }
      ],
      { proposer: "test", timestamp: 1 }
    ).state;

    state = buildBlock(
      state,
      [{ type: "OraclePriceUpdate", id: "mark", market: "BTC-PERP", markPriceTicks: price("101000") }],
      { proposer: "test", timestamp: 2 }
    ).state;

    expect(accountRisk(state, "alice").unrealizedPnl).toEqual(usdc("100"));

    state = buildBlock(
      state,
      [
        {
          type: "PlaceOrder",
          id: "bid",
          user: "bob",
          market: "BTC-PERP",
          side: "BUY",
          orderType: "LIMIT",
          priceTicks: price("101000"),
          sizeLots: lots("0.1")
        },
        {
          type: "PlaceOrder",
          id: "sell-close",
          user: "alice",
          market: "BTC-PERP",
          side: "SELL",
          orderType: "LIMIT",
          priceTicks: price("101000"),
          sizeLots: lots("0.1")
        }
      ],
      { proposer: "test", timestamp: 3 }
    ).state;

    expect(state.accounts.alice?.positions["BTC-PERP"]).toBeUndefined();
    expect(state.accounts.alice?.balance).toEqual(usdc("10100"));
  });

  it("supports reversing from long to short", () => {
    let state = createGenesisState();
    state = buildBlock(
      state,
      [
        { type: "Deposit", id: "da", user: "alice", amount: usdc("50000") },
        { type: "Deposit", id: "db", user: "bob", amount: usdc("50000") },
        {
          type: "PlaceOrder",
          id: "ask",
          user: "bob",
          market: "BTC-PERP",
          side: "SELL",
          orderType: "LIMIT",
          priceTicks: price("100000"),
          sizeLots: lots("0.1")
        },
        {
          type: "PlaceOrder",
          id: "buy",
          user: "alice",
          market: "BTC-PERP",
          side: "BUY",
          orderType: "LIMIT",
          priceTicks: price("100000"),
          sizeLots: lots("0.1")
        },
        {
          type: "PlaceOrder",
          id: "bid",
          user: "bob",
          market: "BTC-PERP",
          side: "BUY",
          orderType: "LIMIT",
          priceTicks: price("100000"),
          sizeLots: lots("0.2")
        },
        {
          type: "PlaceOrder",
          id: "reverse",
          user: "alice",
          market: "BTC-PERP",
          side: "SELL",
          orderType: "LIMIT",
          priceTicks: price("100000"),
          sizeLots: lots("0.2")
        }
      ],
      { proposer: "test", timestamp: 1 }
    ).state;

    expect(state.accounts.alice?.positions["BTC-PERP"]?.sizeLots).toEqual(-lots("0.1"));
  });
});
