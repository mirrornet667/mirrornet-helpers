# Wave issue backlog: mirrornet-helpers

Copy each section into a GitHub issue. PRs should say `Closes #<n>`. Complexity maps to Drips Wave points: Trivial 100 · Medium 150 · High 200.

Every issue starts from the same setup and must keep CI green:

```sh
npm ci
npm run lint
npm run typecheck
npm test
npm run build
```

The helpers expect a `mirrornet` binary from [mirrornet-cli](https://github.com/mirrornet667/mirrornet-cli) on `PATH` (or `MIRRORNET_BIN` / `binary` option). Unit tests use an offline process fixture and do not need RPC.

---

## High · Vitest fixture with per-test fork reset

**Context:** `useMirrornet` starts/stops a fork for a suite. Teams want isolated state between tests without restarting the process every time.

**Scope:**

- Add a `reset()` (or CLI-backed) path that clears local writes while keeping the warm disk cache / pin.
- Wire `beforeEach` in the Vitest helper to call reset when configured.
- Document when a full restart is still required (pin change, network change).

**Acceptance criteria:**

- [ ] Two sequential tests can write divergent local state without leaking across `beforeEach`.
- [ ] Offline fixture covers reset success and failure.
- [ ] README / `vitest` export docs updated.

**Test:** `npm test`

---

## High · Example: Soroswap (or SAC) read on a mainnet fork

**Context:** The package README shows `getHealth`. A real DeFi/SAC example proves the helpers against live state.

**Scope:**

- Add `examples/vitest-mainnet-read/` (or similar) that starts the fork, calls a read-only SAC/`decimals` (or Soroswap view) via the SDK or `invoke`.
- Gate the example behind `MIRRORNET_RPC_URL`; keep default `npm test` offline.
- Document install of the CLI binary and cache reuse.

**Acceptance criteria:**

- [ ] Example README with exact commands.
- [ ] Opt-in script exits 0 against mainnet when RPC is set.
- [ ] No secrets in the example.

**Test:** `npm test` (offline) · opt-in example documented

---

## Medium · Richer `invoke` typing and error mapping

**Context:** `InvokeResult` is loosely typed (`unknown` for result/events). Callers want narrower types and stable error classes.

**Scope:**

- Export discriminated error types (`BinaryMissing`, `InvokeFailed`, `InvalidAddress`, …).
- Optionally accept a Zod/JSON-schema for `result` parsing.
- Map CLI stderr into structured fields (`exitCode`, `stderr`, `hint`).

**Acceptance criteria:**

- [ ] Unit tests for each error class using the fake binary fixture.
- [ ] README shows typed error handling.
- [ ] CHANGELOG entry.

**Test:** `npm test`

---

## Medium · Jest (and node:test) lifecycle helpers

**Context:** Not every Stellar JS project uses Vitest. Parity helpers reduce friction.

**Scope:**

- Add `src/jest.ts` (and optionally `src/node-test.ts`) mirroring `useMirrornet` lifecycle.
- Export package subpaths `./jest` (and `./node-test` if implemented).
- Keep Vitest as the primary documented path.

**Acceptance criteria:**

- [ ] Fixture test proves start/stop under Jest or a Jest-like harness.
- [ ] Package `exports` updated; types emitted.
- [ ] README section.

**Test:** `npm test` + documented Jest command

---

## Medium · Wait-for-ready timeout and log streaming UX

**Context:** Slow first RPC fetches can exceed the default ready timeout; failures dump little context.

**Scope:**

- Make ready-timeout configurable; stream child stderr with a `debug` / `onLog` hook.
- Detect “listening” vs crash more reliably on Windows and Unix.
- Document recommended timeouts for cold vs warm cache.

**Acceptance criteria:**

- [ ] Tests cover timeout failure message and successful ready detection.
- [ ] Windows path covered in CI or documented manual check.
- [ ] README configuration table updated.

**Test:** `npm test`

---

## Trivial · Publish-ready package name and engines docs

**Context:** Scoped name `@mirrornet/helpers` may be unavailable on npm; engines already require Node ≥ 22.12.

**Scope:**

- Confirm npm name availability; if taken, switch to `@mirrornet667/helpers` (or similar) consistently in package.json, README, and examples.
- Add a short “Compatibility” table (Node, stellar-sdk, mirrornet-cli version).

**Acceptance criteria:**

- [ ] README and package metadata agree on the name.
- [ ] Compatibility table present.
- [ ] CI still green.

**Test:** `npm run lint && npm run typecheck && npm test`

---

## Trivial · README quick start with copy-paste Vitest snippet

**Context:** New users need a minimal `vitest.config` + test file that starts the fork.

**Scope:**

- Expand README with a full copy-paste Vitest example using `useMirrornet`.
- Link to mirrornet-cli install and SECURITY notes (mocked auth, loopback only).

**Acceptance criteria:**

- [ ] Snippet compiles against exported types.
- [ ] Mentions `MIRRORNET_RPC_URL` / `MIRRORNET_BIN`.

**Test:** docs review
