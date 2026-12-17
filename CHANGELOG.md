# Changelog

All notable changes to this project are documented here. The project uses semantic versioning.

## [Unreleased]

### Added
- `startForkServer`, the `useMirrornet` Vitest fixture, `forkClient`, `invoke` and impersonation flags.
- `fundAccount` and `resetFork`.
- `offline` option and several `as` addresses.
- `examples/native-transfer.example.ts`, run with `npm run example`.

### Fixed
- The server port is read from the server's output, so `port: 0` (now the default) works and another
  process on the same port is never mistaken for the fork.
- The RPC URL reaches the binary through `MIRRORNET_RPC_URL` instead of the command line, so an API
  key in it is not visible in process listings.
- `stop()` sends SIGKILL when the server ignores SIGTERM (`stopTimeoutMs`), and a running server is
  killed when the Node process exits.
