// Minimal stand-in for the `mirrornet` binary, used to test the helpers without Rust or network.
import http from "node:http";

const args = process.argv.slice(2);
const cmd = args[0];
const flag = (name) => {
  const i = args.indexOf(name);
  return i === -1 ? undefined : args[i + 1];
};

const all = (name) => args.flatMap((a, i) => (a === name ? [args[i + 1]] : []));

if (cmd === "invoke") {
  if (flag("--fn") === "boom") {
    console.error("error: contract trapped");
    process.exit(2);
  }
  const argv = [];
  args.forEach((a, i) => a === "--arg" && argv.push(JSON.parse(args[i + 1])));
  console.log(
    JSON.stringify({
      contract: flag("--contract"),
      function: flag("--fn"),
      result: {
        echo: argv,
        as: all("--as").length > 1 ? all("--as") : (flag("--as") ?? null),
        pin: flag("--pin-ledger") ?? null,
        rpc: process.env.MIRRORNET_RPC_URL ?? null,
        rpcFlag: flag("--rpc-url") ?? null,
        ...(args.includes("--offline") ? { offline: true } : {}),
      },
      events: [],
      cost: { cpu_instructions: 1, memory_bytes: 1 },
      ledger: { sequence: 100, protocol_version: 30 },
      warnings: [],
    }),
  );
} else if (cmd === "serve") {
  if (process.env.FAKE_MIRRORNET_CRASH) {
    console.error("bind failed");
    process.exit(3);
  }
  const server = http.createServer((req, res) => {
    let body = "";
    req.on("data", (c) => (body += c));
    req.on("end", () => {
      const { id, method, params } = JSON.parse(body);
      let reply = { result: { status: "healthy" } };
      if (method === "mirrornet_fundAccount") {
        reply = params.address.startsWith("G")
          ? { result: { address: params.address, balance: params.balance ?? "100000000000" } }
          : { error: { code: -32602, message: "not a G... account address" } };
      } else if (method === "fake_info") {
        reply = { result: { rpc: process.env.MIRRORNET_RPC_URL ?? null, argv: args, pid: process.pid } };
      } else if (method === "mirrornet_reset") {
        reply = { result: { status: "reset" } };
      }
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify({ jsonrpc: "2.0", id, ...reply }));
    });
  });
  server.listen(Number(flag("--port")), "127.0.0.1", () => {
    console.log(`mirrornet: listening on http://127.0.0.1:${server.address().port}`);
  });
  // FAKE_MIRRORNET_IGNORE_TERM simulates a server that does not shut down on SIGTERM.
  process.on("SIGTERM", () => process.env.FAKE_MIRRORNET_IGNORE_TERM || process.exit(0));
}
