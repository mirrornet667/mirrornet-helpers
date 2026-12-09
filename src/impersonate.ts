/** Strkey prefixes accepted for impersonation: classic (G) and contract (C) accounts. */
const STRKEY = /^[GC][A-Z2-7]{55}$/;

export function isImpersonatable(address: string): boolean {
  return STRKEY.test(address);
}

/**
 * CLI flags that impersonate `address` with mocked auth. Mocked auth only exists inside
 * the local fork; nothing is ever signed or submitted to a network.
 */
export function impersonateArgs(address: string): string[] {
  if (!isImpersonatable(address)) {
    throw new Error(`cannot impersonate ${JSON.stringify(address)}: expected a G... or C... strkey`);
  }
  return ["--as", address];
}
