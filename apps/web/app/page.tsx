"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

const API = process.env.NEXT_PUBLIC_MINICORE_API ?? "http://127.0.0.1:8787";
const WS = API.replace(/^http/, "ws") + "/ws";

type Level = { priceTicks: string; sizeLots: string; orderCount: number };
type Orderbook = { bids: Level[]; asks: Level[] };
type AccountResponse = {
  account: null | { address: string; balance: string; positions: Record<string, { sizeLots: string; entryPriceTicks: string }> };
  risk: {
    equity: string;
    freeCollateral: string;
    unrealizedPnl: string;
    maintenanceMargin: string;
    isLiquidatable: boolean;
  };
};
type TradeEvent = {
  tradeId: string;
  priceTicks: string;
  sizeLots: string;
  taker: string;
  maker: string;
  takerSide: "BUY" | "SELL";
};

export default function Home() {
  const [height, setHeight] = useState(0);
  const [orderbook, setOrderbook] = useState<Orderbook>({ bids: [], asks: [] });
  const [account, setAccount] = useState<AccountResponse | null>(null);
  const [trades, setTrades] = useState<TradeEvent[]>([]);
  const [user, setUser] = useState("alice");
  const [side, setSide] = useState<"BUY" | "SELL">("BUY");
  const [orderType, setOrderType] = useState<"LIMIT" | "MARKET">("LIMIT");
  const [price, setPrice] = useState("100100");
  const [size, setSize] = useState("0.01");
  const [status, setStatus] = useState("Ready");

  const positions = useMemo(() => Object.entries(account?.account?.positions ?? {}), [account]);

  useEffect(() => {
    refresh();
    const ws = new WebSocket(WS);
    ws.onmessage = (message) => {
      const payload = JSON.parse(message.data);
      if (payload.topic === "snapshot") {
        setHeight(payload.height);
        setOrderbook(payload.orderbook);
      }
      if (payload.topic === "blocks") setHeight(payload.block.height);
      if (payload.topic === "orderbook") setOrderbook(payload.orderbook);
      if (payload.topic === "trades") setTrades((items) => [payload.event, ...items].slice(0, 20));
      if (payload.topic === "account" || payload.topic === "trades" || payload.topic === "liquidations") {
        refreshAccount(user);
      }
    };
    ws.onerror = () => setStatus("WebSocket disconnected");
    return () => ws.close();
  }, [user]);

  async function refresh() {
    const [book] = await Promise.all([fetch(`${API}/markets/BTC-PERP/orderbook`).then((r) => r.json())]);
    setOrderbook(book);
    await refreshAccount(user);
  }

  async function refreshAccount(address: string) {
    const nextAccount = await fetch(`${API}/accounts/${address}`).then((r) => r.json());
    setAccount(nextAccount);
  }

  async function submitOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const tx = {
      type: "PlaceOrder",
      id: `ui-${Date.now()}`,
      user,
      market: "BTC-PERP",
      side,
      orderType,
      price: orderType === "LIMIT" ? price : undefined,
      size
    };
    const response = await fetch(`${API}/tx`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(tx)
    });
    const block = await response.json();
    if (!response.ok) {
      setStatus(block.error ?? "Order rejected");
      return;
    }
    setStatus(`Block ${block.height}: ${block.events.map((item: { type: string }) => item.type).join(", ")}`);
    await refresh();
  }

  async function moveMark(nextPrice: string) {
    const response = await fetch(`${API}/tx`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ type: "OraclePriceUpdate", id: `oracle-${Date.now()}`, market: "BTC-PERP", markPrice: nextPrice })
    });
    const block = await response.json();
    setStatus(`Mark update in block ${block.height}`);
    await refresh();
  }

  async function liquidate() {
    const response = await fetch(`${API}/tx`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ type: "LiquidateAccount", id: `liq-${Date.now()}`, liquidator: "liquidator", target: user })
    });
    const block = await response.json();
    setStatus(response.ok ? `Liquidation tx in block ${block.height}` : block.error ?? "Liquidation rejected");
    await refresh();
  }

  return (
    <main className="shell">
      <header className="topbar">
        <div>
          <h1>Mini HyperCore</h1>
          <p>BTC-PERP trading state machine chain</p>
        </div>
        <div className="height">Block {height}</div>
      </header>

      <section className="grid">
        <div className="panel market">
          <div className="panelHeader">
            <h2>Order Book</h2>
            <span>BTC-PERP</span>
          </div>
          <div className="book">
            <div>
              <h3>Asks</h3>
              {orderbook.asks
                .slice()
                .reverse()
                .map((level) => (
                  <BookRow key={`ask-${level.priceTicks}`} level={level} tone="ask" />
                ))}
            </div>
            <div>
              <h3>Bids</h3>
              {orderbook.bids.map((level) => (
                <BookRow key={`bid-${level.priceTicks}`} level={level} tone="bid" />
              ))}
            </div>
          </div>
        </div>

        <form className="panel ticket" onSubmit={submitOrder}>
          <div className="panelHeader">
            <h2>Trade</h2>
            <select value={user} onChange={(event) => setUser(event.target.value)}>
              <option value="alice">alice</option>
              <option value="bob">bob</option>
              <option value="carol">carol</option>
            </select>
          </div>
          <div className="segmented">
            <button type="button" className={side === "BUY" ? "active buy" : ""} onClick={() => setSide("BUY")}>
              Buy
            </button>
            <button type="button" className={side === "SELL" ? "active sell" : ""} onClick={() => setSide("SELL")}>
              Sell
            </button>
          </div>
          <label>
            Type
            <select value={orderType} onChange={(event) => setOrderType(event.target.value as "LIMIT" | "MARKET")}>
              <option value="LIMIT">Limit</option>
              <option value="MARKET">Market</option>
            </select>
          </label>
          <label>
            Price
            <input value={price} disabled={orderType === "MARKET"} onChange={(event) => setPrice(event.target.value)} />
          </label>
          <label>
            Size
            <input value={size} onChange={(event) => setSize(event.target.value)} />
          </label>
          <button className="primary" type="submit">
            Submit Order
          </button>
          <div className="quickActions">
            <button type="button" onClick={() => moveMark("95000")}>
              Mark 95k
            </button>
            <button type="button" onClick={() => moveMark("105000")}>
              Mark 105k
            </button>
            <button type="button" onClick={liquidate}>
              Liquidate
            </button>
          </div>
          <p className="status">{status}</p>
        </form>

        <div className="panel risk">
          <div className="panelHeader">
            <h2>Account Risk</h2>
            <span>{user}</span>
          </div>
          <Metric label="Equity" value={fmt(account?.risk.equity)} />
          <Metric label="Free collateral" value={fmt(account?.risk.freeCollateral)} />
          <Metric label="Unrealized PnL" value={fmt(account?.risk.unrealizedPnl)} />
          <Metric label="Maintenance" value={fmt(account?.risk.maintenanceMargin)} />
          <div className={account?.risk.isLiquidatable ? "dangerFlag" : "safeFlag"}>
            {account?.risk.isLiquidatable ? "Liquidatable" : "Healthy"}
          </div>
        </div>
      </section>

      <section className="lowerGrid">
        <div className="panel">
          <div className="panelHeader">
            <h2>Positions</h2>
          </div>
          {positions.length === 0 ? (
            <p className="empty">No open positions</p>
          ) : (
            positions.map(([market, position]) => (
              <div className="position" key={market}>
                <strong>{market}</strong>
                <span>{Number(position.sizeLots) / 1_000_000} BTC</span>
                <span>Entry {fmt(position.entryPriceTicks)}</span>
              </div>
            ))
          )}
        </div>

        <div className="panel">
          <div className="panelHeader">
            <h2>Trades</h2>
          </div>
          {trades.length === 0 ? (
            <p className="empty">Waiting for fills</p>
          ) : (
            trades.map((trade) => (
              <div className="trade" key={trade.tradeId}>
                <span className={trade.takerSide === "BUY" ? "buyText" : "sellText"}>{trade.takerSide}</span>
                <span>{Number(trade.sizeLots) / 1_000_000} BTC</span>
                <span>{fmt(trade.priceTicks)}</span>
                <span>{trade.taker} / {trade.maker}</span>
              </div>
            ))
          )}
        </div>
      </section>
    </main>
  );
}

function BookRow({ level, tone }: { level: Level; tone: "bid" | "ask" }) {
  return (
    <div className={`bookRow ${tone}`}>
      <span>{fmt(level.priceTicks)}</span>
      <span>{Number(level.sizeLots) / 1_000_000}</span>
      <span>{level.orderCount}</span>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="metric">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function fmt(value?: string | null): string {
  if (!value) return "-";
  const numeric = Number(value) / 1_000_000;
  return numeric.toLocaleString(undefined, { maximumFractionDigits: 4 });
}
