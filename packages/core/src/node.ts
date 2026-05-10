import { buildBlock, verifyAndApplyBlock } from "./blocks.js";
import { createGenesisState } from "./state.js";
import type { Block, CoreState, Tx } from "./types.js";

export class Mempool {
  private readonly txs: Tx[] = [];

  add(tx: Tx): void {
    if (this.txs.some((pending) => pending.id === tx.id)) {
      throw new Error(`Duplicate mempool tx: ${tx.id}`);
    }
    this.txs.push(tx);
  }

  drain(maxTxs = Number.POSITIVE_INFINITY): Tx[] {
    return this.txs.splice(0, maxTxs);
  }

  size(): number {
    return this.txs.length;
  }
}

export class MiniCoreNode {
  readonly id: string;
  readonly mempool = new Mempool();
  readonly blocks: Block[] = [];
  state: CoreState;

  constructor(id: string, genesis: CoreState = createGenesisState()) {
    this.id = id;
    this.state = structuredClone(genesis) as CoreState;
  }

  submit(tx: Tx): void {
    this.mempool.add(tx);
  }

  produceBlock(maxTxs = 500, timestamp = Date.now()): Block {
    const txs = this.mempool.drain(maxTxs);
    const { block, state } = buildBlock(this.state, txs, { proposer: this.id, timestamp });
    this.state = state;
    this.blocks.push(block);
    return block;
  }

  receiveBlock(block: Block): void {
    const result = verifyAndApplyBlock(this.state, block);
    this.state = result.state;
    this.blocks.push(block);
  }
}

export class ToyBftCluster {
  readonly nodes: MiniCoreNode[];

  constructor(nodeIds = ["node-a", "node-b", "node-c"]) {
    const genesis = createGenesisState();
    this.nodes = nodeIds.map((id) => new MiniCoreNode(id, genesis));
  }

  leader(): MiniCoreNode {
    const leader = this.nodes[0];
    if (!leader) throw new Error("Cluster has no nodes");
    return leader;
  }

  submitToLeader(tx: Tx): void {
    this.leader().submit(tx);
  }

  produceAndReplicate(maxTxs = 500, timestamp = Date.now()): { block: Block; votes: number; finalized: boolean } {
    const block = this.leader().produceBlock(maxTxs, timestamp);
    let votes = 1;

    for (const replica of this.nodes.slice(1)) {
      replica.receiveBlock(block);
      votes += 1;
    }

    return {
      block,
      votes,
      finalized: votes * 3 > this.nodes.length * 2
    };
  }
}
