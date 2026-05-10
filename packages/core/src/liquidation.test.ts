import { describe, expect, it } from "vitest";
import { accountRisk, buildBlock, createGenesisState, lots, price, usdc } from "./index.js";

describe("liquidation engine", () => {
  it("liquidates an account below maintenance margin", () => {
    let state = createGenesisState();
    state = buildBlock(
      state,
      [
        { type: "Deposit", id: "da", user: "alice", amount: usdc("1000") },
        { type: "Deposit", id: "db", user: "bob", amount: usdc("100000") },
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
          id: "long",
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
      [{ type: "OraclePriceUpdate", id: "crash", market: "BTC-PERP", markPriceTicks: price("94000") }],
      { proposer: "test", timestamp: 2 }
    ).state;

    expect(accountRisk(state, "alice").isLiquidatable).toBe(true);

    const result = buildBlock(
      state,
      [{ type: "LiquidateAccount", id: "liq", liquidator: "keeper", target: "alice" }],
      { proposer: "test", timestamp: 3 }
    );

    expect(result.block.events.some((event) => event.type === "Liquidated")).toBe(true);
    expect(result.state.accounts.alice?.positions["BTC-PERP"]).toBeUndefined();
    expect(result.state.insuranceFund).toBeGreaterThan(0n);
  });
});
