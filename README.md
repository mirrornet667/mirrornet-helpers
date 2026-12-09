# Mirrornet helpers

TypeScript helpers for running Vitest/Jest-style tests against a local [Mirrornet](https://github.com/mirrornet667/mirrornet-cli) fork of live Stellar state. The helper starts the Rust CLI on an ephemeral loopback port, waits for readiness, and cleans up the child process.

[![CI](https://github.com/mirrornet667/mirrornet-helpers/actions/workflows/ci.yml/badge.svg)](https://github.com/mirrornet667/mirrornet-helpers/actions/workflows/ci.yml)

## Why it matters for Stellar

JS tests that only mock Blend, Soroswap or SAC state miss real encoding and storage shape bugs. Mirrornet forks ledger entries lazily from RPC into a local host; these helpers wire that fork into Node test runners without embedding secrets or submitting transactions.

## Install

```sh
# Install the CLI from the mirrornet-cli checkout first (provides `mirrornet` on PATH)
cargo install --locked --path /path/to/mirrornet-cli/crates/mirrornet-cli

npm install @mirrornet/helpers   # or npm pack from this checkout until published
```

Requires Node.js 22.12 or later, `@stellar/stellar-sdk` 17 (peer), and a `mirrornet` binary (`PATH`, `MIRRORNET_BIN`, or `binary` option).

## 5-minute quick start

```ts
import { forkClient, startForkServer } from "@mirrornet/helpers";

const server = await startForkServer({
  network: "mainnet",
  rpcUrl: process.env.MIRRORNET_RPC_URL!,
});
try {
  console.log(await forkClient(server.url).getHealth());
} finally {
  await server.stop();
}
```

### Vitest suite fixture

```ts
import { describe, expect, it } from "vitest";
import { useMirrornet } from "@mirrornet/helpers/vitest";

const fork = useMirrornet({
  network: "mainnet",
  rpcUrl: process.env.MIRRORNET_RPC_URL!,
});

describe("fork", () => {
  it("is healthy", async () => {
    expect((await fork.client.getHealth()).status).toBe("healthy");
  });
});
```

## API

| Export | Role |
|---|---|
| `startForkServer(opts)` | Spawn `mirrornet serve`, wait for `listening`, return `{ url, stop }` |
| `forkClient(url)` | `@stellar/stellar-sdk` `rpc.Server` pointed at the fork |
| `invoke(opts)` | Run `mirrornet invoke` and parse JSON (result, events, cost) |
| `impersonateArgs` / `isImpersonatable` | Validate / build `--as` flags for `G...` / `C...` |
| `useMirrornet` (`@mirrornet/helpers/vitest`) | `beforeAll` / `afterAll` lifecycle |

### Configuration

| Option / env | Meaning | Default |
|---|---|---|
| `network` | `mainnet` \| `testnet` \| `futurenet` | `mainnet` |
| `rpcUrl` | Stellar RPC for lazy reads | required |
| `pinLedger` | Pin ledger + cache namespace | latest |
| `cacheDir` | Disk cache root | CLI default |
| `binary` / `MIRRORNET_BIN` | Path to `mirrornet` | `mirrornet` on PATH |
| `binaryArgs` | Args before the subcommand (test fixtures) | `[]` |
| `port` | Preferred loopback port (`0` = ephemeral) | ephemeral |

Fork authorization is mocked. The local endpoint binds to `127.0.0.1` only.

## Compatibility

| Component | Version |
|---|---|
| Node.js | ≥ 22.12 |
| `@stellar/stellar-sdk` | ^17 |
| `mirrornet` CLI | 0.1.x (protocol 30 host) |
| Vitest (optional peer) | ≥ 4 |

## Testing

```sh
npm ci
npm run lint
npm run typecheck
npm test
npm run build
```

Helper unit tests use an offline process fixture (`test/fixtures/fake-mirrornet.mjs`) and do not need a real binary or RPC. Live examples are backlog — see [docs/ISSUES.md](docs/ISSUES.md).

## Security

See [SECURITY.md](SECURITY.md). Never put private keys or private RPC credentials in fixtures. Mainnet use is read-only through your RPC provider.

## Contributing and license

[CONTRIBUTING.md](CONTRIBUTING.md), starter backlog in [docs/ISSUES.md](docs/ISSUES.md). Licensed under [Apache-2.0](LICENSE).
