import { spawn, type ChildProcess } from "node:child_process";
import { forkArgs, forkEnv, prefixArgs, resolveBinary } from "./binary.js";
import type { ForkOptions } from "./types.js";

export interface ServeOptions extends ForkOptions {
  /** Loopback port for the fork RPC. Default 0, which picks a free port. */
  port?: number;
  /** Milliseconds to wait for the server to start listening. Default 30000. */
  readyTimeoutMs?: number;
  /** Milliseconds `stop()` waits after SIGTERM before it sends SIGKILL. Default 5000. */
  stopTimeoutMs?: number;
}

export interface ForkServer {
  /** Base URL of the local fork RPC, e.g. `http://127.0.0.1:53211`. */
  url: string;
  port: number;
  stop(): Promise<void>;
}

export const DEFAULT_READY_TIMEOUT_MS = 30_000;
export const DEFAULT_STOP_TIMEOUT_MS = 5_000;

/** Printed by `mirrornet serve` on stdout once the socket is bound. */
const LISTENING = /listening on http:\/\/127\.0\.0\.1:(\d+)/;

/**
 * Spawn `mirrornet serve` and resolve once it reports the port it is listening on.
 * The server is also stopped if the Node process exits without calling `stop()`.
 */
export function startForkServer(opts: ServeOptions): Promise<ForkServer> {
  return new Promise((resolve, reject) => {
    const child: ChildProcess = spawn(
      resolveBinary(opts),
      [...prefixArgs(opts), "serve", ...forkArgs(opts), "--port", String(opts.port ?? 0)],
      { stdio: ["ignore", "pipe", "pipe"], env: forkEnv(opts) },
    );
    let stdout = "";
    let stderr = "";
    let exited = false;
    let ready = false;

    // Do not leave an orphaned server behind when the test runner exits.
    const killOnExit = () => child.kill("SIGKILL");
    process.once("exit", killOnExit);
    child.once("exit", () => {
      exited = true;
      process.removeListener("exit", killOnExit);
    });

    const fail = (message: string) => {
      clearTimeout(timer);
      child.kill();
      reject(new Error(message));
    };
    const timer = setTimeout(
      () => fail(`mirrornet serve was not ready within the timeout. stderr: ${stderr.trim()}`),
      opts.readyTimeoutMs ?? DEFAULT_READY_TIMEOUT_MS,
    );
    const stop = () =>
      new Promise<void>((done) => {
        if (exited) return done();
        const force = setTimeout(
          () => child.kill("SIGKILL"),
          opts.stopTimeoutMs ?? DEFAULT_STOP_TIMEOUT_MS,
        );
        child.once("exit", () => {
          clearTimeout(force);
          done();
        });
        child.kill("SIGTERM");
      });

    child.stderr?.on("data", (d: Buffer) => {
      // Keep only the tail: a long-running server must not grow this without bound.
      stderr = (stderr + d.toString()).slice(-4_000);
    });
    child.stdout?.on("data", (d: Buffer) => {
      if (ready) return;
      stdout += d.toString();
      const port = Number(LISTENING.exec(stdout)?.[1]);
      if (!port) return;
      ready = true;
      stdout = "";
      clearTimeout(timer);
      resolve({ url: `http://127.0.0.1:${port}`, port, stop });
    });
    child.on("error", (e) => {
      if (child.pid === undefined) process.removeListener("exit", killOnExit);
      fail(`failed to start mirrornet: ${e.message}`);
    });
    // "close" rather than "exit", so stderr has been read to the end.
    child.on("close", (code) => {
      if (!ready) fail(`mirrornet serve exited early (code ${code}): ${stderr.trim()}`);
    });
  });
}
