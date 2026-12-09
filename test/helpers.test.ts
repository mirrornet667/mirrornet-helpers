import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { forkClient, impersonateArgs, invoke, isImpersonatable, startForkServer } from "../src/index.js";

const fake = fileURLToPath(new URL("./fixtures/fake-mirrornet.mjs", import.meta.url));
const base = {
  binary: process.execPath,
  binaryArgs: [fake],
  rpcUrl: "https://rpc.invalid",
  network: "mainnet" as const,
};
const G = "G" + "A".repeat(55);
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
    expect(r.result).toEqual({ echo: [{ address: G }, true], as: G, pin: "42" });
  });

  it("surfaces CLI failures with stderr", async () => {
    await expect(invoke({ ...base, contract: C, fn: "boom" })).rejects.toThrow(/contract trapped/);
  });
});

describe("startForkServer", () => {
  it("waits for readiness and stops cleanly", async () => {
    const server = await startForkServer({ ...base, port: 18787 });
    try {
      expect(server.url).toBe("http://127.0.0.1:18787");
      const client = forkClient(server.url);
      expect(client.serverURL.toString()).toContain("127.0.0.1:18787");
      const health = await fetch(server.url, {
        method: "POST",
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "getHealth" }),
      });
      expect(((await health.json()) as { result: { status: string } }).result.status).toBe("healthy");
    } finally {
      await server.stop();
    }
  });

  it("reports an early exit", async () => {
    process.env.FAKE_MIRRORNET_CRASH = "1";
    try {
      await expect(startForkServer({ ...base, port: 18788 })).rejects.toThrow(/exited early.*bind failed/);
    } finally {
      delete process.env.FAKE_MIRRORNET_CRASH;
    }
  });
});
