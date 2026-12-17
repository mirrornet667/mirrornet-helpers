/** Methods only the fork server has. They change local fork state and never reach a network. */

async function call<T>(url: string, method: string, params: object): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  const body = (await res.json()) as { result?: T; error?: { message: string } };
  if (body.error || body.result === undefined) {
    throw new Error(`${method} failed: ${body.error?.message ?? `HTTP status ${res.status}`}`);
  }
  return body.result;
}

/**
 * Create a classic account on the fork, or set the XLM balance of an existing one.
 * `stroops` defaults to 10,000 XLM.
 */
export async function fundAccount(
  url: string,
  address: string,
  stroops?: bigint,
): Promise<{ address: string; balance: string }> {
  const balance = stroops === undefined ? undefined : stroops.toString();
  return call(url, "mirrornet_fundAccount", { address, balance });
}

/** Drop every local write and recorded transaction, returning to the forked network state. */
export async function resetFork(url: string): Promise<void> {
  await call(url, "mirrornet_reset", {});
}
