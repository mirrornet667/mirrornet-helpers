import { forkArgs, forkEnv, prefixArgs, resolveBinary, run } from "./binary.js";
import { impersonateArgs } from "./impersonate.js";
import type { InvokeOptions, InvokeResult } from "./types.js";

/** Run one contract call on a fork by shelling out to `mirrornet invoke --json`. */
export async function invoke(opts: InvokeOptions): Promise<InvokeResult> {
  const args = [...prefixArgs(opts), "invoke", ...forkArgs(opts), "--contract", opts.contract, "--fn", opts.fn, "--json"];
  for (const a of opts.args ?? []) args.push("--arg", JSON.stringify(a));
  for (const address of [opts.as ?? []].flat()) args.push(...impersonateArgs(address));
  const { stdout, stderr, code } = await run(resolveBinary(opts), args, forkEnv(opts));
  if (code !== 0) {
    throw new Error(`mirrornet invoke failed (exit ${code}): ${stderr.trim() || stdout.trim()}`);
  }
  return JSON.parse(stdout) as InvokeResult;
}
