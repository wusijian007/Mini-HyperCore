import { existsSync, mkdirSync, readFileSync, writeFileSync, appendFileSync } from "node:fs";
import { dirname } from "node:path";
import { parseRich, stringifyRich, type Block } from "@mini-hypercore/core";

export class JsonlBlockStore {
  constructor(private readonly filePath: string) {}

  readAll(): Block[] {
    if (!existsSync(this.filePath)) return [];
    const content = readFileSync(this.filePath, "utf8").trim();
    if (!content) return [];
    return content.split(/\r?\n/).map((line) => parseRich<Block>(line));
  }

  append(block: Block): void {
    mkdirSync(dirname(this.filePath), { recursive: true });
    appendFileSync(this.filePath, `${stringifyRich(block)}\n`, "utf8");
  }

  replace(blocks: Block[]): void {
    mkdirSync(dirname(this.filePath), { recursive: true });
    writeFileSync(this.filePath, blocks.map((block) => stringifyRich(block)).join("\n") + "\n", "utf8");
  }
}
