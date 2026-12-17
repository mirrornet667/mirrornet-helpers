import { afterAll, beforeAll } from "vitest";
import { forkClient } from "./client.js";
import {
  DEFAULT_READY_TIMEOUT_MS,
  startForkServer,
  type ForkServer,
  type ServeOptions,
} from "./server.js";
import type { rpc } from "@stellar/stellar-sdk";

export interface MirrornetFixture {
  readonly server: ForkServer;
  readonly client: rpc.Server;
}

/**
 * Start a fork server once for the enclosing `describe`/file and stop it afterwards.
 * Call at the top level of a test file; read `.server` / `.client` inside tests.
 */
export function useMirrornet(opts: ServeOptions): MirrornetFixture {
  let server: ForkServer | undefined;
  let client: rpc.Server | undefined;
  beforeAll(async () => {
    server = await startForkServer(opts);
    client = forkClient(server.url);
  }, (opts.readyTimeoutMs ?? DEFAULT_READY_TIMEOUT_MS) + 5_000);
  afterAll(async () => {
    await server?.stop();
  });
  return {
    get server() {
      if (!server) throw new Error("mirrornet fork server is not running yet");
      return server;
    },
    get client() {
      if (!client) throw new Error("mirrornet fork server is not running yet");
      return client;
    },
  };
}
