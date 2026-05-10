export const SCALE = 1_000_000n;
export const PRICE_SCALE = SCALE;
export const SIZE_SCALE = SCALE;
export const USDC_SCALE = SCALE;
export const BPS = 10_000n;

export type DecimalInput = string | bigint | number;

export function abs(value: bigint): bigint {
  return value < 0n ? -value : value;
}

export function sign(value: bigint): -1 | 0 | 1 {
  if (value > 0n) return 1;
  if (value < 0n) return -1;
  return 0;
}

export function parseFixed(input: DecimalInput, scale = SCALE): bigint {
  if (typeof input === "bigint") return input;

  const text = String(input).trim();
  if (!/^-?\d+(\.\d+)?$/.test(text)) {
    throw new Error(`Invalid decimal value: ${text}`);
  }

  const negative = text.startsWith("-");
  const normalized = negative ? text.slice(1) : text;
  const [whole = "0", fractional = ""] = normalized.split(".");
  const digits = scaleDigits(scale);
  const padded = fractional.padEnd(digits, "0").slice(0, digits);
  const value = BigInt(whole) * scale + BigInt(padded || "0");
  return negative ? -value : value;
}

export function formatFixed(value: bigint, scale = SCALE, maxDecimals = 4): string {
  const negative = value < 0n;
  const magnitude = abs(value);
  const whole = magnitude / scale;
  const fraction = magnitude % scale;
  const digits = scaleDigits(scale);
  const rawFraction = fraction.toString().padStart(digits, "0");
  const trimmed = rawFraction.slice(0, maxDecimals).replace(/0+$/, "");
  return `${negative ? "-" : ""}${whole.toString()}${trimmed ? `.${trimmed}` : ""}`;
}

export function usdc(input: DecimalInput): bigint {
  return parseFixed(input, USDC_SCALE);
}

export function price(input: DecimalInput): bigint {
  return parseFixed(input, PRICE_SCALE);
}

export function lots(input: DecimalInput): bigint {
  return parseFixed(input, SIZE_SCALE);
}

export function notional(priceTicks: bigint, sizeLots: bigint): bigint {
  return (priceTicks * abs(sizeLots)) / SIZE_SCALE;
}

export function pnlForSignedSize(entryPriceTicks: bigint, markPriceTicks: bigint, signedSizeLots: bigint): bigint {
  return ((markPriceTicks - entryPriceTicks) * signedSizeLots) / SIZE_SCALE;
}

export function mulBps(value: bigint, bps: bigint): bigint {
  return (value * bps) / BPS;
}

export function minBigint(a: bigint, b: bigint): bigint {
  return a < b ? a : b;
}

export function maxBigint(a: bigint, b: bigint): bigint {
  return a > b ? a : b;
}

function scaleDigits(scale: bigint): number {
  const text = scale.toString();
  if (!/^10*$/.test(text)) {
    throw new Error(`Scale must be a power of 10: ${scale.toString()}`);
  }
  return text.length - 1;
}
