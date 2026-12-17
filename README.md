# Mirrornet helpers

Run JavaScript tests against live Stellar state: these helpers start a local
[Mirrornet](https://github.com/mirrornet667/mirrornet-cli) fork and point
`@stellar/stellar-sdk` at it.

[![CI](https://github.com/mirrornet667/mirrornet-helpers/actions/workflows/ci.yml/badge.svg)](https://github.com/mirrornet667/mirrornet-helpers/actions/workflows/ci.yml)

## Why it matters for Stellar

Tests that mock token and protocol state can miss real encoding and storage differences. On a fork,
the ordinary SDK flow (prepare, sign, send, poll) runs against the deployed contracts, and nothing is
submitted to the network.

## Install

```sh
cargo install --locked --git https://github.com/mirrornet667/mirrornet-cli mirrornet-cli
npm install --save-dev github:mirrornet667/mirrornet-helpers @stellar/stellar-sdk vitest
```

Requires Node.js 22.12 or later, `@stellar/stellar-sdk` 17 and the `mirrornet` binary on `PATH` (or
set `MIRRORNET_BIN`). The package is not published to the npm registry.

## Quick start

```ts
import { forkClient, fundAccount, startForkServer } from "@mirrornet/helpers";
import { Keypair } from "@stellar/stellar-sdk";

const server = await startForkServer({ rpcUrl: process.env.MIRRORNET_RPC_URL! });
try {
  const user = Keypair.random().publicKey();
  await fundAccount(server.url, user);
  console.log((await forkClient(server.url).getAccount(user)).sequenceNumber());
} finally {
  await server.stop();
}
```

With Vitest:

```ts
import { expect, it } from "vitest";
import { useMirrornet } from "@mirrornet/helpers/vitest";

const fork = useMirrornet({ rpcUrl: process.env.MIRRORNET_RPC_URL!, readyTimeoutMs: 60_000 });

it("is healthy", async () => {
  expect((await fork.client.getHealth()).status).toBe("healthy");
});
```

## Example

[`examples/native-transfer.example.ts`](examples/native-transfer.example.ts) funds two accounts on a
mainnet fork, transfers XLM with the SDK, checks the balance and resets the fork.

```sh
MIRRORNET_RPC_URL=https://soroban-rpc.mainnet.stellar.gateway.fm npm run example
```

## API

| Export | Purpose |
|---|---|
| `startForkServer(options)` | Start `mirrornet serve`; resolves to `{ url, port, stop }` |
| `useMirrornet(options)` from `@mirrornet/helpers/vitest` | Start before a suite and stop after it |
| `forkClient(url)` | `rpc.Server` for the fork |
| `fundAccount(url, address, stroops?)` | Create or fund an account on the fork |
| `resetFork(url)` | Drop local writes |
| `invoke(options)` | Run `mirrornet invoke` and return the parsed report |
| `impersonateArgs`, `isImpersonatable` | Build and check `--as` flags |

### Configuration

| Option / env | Meaning | Default |
|---|---|---|
| `rpcUrl` | Stellar RPC for reads, passed to the binary as `MIRRORNET_RPC_URL` | required unless `offline` |
| `network` | `mainnet`, `testnet` or `futurenet` | `mainnet` |
| `pinLedger` | Pinned ledger and cache directory | latest |
| `offline` | Use only the cache; needs `pinLedger` | `false` |
| `cacheDir` | Disk cache root | `.mirrornet/cache` |
| `binary` / `MIRRORNET_BIN` | Path to `mirrornet` | `mirrornet` on `PATH` |
| `binaryArgs` | Arguments placed before the subcommand | `[]` |
| `port` | Loopback port of the server | `0` (free port) |
| `readyTimeoutMs` | Start timeout in milliseconds | `30000` |
| `stopTimeoutMs` | Wait after SIGTERM before `stop()` sends SIGKILL | `5000` |

`port`, `readyTimeoutMs` and `stopTimeoutMs` apply to the server only. A server that is still
running when the Node process exits is killed.

## Compatibility

| Component | Version |
|---|---|
| Node.js | 22.12 or later |
| `@stellar/stellar-sdk` | 17 (tested with 17.5.0) |
| `mirrornet` CLI | 0.1 (protocol 30) |
| Vitest (optional) | 4 or later (tested with 5.1.2) |

## Testing

```sh
npm ci
npm run lint
npm run typecheck
npm test
npm run build
```

Unit tests use a fake binary (`test/fixtures/fake-mirrornet.mjs`) and need no network. `npm run
example` uses the real binary and reads mainnet.

## Current limitations

- The fork supports contract calls only; classic operations such as `changeTrust` are not applied, so
  classic asset balances other than XLM cannot be set up for new accounts from JavaScript.
- Signatures are not checked, fees are not charged and the ledger does not advance.
- CI does not run the example against a real binary.

See the [RPC method reference](https://github.com/mirrornet667/mirrornet-cli/blob/main/docs/reference/rpc-methods.md)
and [docs/wave-issues.md](docs/wave-issues.md).

## Security

Authorization is mocked and the server listens on `127.0.0.1` only. Never put private keys or private
RPC URLs in tests. See [SECURITY.md](SECURITY.md).

## Contributing and license

See [CONTRIBUTING.md](CONTRIBUTING.md). Licensed under [Apache-2.0](LICENSE).

## Maintainer

[@mirrornet667](https://github.com/mirrornet667)

[![Contributors](https://contrib.rocks/image?repo=mirrornet667/mirrornet-helpers)](https://github.com/mirrornet667/mirrornet-helpers/graphs/contributors)
