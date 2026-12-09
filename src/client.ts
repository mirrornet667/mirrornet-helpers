import { rpc } from "@stellar/stellar-sdk";

/** A Stellar SDK RPC client pointed at a local fork (plain HTTP is allowed for localhost). */
export function forkClient(url: string): rpc.Server {
  return new rpc.Server(url, { allowHttp: true });
}
