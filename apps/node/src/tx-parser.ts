import { lots, price, usdc, type Tx } from "@mini-hypercore/core";

type ApiTx = Record<string, unknown> & { type?: string; id?: string };

export function parseApiTx(input: ApiTx): Tx {
  if (!input.id || typeof input.id !== "string") {
    throw new Error("Transaction id is required");
  }

  switch (input.type) {
    case "Deposit":
      return {
        type: "Deposit",
        id: input.id,
        user: requiredString(input, "user"),
        amount: usdc(requiredDecimal(input, "amount"))
      };
    case "OraclePriceUpdate":
      return {
        type: "OraclePriceUpdate",
        id: input.id,
        market: requiredString(input, "market"),
        markPriceTicks: price(requiredDecimal(input, "markPrice"))
      };
    case "PlaceOrder":
      return withOptionalPrice({
        type: "PlaceOrder",
        id: input.id,
        user: requiredString(input, "user"),
        market: requiredString(input, "market"),
        side: requiredSide(input),
        orderType: requiredOrderType(input),
        sizeLots: lots(requiredDecimal(input, "size"))
      }, input);
    case "CancelOrder":
      return {
        type: "CancelOrder",
        id: input.id,
        user: requiredString(input, "user"),
        market: requiredString(input, "market"),
        orderId: requiredString(input, "orderId")
      };
    case "LiquidateAccount":
      return {
        type: "LiquidateAccount",
        id: input.id,
        liquidator: requiredString(input, "liquidator"),
        target: requiredString(input, "target")
      };
    default:
      throw new Error(`Unsupported transaction type: ${String(input.type)}`);
  }
}

function requiredString(input: ApiTx, key: string): string {
  const value = input[key];
  if (typeof value !== "string" || value.trim() === "") throw new Error(`${key} is required`);
  return value;
}

function requiredDecimal(input: ApiTx, key: string): string {
  const value = input[key];
  if (typeof value !== "string" && typeof value !== "number" && typeof value !== "bigint") {
    throw new Error(`${key} decimal is required`);
  }
  return String(value);
}

function requiredSide(input: ApiTx): "BUY" | "SELL" {
  const side = input.side;
  if (side !== "BUY" && side !== "SELL") throw new Error("side must be BUY or SELL");
  return side;
}

function requiredOrderType(input: ApiTx): "LIMIT" | "MARKET" {
  const orderType = input.orderType;
  if (orderType !== "LIMIT" && orderType !== "MARKET") throw new Error("orderType must be LIMIT or MARKET");
  return orderType;
}

function withOptionalPrice<T extends Omit<Tx & { type: "PlaceOrder" }, "priceTicks">>(tx: T, input: ApiTx): Tx {
  if (input.price === undefined || input.price === null || input.price === "") return tx;
  return {
    ...tx,
    priceTicks: price(requiredDecimal(input, "price"))
  };
}
