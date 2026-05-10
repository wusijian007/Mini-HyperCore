export function stringifyRich(value: unknown): string {
  return JSON.stringify(value, (_key, item) => {
    if (typeof item === "bigint") return { __bigint: item.toString() };
    return item;
  });
}

export function parseRich<T>(text: string): T {
  return JSON.parse(text, (_key, item) => {
    if (item && typeof item === "object" && "__bigint" in item) {
      return BigInt(String(item.__bigint));
    }
    return item;
  }) as T;
}

export function publicJson(value: unknown): unknown {
  if (typeof value === "bigint") return value.toString();
  if (Array.isArray(value)) return value.map(publicJson);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, publicJson(item)]));
  }
  return value;
}
