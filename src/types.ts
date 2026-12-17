/** Networks Mirrornet can fork from. Writes never leave the local fork. */
export type Network = "mainnet" | "testnet" | "futurenet";

export interface ForkOptions {
  /** Network to fork. Default `mainnet`. */
  network?: Network;
  /** Stellar RPC URL used for read-only lazy fetching. Required unless `offline`. */
  rpcUrl?: string;
  /** Use only the disk cache, never the network. Needs `pinLedger` and a warm cache. */
  offline?: boolean;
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
  /** Addresses to impersonate with mocked auth (local only). */
  as?: string | string[];
}

export interface StateChange {
  type: "created" | "updated" | "deleted";
  /** Ledger key as XDR JSON. */
  key: unknown;
  /** Ledger key as base64 XDR. */
  key_xdr: string;
}

/** Simulated resources of the call. The fee is in stroops. */
export interface Cost {
  cpu_instructions: number;
  memory_bytes: number;
  disk_read_bytes: number | null;
  write_bytes: number | null;
  read_only_entries: number | null;
  read_write_entries: number | null;
  resource_fee_stroops: number | string | null;
}

export interface InvokeResult {
  contract: string;
  function: string;
  /** Return value as ScVal JSON (stellar-cli JSON format). */
  result: unknown;
  events: unknown[];
  state_changes: StateChange[];
  cost: Cost;
  ledger: { sequence: number; protocol_version: number };
  /** Where ledger entries came from. */
  source: { rpc_fetches: number; disk_hits: number };
  warnings: string[];
}
