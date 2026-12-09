// Minimal stand-in for the `mirrornet` binary, used to test the helpers without Rust or network.
import http from "node:http";

const args = process.argv.slice(2);
const cmd = args[0];
const flag = (name) => {
  const i = args.indexOf(name);
  return i === -1 ? undefined : args[i + 1];
};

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
      result: { echo: argv, as: flag("--as") ?? null, pin: flag("--pin-ledger") ?? null },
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
      const { id } = JSON.parse(body);
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify({ jsonrpc: "2.0", id, result: { status: "healthy" } }));
    });
  });
  server.listen(Number(flag("--port")), "127.0.0.1");
  process.on("SIGTERM", () => process.exit(0));
}
