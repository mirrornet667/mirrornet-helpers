import { spawn } from "node:child_process";
import type { ForkOptions } from "./types.js";

export function resolveBinary(opts: Pick<ForkOptions, "binary">): string {
  return opts.binary ?? process.env.MIRRORNET_BIN ?? "mirrornet";
}

export function prefixArgs(opts: Pick<ForkOptions, "binaryArgs">): string[] {
  return opts.binaryArgs ?? [];
}

/** Global flags shared by every subcommand. */
export function forkArgs(opts: ForkOptions): string[] {
  const args = ["--network", opts.network ?? "mainnet", "--rpc-url", opts.rpcUrl];
  if (opts.pinLedger !== undefined) args.push("--pin-ledger", String(opts.pinLedger));
  if (opts.cacheDir) args.push("--cache-dir", opts.cacheDir);
  return args;
}

export interface RunResult {
  stdout: string;
  stderr: string;
  code: number | null;
}

export function run(binary: string, args: string[]): Promise<RunResult> {
  return new Promise((resolve, reject) => {
    const child = spawn(binary, args, { stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (d: Buffer) => (stdout += d.toString()));
    child.stderr.on("data", (d: Buffer) => (stderr += d.toString()));
    child.on("error", reject);
    child.on("close", (code) => resolve({ stdout, stderr, code }));
  });
}
