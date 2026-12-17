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
  if (opts.offline && opts.pinLedger === undefined) throw new Error("offline mode needs pinLedger");
  if (!opts.offline && !opts.rpcUrl) throw new Error("rpcUrl is required unless offline");
  const args = ["--network", opts.network ?? "mainnet"];
  if (opts.offline) args.push("--offline");
  if (opts.pinLedger !== undefined) args.push("--pin-ledger", String(opts.pinLedger));
  if (opts.cacheDir) args.push("--cache-dir", opts.cacheDir);
  return args;
}

/**
 * Environment for the child process. The RPC URL travels in `MIRRORNET_RPC_URL` rather than on
 * the command line, so an API key in the URL does not show up in process listings.
 */
export function forkEnv(opts: Pick<ForkOptions, "rpcUrl">): NodeJS.ProcessEnv {
  return opts.rpcUrl ? { ...process.env, MIRRORNET_RPC_URL: opts.rpcUrl } : process.env;
}

export interface RunResult {
  stdout: string;
  stderr: string;
  code: number | null;
}

export function run(binary: string, args: string[], env?: NodeJS.ProcessEnv): Promise<RunResult> {
  return new Promise((resolve, reject) => {
    const child = spawn(binary, args, { stdio: ["ignore", "pipe", "pipe"], env });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (d: Buffer) => (stdout += d.toString()));
    child.stderr.on("data", (d: Buffer) => (stderr += d.toString()));
    child.on("error", reject);
    child.on("close", (code) => resolve({ stdout, stderr, code }));
  });
}
