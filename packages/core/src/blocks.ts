import { hashObject } from "./canonical.js";
import { reduceTransaction } from "./engine.js";
import { cloneState, computeStateRoot } from "./state.js";
import type { Block, CoreState, Event, Tx } from "./types.js";

export interface BuildBlockOptions {
  proposer: string;
  timestamp?: number;
}

export function buildBlock(previousState: CoreState, txs: Tx[], options: BuildBlockOptions): { block: Block; state: CoreState } {
  const timestamp = options.timestamp ?? Date.now();
  const height = previousState.height + 1;
  let workingState = cloneState(previousState);
  const events: Event[] = [];

  for (const tx of txs) {
    const result = reduceTransaction(workingState, tx, { height, timestamp });
    workingState = result.state;
    events.push(...result.events);
  }

  workingState.height = height;
  const stateRoot = computeStateRoot(workingState);
  const partialBlock: Omit<Block, "blockHash"> = {
    height,
    prevHash: previousState.lastBlockHash,
    timestamp,
    proposer: options.proposer,
    txs,
    events,
    stateRoot
  };
  const blockHash = computeBlockHash(partialBlock);
  workingState.lastBlockHash = blockHash;

  return {
    block: {
      ...partialBlock,
      blockHash
    },
    state: workingState
  };
}

export function computeBlockHash(block: Omit<Block, "blockHash">): string {
  return hashObject(block);
}

export function verifyAndApplyBlock(previousState: CoreState, block: Block): { state: CoreState; ok: true } {
  if (block.prevHash !== previousState.lastBlockHash) {
    throw new Error(`Invalid prevHash at height ${block.height}`);
  }

  const rebuilt = buildBlock(previousState, block.txs, {
    proposer: block.proposer,
    timestamp: block.timestamp
  });

  if (rebuilt.block.stateRoot !== block.stateRoot) {
    throw new Error(`State root mismatch at height ${block.height}`);
  }
  if (rebuilt.block.blockHash !== block.blockHash) {
    throw new Error(`Block hash mismatch at height ${block.height}`);
  }

  return { state: rebuilt.state, ok: true };
}

export function replayBlocks(genesis: CoreState, blocks: Block[]): CoreState {
  return blocks.reduce((state, block) => verifyAndApplyBlock(state, block).state, genesis);
}
