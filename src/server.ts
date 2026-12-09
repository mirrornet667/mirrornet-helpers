import { spawn, type ChildProcess } from "node:child_process";
import { forkArgs, prefixArgs, resolveBinary } from "./binary.js";
import type { ForkOptions } from "./types.js";

export interface ServeOptions extends ForkOptions {
  /** Local port for the fork RPC. Default 8787. */
  port?: number;
  /** Milliseconds to wait for the server to answer `getHealth`. Default 15000. */
  readyTimeoutMs?: number;
}

export interface ForkServer {
  /** Base URL of the local fork RPC, e.g. `http://127.0.0.1:8787`. */
  url: string;
  port: number;
  stop(): Promise<void>;
}

async function isHealthy(url: string): Promise<boolean> {
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getHealth" }),
    });
    const body = (await res.json()) as { result?: { status?: string } };
    return body.result?.status === "healthy";
  } catch {
    return false;
  }
}

/** Spawn `mirrornet serve` and resolve once it answers `getHealth`. */
export async function startForkServer(opts: ServeOptions): Promise<ForkServer> {
  const port = opts.port ?? 8787;
  const url = `http://127.0.0.1:${port}`;
  const child: ChildProcess = spawn(
    resolveBinary(opts),
    [...prefixArgs(opts), "serve", ...forkArgs(opts), "--port", String(port)],
    { stdio: ["ignore", "ignore", "pipe"] },
  );
  let stderr = "";
  child.stderr?.on("data", (d: Buffer) => (stderr += d.toString()));
  let exited: number | null | undefined;
  let spawnError: Error | undefined;
  child.on("exit", (code) => (exited = code));
  child.on("error", (e) => (spawnError = e));

  const deadline = Date.now() + (opts.readyTimeoutMs ?? 15_000);
  while (Date.now() < deadline) {
    if (spawnError) throw new Error(`failed to start mirrornet: ${spawnError.message}`);
    if (exited !== undefined) {
      throw new Error(`mirrornet serve exited early (code ${exited}): ${stderr.trim()}`);
    }
    if (await isHealthy(url)) {
      return {
        url,
        port,
        stop: () =>
          new Promise<void>((resolve) => {
            if (exited !== undefined) return resolve();
            child.once("exit", () => resolve());
            child.kill();
          }),
      };
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  child.kill();
  throw new Error(`mirrornet serve was not ready within the timeout. stderr: ${stderr.trim()}`);
}
