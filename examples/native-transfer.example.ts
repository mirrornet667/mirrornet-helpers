/**
 * Move XLM on a mainnet fork with the ordinary `@stellar/stellar-sdk` flow: prepare, send, poll.
 * Nothing is sent to the network.
 *
 *   MIRRORNET_RPC_URL=<mainnet rpc> npm run example
 */
import {
  BASE_FEE,
  Contract,
  Keypair,
  Networks,
  TransactionBuilder,
  nativeToScVal,
  rpc,
  scValToNative,
} from "@stellar/stellar-sdk";
import { describe, expect, it } from "vitest";
import { fundAccount, resetFork } from "../src/index.js";
import { useMirrornet } from "../src/vitest.js";

/** Stellar Asset Contract of native XLM on mainnet. */
const XLM = "CAS3J7GYLGXMF6TDJBBYYSE3HQ6BBSMLNUQ34T6TZMYMW2EVH34XOWMA";
const XLM_UNIT = 10_000_000n;

const rpcUrl = process.env.MIRRORNET_RPC_URL;
if (!rpcUrl) throw new Error("set MIRRORNET_RPC_URL to a mainnet RPC endpoint");

const fork = useMirrornet({ network: "mainnet", rpcUrl, readyTimeoutMs: 60_000 });

async function balance(client: rpc.Server, address: string): Promise<bigint> {
  const tx = new TransactionBuilder(await client.getAccount(address), {
    fee: BASE_FEE,
    networkPassphrase: Networks.PUBLIC,
  })
    .addOperation(new Contract(XLM).call("balance", nativeToScVal(address, { type: "address" })))
    .setTimeout(30)
    .build();
  const sim = await client.simulateTransaction(tx);
  if (!rpc.Api.isSimulationSuccess(sim) || !sim.result) throw new Error("balance simulation failed");
  return scValToNative(sim.result.retval) as bigint;
}

describe("native XLM on a mainnet fork", () => {
  it("transfers between two locally funded accounts and resets", async () => {
    const { url } = fork.server;
    const sender = Keypair.random();
    const receiver = Keypair.random();
    await fundAccount(url, sender.publicKey(), 1_000n * XLM_UNIT);
    await fundAccount(url, receiver.publicKey(), 10n * XLM_UNIT);

    const tx = new TransactionBuilder(await fork.client.getAccount(sender.publicKey()), {
      fee: BASE_FEE,
      networkPassphrase: Networks.PUBLIC,
    })
      .addOperation(
        new Contract(XLM).call(
          "transfer",
          nativeToScVal(sender.publicKey(), { type: "address" }),
          nativeToScVal(receiver.publicKey(), { type: "address" }),
          nativeToScVal(25n * XLM_UNIT, { type: "i128" }),
        ),
      )
      .setTimeout(30)
      .build();

    const prepared = await fork.client.prepareTransaction(tx);
    prepared.sign(sender);
    const sent = await fork.client.sendTransaction(prepared);
    expect(sent.status).toBe("PENDING");
    const done = await fork.client.pollTransaction(sent.hash);
    expect(done.status).toBe(rpc.Api.GetTransactionStatus.SUCCESS);
    expect(await balance(fork.client, receiver.publicKey())).toBe(35n * XLM_UNIT);

    await resetFork(url);
    await expect(fork.client.getAccount(sender.publicKey())).rejects.toThrow();
  });
});
