import { createHash } from "node:crypto";

export function canonicalize(value: unknown): string {
  if (value === null) return "null";

  const kind = typeof value;
  if (kind === "bigint") return `{"$bigint":${JSON.stringify((value as bigint).toString())}}`;
  if (kind === "boolean" || kind === "number" || kind === "string") {
    return JSON.stringify(value);
  }
  if (kind === "undefined") return "\"$undefined\"";

  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalize(item)).join(",")}]`;
  }

  if (kind === "object") {
    const record = value as Record<string, unknown>;
    const keys = Object.keys(record)
      .filter((key) => record[key] !== undefined)
      .sort();
    return `{${keys.map((key) => `${JSON.stringify(key)}:${canonicalize(record[key])}`).join(",")}}`;
  }

  throw new Error(`Cannot canonicalize ${kind}`);
}

export function sha256Hex(input: string): string {
  return createHash("sha256").update(input).digest("hex");
}

export function hashObject(value: unknown): string {
  return sha256Hex(canonicalize(value));
}
