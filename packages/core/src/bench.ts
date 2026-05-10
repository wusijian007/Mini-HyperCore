import { createGenesisState, lots, MiniCoreNode, price, replayBlocks, usdc, type Tx } from "./index.js";

const INSERT_COUNT = Number(process.env.BENCH_INSERT_COUNT ?? 2_000);
const SWEEP_LEVELS = Number(process.env.BENCH_SWEEP_LEVELS ?? 2_000);
const CANCEL_COUNT = Number(process.env.BENCH_CANCEL_COUNT ?? 2_000);

const insertNode = createSeededNode("insert-node");
const insertTxs = restingSellOrders("insert", INSERT_COUNT);
insertTxs.forEach((tx) => insertNode.submit(tx));
const insertBlock = measure("resting insert", INSERT_COUNT, () => insertNode.produceBlock(INSERT_COUNT, 2));

const sweepNode = createSeededNode("sweep-node");
restingSellOrders("sweep", SWEEP_LEVELS).forEach((tx) => sweepNode.submit(tx));
sweepNode.produceBlock(SWEEP_LEVELS, 2);
sweepNode.submit({
  type: "PlaceOrder",
  id: "bench-sweep-taker",
  user: "taker",
  market: "BTC-PERP",
  side: "BUY",
  orderType: "MARKET",
  sizeLots: lots(String(SWEEP_LEVELS / 1_000))
});
const sweepBlock = measure("sweep match", SWEEP_LEVELS, () => sweepNode.produceBlock(1, 3));

const cancelNode = createSeededNode("cancel-node");
restingSellOrders("cancel", CANCEL_COUNT).forEach((tx) => cancelNode.submit(tx));
cancelNode.produceBlock(CANCEL_COUNT, 2);
for (let index = 0; index < CANCEL_COUNT; index += 1) {
  cancelNode.submit({
    type: "CancelOrder",
    id: `bench-cancel-${index}`,
    user: "maker",
    market: "BTC-PERP",
    orderId: `cancel-order-${index}`
  });
}
const cancelBlock = measure("cancel existing", CANCEL_COUNT, () => cancelNode.produceBlock(CANCEL_COUNT, 3));

const replayTxCount = cancelNode.blocks.reduce((total, block) => total + block.txs.length, 0);
measure("replay", replayTxCount, () => replayBlocks(createGenesisState(), cancelNode.blocks));

console.log(
  [
    `summary: insertRoot=${insertBlock.stateRoot.slice(0, 8)}`,
    `sweepTrades=${sweepBlock.events.filter((event) => event.type === "TradeExecuted").length}`,
    `cancelEvents=${cancelBlock.events.filter((event) => event.type === "OrderCancelled").length}`
  ].join(" ")
);

function createSeededNode(id: string): MiniCoreNode {
  const node = new MiniCoreNode(id);
  node.submit({ type: "Deposit", id: `${id}-seed-maker`, user: "maker", amount: usdc("100000000") });
  node.submit({ type: "Deposit", id: `${id}-seed-taker`, user: "taker", amount: usdc("100000000") });
  node.produceBlock(10, 1);
  return node;
}

function restingSellOrders(prefix: string, count: number): Tx[] {
  return Array.from({ length: count }, (_, index) => ({
    type: "PlaceOrder" as const,
    id: `${prefix}-order-${index}`,
    user: "maker",
    market: "BTC-PERP",
    side: "SELL" as const,
    orderType: "LIMIT" as const,
    priceTicks: price(String(110000 + index)),
    sizeLots: lots("0.001")
  }));
}

function measure<T>(label: string, count: number, run: () => T): T {
  const started = performance.now();
  const result = run();
  const elapsedMs = performance.now() - started;
  const perSecond = count === 0 ? 0 : (count / elapsedMs) * 1000;
  console.log(`${label}: ${count} units in ${elapsedMs.toFixed(2)}ms (${perSecond.toFixed(0)}/sec)`);
  return result;
}
