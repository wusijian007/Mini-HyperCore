import { join } from "node:path";
import { fileURLToPath } from "node:url";
import Fastify from "fastify";
import websocket from "@fastify/websocket";
import {
  accountRisk,
  createGenesisState,
  lots,
  MiniCoreNode,
  price,
  publicJson,
  replayBlocks,
  snapshotOrderBook,
  usdc,
  type Block,
  type Event,
  type Tx
} from "@mini-hypercore/core";
import { JsonlBlockStore } from "./block-store.js";
import { parseApiTx } from "./tx-parser.js";

const PORT = Number(process.env.PORT ?? 8787);
const HOST = process.env.HOST ?? "127.0.0.1";
const DATA_DIR = process.env.MINICORE_DATA_DIR ?? join(fileURLToPath(new URL(".", import.meta.url)), "..", "data");
const store = new JsonlBlockStore(join(DATA_DIR, "blocks.jsonl"));
const genesis = createGenesisState();
const storedBlocks = store.readAll();
const node = new MiniCoreNode("node-a", genesis);

if (storedBlocks.length > 0) {
  node.state = replayBlocks(genesis, storedBlocks);
  node.blocks.push(...storedBlocks);
} else {
  seedDemoState(node).forEach((block) => store.append(block));
}

const fastify = Fastify({ logger: true });
await fastify.register(websocket);

const allowedOrigins = new Set(["http://127.0.0.1:3000", "http://localhost:3000"]);

fastify.addHook("onRequest", async (request, reply) => {
  const origin = request.headers.origin;
  if (origin && allowedOrigins.has(origin)) {
    reply.header("Access-Control-Allow-Origin", origin);
    reply.header("Vary", "Origin");
  }
  reply.header("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  reply.header("Access-Control-Allow-Headers", "Content-Type");

  if (request.method === "OPTIONS") {
    return reply.code(204).send();
  }
});

type SocketClient = {
  send: (payload: string) => void;
  on: (event: "close", callback: () => void) => void;
  readyState?: number;
};

const sockets = new Set<SocketClient>();
const websocketGet = fastify.get.bind(fastify) as unknown as (
  path: string,
  options: { websocket: true },
  handler: (socket: SocketClient) => void
) => void;

fastify.get("/health", async () => ({
  ok: true,
  height: node.state.height,
  blockHash: node.state.lastBlockHash
}));

fastify.options("/*", async (_request, reply) => reply.code(204).send());

fastify.get("/state", async () => publicJson(node.state));

fastify.get("/markets/:market/orderbook", async (request) => {
  const { market } = request.params as { market: string };
  return publicJson(snapshotOrderBook(node.state, market, 20));
});

fastify.get("/accounts/:address", async (request) => {
  const { address } = request.params as { address: string };
  return publicJson({
    account: node.state.accounts[address] ?? null,
    risk: accountRisk(node.state, address)
  });
});

fastify.get("/blocks/:height", async (request, reply) => {
  const { height } = request.params as { height: string };
  const block = node.blocks.find((candidate) => candidate.height === Number(height));
  if (!block) return reply.code(404).send({ error: "Block not found" });
  return publicJson(block);
});

fastify.post("/tx", async (request, reply) => {
  let tx: Tx;
  try {
    tx = parseApiTx(request.body as Record<string, unknown>);
  } catch (error) {
    return reply.code(400).send({ error: error instanceof Error ? error.message : String(error) });
  }

  node.submit(tx);
  const block = node.produceBlock(500);
  store.append(block);
  broadcastBlock(block);
  return publicJson(block);
});

fastify.post("/blocks/produce", async () => {
  const block = node.produceBlock(500);
  store.append(block);
  broadcastBlock(block);
  return publicJson(block);
});

websocketGet("/ws", { websocket: true }, (socket: SocketClient) => {
  sockets.add(socket);
  socket.send(
    JSON.stringify(
      publicJson({
        topic: "snapshot",
        height: node.state.height,
        orderbook: snapshotOrderBook(node.state, "BTC-PERP", 20),
        recentBlocks: node.blocks.slice(-5)
      })
    )
  );
  socket.on("close", () => sockets.delete(socket));
});

await fastify.listen({ port: PORT, host: HOST });

function broadcastBlock(block: Block): void {
  const payloads = [
    { topic: "blocks", block },
    { topic: "orderbook", market: "BTC-PERP", orderbook: snapshotOrderBook(node.state, "BTC-PERP", 20) },
    ...eventsToTopics(block.events)
  ].map((payload) => JSON.stringify(publicJson(payload)));

  for (const socket of sockets) {
    for (const payload of payloads) {
      socket.send(payload);
    }
  }
}

function eventsToTopics(events: Event[]): Array<Record<string, unknown>> {
  return events.map((event) => {
    if (event.type === "TradeExecuted") return { topic: "trades", event };
    if (event.type === "Liquidated") return { topic: "liquidations", event };
    if (event.type === "Deposited") return { topic: "account", event };
    return { topic: "events", event };
  });
}

function seedDemoState(target: MiniCoreNode): Block[] {
  const blocks: Block[] = [];
  const submitMany = (txs: Tx[], timestamp: number) => {
    txs.forEach((tx) => target.submit(tx));
    const block = target.produceBlock(500, timestamp);
    blocks.push(block);
  };

  submitMany(
    [
      { type: "Deposit", id: "seed-deposit-alice", user: "alice", amount: usdc("10000") },
      { type: "Deposit", id: "seed-deposit-bob", user: "bob", amount: usdc("10000") },
      { type: "Deposit", id: "seed-deposit-carol", user: "carol", amount: usdc("10000") },
      { type: "OraclePriceUpdate", id: "seed-oracle", market: "BTC-PERP", markPriceTicks: price("100000") }
    ],
    1
  );

  submitMany(
    [
      {
        type: "PlaceOrder",
        id: "seed-ask-1",
        user: "bob",
        market: "BTC-PERP",
        side: "SELL",
        orderType: "LIMIT",
        priceTicks: price("100100"),
        sizeLots: lots("0.05")
      },
      {
        type: "PlaceOrder",
        id: "seed-ask-2",
        user: "carol",
        market: "BTC-PERP",
        side: "SELL",
        orderType: "LIMIT",
        priceTicks: price("100250"),
        sizeLots: lots("0.08")
      },
      {
        type: "PlaceOrder",
        id: "seed-bid-1",
        user: "alice",
        market: "BTC-PERP",
        side: "BUY",
        orderType: "LIMIT",
        priceTicks: price("99800"),
        sizeLots: lots("0.04")
      }
    ],
    2
  );

  return blocks;
}
