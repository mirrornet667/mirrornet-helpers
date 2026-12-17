# Wave issues

Open tasks for contributors, each sized to fit one Wave sprint. Complexity maps to Drips Wave
points: Trivial 100, Medium 150, High 200. A pull request should say `Closes #<issue number>`.

Every change must keep these green:

```sh
npm ci
npm run lint
npm run typecheck
npm test
```

Unit tests use a small fake of the `mirrornet` binary and need neither Rust nor an RPC.

Maintainers create the issues with `scripts/create-issues.sh` (`--dry-run` to preview).

---

## feat(examples): swap on Soroswap on a mainnet fork

- Complexity: High (200)
- Type: feature

### Summary

The repository has a native XLM transfer example. A swap through the live Soroswap router shows
the helpers against a multi-contract protocol: quote, swap XLM for a token, check both balances.
Resolve the router and token addresses from Soroswap's published deployment files and link them.
A token balance on the fork needs a trustline (see the `mirrornet_setTrustline` issue in
mirrornet-cli) or a contract token.

Affected files: a new `examples/soroswap-swap.example.ts`, `README.md`.

### Acceptance Criteria

- [ ] `npm run example` performs the swap with `MIRRORNET_RPC_URL` set.
- [ ] Contract addresses are cited with a source link.
- [ ] `npm test` stays offline.

### Tech Stack

TypeScript, Vitest, @stellar/stellar-sdk 17. Test: `npm run example`.

---

## feat(args): build invoke arguments from JavaScript values

- Complexity: Medium (150)
- Type: feature

### Summary

`invoke` takes ScVal JSON such as `{"i128":"5"}`, written by hand. Small builders
(`u32`, `i128`, `symbol`, `address`, `vec`, `map`) with range checks would prevent mistakes.

Affected files: a new `src/args.ts`, `src/index.ts`, `test/`.

### Acceptance Criteria

- [ ] Builders cover the integer types, symbol, string, bytes, address, vec and map.
- [ ] Out-of-range integers throw before the process is spawned.
- [ ] Tests pin the JSON produced for each builder.

### Tech Stack

TypeScript. Test: `npm test`.

---

## feat(errors): typed errors for invoke and server start

- Complexity: Medium (150)
- Type: feature

### Summary

Every failure is a plain `Error` with a message, so callers match on text. Distinct classes for a
missing binary, a failed invocation (with `exitCode` and `stderr`) and a startup timeout make test
code clearer.

Affected files: `src/invoke.ts`, `src/server.ts`, a new `src/errors.ts`.

### Acceptance Criteria

- [ ] Each failure path throws its own exported class with structured fields.
- [ ] Existing messages stay readable.
- [ ] Tests cover each class with the fake binary.

### Tech Stack

TypeScript. Test: `npm test`.

---

## feat(jest): add Jest and node:test lifecycle helpers

- Complexity: Medium (150)
- Type: feature

### Summary

`useMirrornet` covers Vitest. Projects on Jest or `node:test` have to write the start and stop
hooks themselves.

Affected files: new `src/jest.ts` and `src/node-test.ts`, `package.json` exports, `README.md`.

### Acceptance Criteria

- [ ] `./jest` and `./node-test` subpath exports with types.
- [ ] A test proves start and stop under `node:test`.
- [ ] Jest stays an optional peer dependency.

### Tech Stack

TypeScript, Jest, node:test. Test: `npm test`.

---

## ci: run the fork example on demand

- Complexity: Medium (150)
- Type: ci

### Summary

CI checks the helpers against a fake binary only. A manually dispatched job that installs the CLI
from mirrornet-cli and runs `npm run example` checks the two repositories together.

Affected files: `.github/workflows/ci.yml`.

### Acceptance Criteria

- [ ] A `workflow_dispatch` job installs a chosen mirrornet-cli ref, with caching.
- [ ] The RPC URL comes from a repository variable.
- [ ] Pull request checks are unchanged.

### Tech Stack

GitHub Actions, cargo, npm. Test: dispatch the workflow on a fork.

---

## feat(token): read SEP-41 balances on the fork

- Complexity: Trivial (100)
- Type: feature

### Summary

The example builds a simulation by hand to read a balance. Move that into an exported
`tokenBalance(client, contractId, address, networkPassphrase)` helper.

Affected files: a new `src/token.ts`, `examples/native-transfer.example.ts`, `test/`.

### Acceptance Criteria

- [ ] Returns a `bigint`; a failed simulation throws with its error text.
- [ ] The example uses the helper.
- [ ] A test covers both paths without a network.

### Tech Stack

TypeScript, @stellar/stellar-sdk 17. Test: `npm test`.

---

## feat(vitest): reset the fork before each test

- Complexity: Trivial (100)
- Type: feature

### Summary

`useMirrornet` keeps local writes for the whole file, so tests can leak state into each other
unless each one calls `resetFork`.

Affected files: `src/vitest.ts`, `test/`, `README.md`.

### Acceptance Criteria

- [ ] `useMirrornet({ ..., resetEach: true })` calls `resetFork` in `beforeEach`.
- [ ] Default behaviour is unchanged.
- [ ] A test with the fake binary proves the call happens.

### Tech Stack

TypeScript, Vitest. Test: `npm test`.

---

## feat(server): stream server logs through an onLog hook

- Complexity: Trivial (100)
- Type: feature

### Summary

The fork server writes fetch errors to stderr. The helper keeps only a tail for startup failures,
so problems during a test are invisible.

Affected files: `src/server.ts`, `test/`, `README.md`.

### Acceptance Criteria

- [ ] `onLog(line)` receives each stderr line while the server runs.
- [ ] A test with the fake binary covers it.

### Tech Stack

TypeScript, Node child_process. Test: `npm test`.
