export type MarketId = "BTC-PERP" | string;
export type Side = "BUY" | "SELL";
export type OrderType = "LIMIT" | "MARKET";

export interface Market {
  id: MarketId;
  baseSymbol: string;
  quoteSymbol: "USDC";
  markPriceTicks: bigint;
  indexPriceTicks: bigint;
  initialMarginBps: bigint;
  maintenanceMarginBps: bigint;
  liquidationPenaltyBps: bigint;
  minOrderSizeLots: bigint;
}

export interface Position {
  market: MarketId;
  sizeLots: bigint;
  entryPriceTicks: bigint;
  realizedPnl: bigint;
}

export interface Account {
  address: string;
  balance: bigint;
  positions: Record<MarketId, Position>;
}

export interface Order {
  id: string;
  user: string;
  market: MarketId;
  side: Side;
  priceTicks: bigint | null;
  sizeLots: bigint;
  remainingLots: bigint;
  orderType: OrderType;
  timestamp: number;
  sequence: number;
}

export interface OrderBook {
  market: MarketId;
  bids: Record<string, string[]>;
  asks: Record<string, string[]>;
  orders: Record<string, Order>;
  bidPriceIndex?: string[];
  askPriceIndex?: string[];
}

export interface CoreState {
  chainId: string;
  height: number;
  lastBlockHash: string;
  accounts: Record<string, Account>;
  markets: Record<MarketId, Market>;
  books: Record<MarketId, OrderBook>;
  insuranceFund: bigint;
  badDebt: bigint;
  nextOrderSequence: number;
  nextTradeSequence: number;
}

export type DepositTx = {
  type: "Deposit";
  id: string;
  user: string;
  amount: bigint;
};

export type OraclePriceUpdateTx = {
  type: "OraclePriceUpdate";
  id: string;
  market: MarketId;
  markPriceTicks: bigint;
};

export type PlaceOrderTx = {
  type: "PlaceOrder";
  id: string;
  user: string;
  market: MarketId;
  side: Side;
  orderType: OrderType;
  priceTicks?: bigint;
  sizeLots: bigint;
};

export type CancelOrderTx = {
  type: "CancelOrder";
  id: string;
  user: string;
  market: MarketId;
  orderId: string;
};

export type LiquidateAccountTx = {
  type: "LiquidateAccount";
  id: string;
  liquidator: string;
  target: string;
};

export type Tx = DepositTx | OraclePriceUpdateTx | PlaceOrderTx | CancelOrderTx | LiquidateAccountTx;

export type Event =
  | {
      type: "Deposited";
      txId: string;
      user: string;
      amount: bigint;
      balance: bigint;
    }
  | {
      type: "OraclePriceUpdated";
      txId: string;
      market: MarketId;
      markPriceTicks: bigint;
    }
  | {
      type: "OrderAccepted";
      txId: string;
      order: Order;
    }
  | {
      type: "TradeExecuted";
      txId: string;
      tradeId: string;
      market: MarketId;
      priceTicks: bigint;
      sizeLots: bigint;
      taker: string;
      maker: string;
      takerSide: Side;
      takerOrderId: string;
      makerOrderId: string;
    }
  | {
      type: "OrderRested";
      txId: string;
      order: Order;
    }
  | {
      type: "OrderCancelled";
      txId: string;
      orderId: string;
      user: string;
      market: MarketId;
      remainingLots: bigint;
    }
  | {
      type: "OrderExpired";
      txId: string;
      orderId: string;
      user: string;
      market: MarketId;
      unfilledLots: bigint;
    }
  | {
      type: "Liquidated";
      txId: string;
      target: string;
      liquidator: string;
      closedLotsByMarket: Record<MarketId, bigint>;
      penalty: bigint;
      badDebt: bigint;
    }
  | {
      type: "TxRejected";
      txId: string;
      reason: string;
    };

export interface Block {
  height: number;
  prevHash: string;
  timestamp: number;
  proposer: string;
  txs: Tx[];
  events: Event[];
  stateRoot: string;
  blockHash: string;
}

export interface AccountRisk {
  user: string;
  balance: bigint;
  unrealizedPnl: bigint;
  equity: bigint;
  initialMargin: bigint;
  openOrderInitialMargin: bigint;
  maintenanceMargin: bigint;
  freeCollateral: bigint;
  isLiquidatable: boolean;
  liquidationPriceTicksByMarket: Record<MarketId, bigint | null>;
}
