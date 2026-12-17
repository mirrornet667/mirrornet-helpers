# Contributing

Open tasks are in [docs/wave-issues.md](docs/wave-issues.md). Comment on an issue before starting so
work is not duplicated.

Run these on Node.js 22.12 or later before opening a pull request:

```sh
npm ci
npm run lint
npm run typecheck
npm test
npm run build
```

Extend the fake binary (`test/fixtures/fake-mirrornet.mjs`) when changing startup, shutdown or how
the CLI is called, and run `npm run example` with a real binary when changing server behaviour.
Write `Closes #<issue>` in the pull request and keep secrets out of fixtures.
