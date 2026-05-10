import { accountRisk, formatFixed, lots, price, snapshotOrderBook, ToyBftCluster, usdc } from "./index.js";

const cluster = new ToyBftCluster();

cluster.submitToLeader({ type: "Deposit", id: "tx-1", user: "alice", amount: usdc("10000") });
cluster.submitToLeader({ type: "Deposit", id: "tx-2", user: "bob", amount: usdc("10000") });
cluster.submitToLeader({ type: "OraclePriceUpdate", id: "tx-3", market: "BTC-PERP", markPriceTicks: price("100000") });
cluster.produceAndReplicate(100, 1);

cluster.submitToLeader({
  type: "PlaceOrder",
  id: "ask-1",
  user: "bob",
  market: "BTC-PERP",
  side: "SELL",
  orderType: "LIMIT",
  priceTicks: price("100000"),
  sizeLots: lots("0.1")
});
cluster.produceAndReplicate(100, 2);

cluster.submitToLeader({
  type: "PlaceOrder",
  id: "bid-1",
  user: "alice",
  market: "BTC-PERP",
  side: "BUY",
  orderType: "LIMIT",
  priceTicks: price("100100"),
  sizeLots: lots("0.1")
});
const result = cluster.produceAndReplicate(100, 3);

cluster.submitToLeader({ type: "OraclePriceUpdate", id: "tx-4", market: "BTC-PERP", markPriceTicks: price("95000") });
cluster.produceAndReplicate(100, 4);

const leader = cluster.leader();
console.log("Mini HyperCore scenario");
console.log(`Finalized block: ${result.finalized} with ${result.votes} votes`);
console.log(`Height: ${leader.state.height}`);
console.log(`State root hash: ${result.block.stateRoot}`);
console.log("Order book:", snapshotOrderBook(leader.state, "BTC-PERP", 5));
for (const user of ["alice", "bob"]) {
  const risk = accountRisk(leader.state, user);
  console.log(
    `${user}: equity=${formatFixed(risk.equity)} free=${formatFixed(risk.freeCollateral)} upnl=${formatFixed(
      risk.unrealizedPnl
    )}`
  );
}
