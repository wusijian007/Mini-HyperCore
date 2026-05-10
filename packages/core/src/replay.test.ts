import { describe, expect, it } from "vitest";
import fc from "fast-check";
import { buildBlock, computeStateRoot, createGenesisState, lots, price, replayBlocks, ToyBftCluster, usdc } from "./index.js";

describe("blocks and replay", () => {
  it("replays blocks to the same state root", () => {
    let state = createGenesisState();
    const blocks = [];

    let result = buildBlock(
      state,
      [
        { type: "Deposit", id: "d1", user: "alice", amount: usdc("10000") },
        { type: "Deposit", id: "d2", user: "bob", amount: usdc("10000") }
      ],
      { proposer: "node-a", timestamp: 1 }
    );
    blocks.push(result.block);
    state = result.state;

    result = buildBlock(
      state,
      [
        {
          type: "PlaceOrder",
          id: "ask",
          user: "bob",
          market: "BTC-PERP",
          side: "SELL",
          orderType: "LIMIT",
          priceTicks: price("100000"),
          sizeLots: lots("0.01")
        },
        {
          type: "PlaceOrder",
          id: "buy",
          user: "alice",
          market: "BTC-PERP",
          side: "BUY",
          orderType: "LIMIT",
          priceTicks: price("100000"),
          sizeLots: lots("0.01")
        }
      ],
      { proposer: "node-a", timestamp: 2 }
    );
    blocks.push(result.block);
    state = result.state;

    const replayed = replayBlocks(createGenesisState(), blocks);
    expect(computeStateRoot(replayed)).toEqual(computeStateRoot(state));
    expect(replayed.lastBlockHash).toEqual(state.lastBlockHash);
  });

  it("keeps three toy replicas on the same state root", () => {
    const cluster = new ToyBftCluster();
    cluster.submitToLeader({ type: "Deposit", id: "d1", user: "alice", amount: usdc("10000") });
    cluster.submitToLeader({ type: "Deposit", id: "d2", user: "bob", amount: usdc("10000") });
    const result = cluster.produceAndReplicate(10, 1);
    expect(result.finalized).toBe(true);

    const roots = cluster.nodes.map((node) => computeStateRoot(node.state));
    expect(new Set(roots).size).toBe(1);
  });

  it("has deterministic roots for generated deposit batches", () => {
    fc.assert(
      fc.property(fc.array(fc.integer({ min: 1, max: 1000 }), { minLength: 1, maxLength: 20 }), (amounts) => {
        const txs = amounts.map((amount, index) => ({
          type: "Deposit" as const,
          id: `deposit-${index}`,
          user: `user-${index % 3}`,
          amount: usdc(String(amount))
        }));
        const first = buildBlock(createGenesisState(), txs, { proposer: "node-a", timestamp: 1 });
        const second = buildBlock(createGenesisState(), txs, { proposer: "node-a", timestamp: 1 });
        expect(first.block.stateRoot).toEqual(second.block.stateRoot);
        expect(first.block.blockHash).toEqual(second.block.blockHash);
      })
    );
  });
});
