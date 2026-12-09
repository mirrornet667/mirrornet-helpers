/** Networks Mirrornet can fork from. Writes never leave the local fork. */
export type Network = "mainnet" | "testnet" | "futurenet";

export interface ForkOptions {
  /** Network to fork. Default `mainnet`. */
  network?: Network;
  /** Stellar RPC URL used for read-only lazy fetching. Required. */
  rpcUrl: string;
  /** Pin the fork to a ledger sequence for reproducibility. */
  pinLedger?: number;
  /** Path to the `mirrornet` binary. Default: `$MIRRORNET_BIN` or `mirrornet` on PATH. */
  binary?: string;
  /** Extra arguments placed before the subcommand (e.g. a script path when `binary` is `node`). */
  binaryArgs?: string[];
  /** Directory for the on-disk entry cache (`--cache-dir`). */
  cacheDir?: string;
}

export interface InvokeOptions extends ForkOptions {
  /** Contract strkey (`C...`). */
  contract: string;
  /** Function name. */
  fn: string;
  /** Arguments: canonical ScVal JSON objects, or sugar (bool, address, string). */
  args?: unknown[];
  /** Impersonate this address with mocked auth (local only). */
  as?: string;
}

export interface InvokeResult {
  contract: string;
  function: string;
  /** Return value as ScVal JSON (stellar-cli JSON format). */
  result: unknown;
  events: unknown[];
  cost: { cpu_instructions: number; memory_bytes: number };
  ledger: { sequence: number; protocol_version: number };
  warnings: string[];
}
