import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  forkClient,
  fundAccount,
  impersonateArgs,
  invoke,
  isImpersonatable,
  resetFork,
  startForkServer,
} from "../src/index.js";

const fake = fileURLToPath(new URL("./fixtures/fake-mirrornet.mjs", import.meta.url));
const base = {
  binary: process.execPath,
  binaryArgs: [fake],
  rpcUrl: "https://rpc.invalid",
  network: "mainnet" as const,
};
const G = "G" + "A".repeat(55);

async function rpcCall(url: string, method: string): Promise<{ rpc: string; argv: string[] }> {
  const res = await fetch(url, {
    method: "POST",
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params: {} }),
  });
  return ((await res.json()) as { result: { rpc: string; argv: string[] } }).result;
}
const C = "C" + "B".repeat(55);

describe("impersonate", () => {
  it("accepts G and C strkeys only", () => {
    expect(isImpersonatable(G)).toBe(true);
    expect(isImpersonatable(C)).toBe(true);
    expect(isImpersonatable("nope")).toBe(false);
    expect(impersonateArgs(G)).toEqual(["--as", G]);
    expect(() => impersonateArgs("nope")).toThrow(/cannot impersonate/);
  });
});

describe("invoke", () => {
  it("passes args and parses JSON output", async () => {
    const r = await invoke({
      ...base,
      contract: C,
      fn: "balance",
      args: [{ address: G }, true],
      as: G,
      pinLedger: 42,
    });
    expect(r.function).toBe("balance");
    expect(r.result).toEqual({
      echo: [{ address: G }, true],
      as: G,
      pin: "42",
      // The RPC URL goes through the environment, never the command line.
      rpc: base.rpcUrl,
      rpcFlag: null,
    });
  });

  it("impersonates several addresses", async () => {
    const r = await invoke({ ...base, contract: C, fn: "balance", as: [G, C] });
    expect(r.result).toMatchObject({ as: [G, C] });
  });

  it("supports offline mode and requires a pin for it", async () => {
    const offline = { binary: process.execPath, binaryArgs: [fake], offline: true };
    const r = await invoke({ ...offline, contract: C, fn: "balance", pinLedger: 7 });
    expect(r.result).toMatchObject({ offline: true, pin: "7" });
    await expect(invoke({ ...offline, contract: C, fn: "balance" })).rejects.toThrow(/pinLedger/);
  });

  it("requires an RPC URL when online", async () => {
    await expect(invoke({ ...base, rpcUrl: undefined, contract: C, fn: "balance" })).rejects.toThrow(
      /rpcUrl/,
    );
  });

  it("surfaces CLI failures with stderr", async () => {
    await expect(invoke({ ...base, contract: C, fn: "boom" })).rejects.toThrow(/contract trapped/);
  });
});

describe("startForkServer", () => {
  it("learns the port from the server and stops cleanly", async () => {
    const server = await startForkServer(base);
    try {
      expect(server.port).toBeGreaterThan(0);
      expect(server.url).toBe(`http://127.0.0.1:${server.port}`);
      expect(forkClient(server.url).serverURL.toString()).toContain(`127.0.0.1:${server.port}`);
      expect((await forkClient(server.url).getHealth()).status).toBe("healthy");
    } finally {
      await server.stop();
    }
    await expect(fetch(server.url, { method: "POST" })).rejects.toThrow();
  });

  it("funds accounts and resets through the fork-only methods", async () => {
    const server = await startForkServer(base);
    try {
      expect(await fundAccount(server.url, G, 5n)).toEqual({ address: G, balance: "5" });
      await expect(fundAccount(server.url, C)).rejects.toThrow(/mirrornet_fundAccount failed/);
      await expect(resetFork(server.url)).resolves.toBeUndefined();
    } finally {
      await server.stop();
    }
  });

  it("passes the RPC URL in the environment only", async () => {
    const server = await startForkServer(base);
    try {
      const info = await rpcCall(server.url, "fake_info");
      expect(info.rpc).toBe(base.rpcUrl);
      expect(info.argv.join(" ")).not.toContain(base.rpcUrl);
    } finally {
      await server.stop();
    }
  });

  it("kills a server that ignores SIGTERM", async () => {
    process.env.FAKE_MIRRORNET_IGNORE_TERM = "1";
    try {
      const server = await startForkServer({ ...base, stopTimeoutMs: 200 });
      await server.stop();
      await expect(fetch(server.url, { method: "POST" })).rejects.toThrow();
    } finally {
      delete process.env.FAKE_MIRRORNET_IGNORE_TERM;
    }
  });

  it("reports an early exit", async () => {
    process.env.FAKE_MIRRORNET_CRASH = "1";
    try {
      await expect(startForkServer(base)).rejects.toThrow(/exited early.*bind failed/);
    } finally {
      delete process.env.FAKE_MIRRORNET_CRASH;
    }
  });
});
