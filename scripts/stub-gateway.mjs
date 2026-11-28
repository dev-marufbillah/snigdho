#!/usr/bin/env node
/**
 * Minimal local stand-in for the SSLCommerz API, used to exercise the real
 * integration without live credentials.
 *
 * Implements exactly the two endpoints the app calls:
 *   POST /gwprocess/v4/api.php                      → hosted checkout session
 *   GET  /validator/api/validationserverAPI.php     → authoritative validation
 *
 * Run: node scripts/stub-gateway.mjs [port]
 */
import { createServer } from "node:http";
import crypto from "node:crypto";

const PORT = Number(process.argv[2] ?? 4999);
const STORE_PASSWORD = process.env.SSLCOMMERZ_STORE_PASSWORD ?? "stub-pass";

/** tran_id → { amount, currency } recorded at initiation. */
const sessions = new Map();
/** Amount overrides so tests can simulate a tampered/mismatched confirmation. */
const overrides = new Map();

function readBody(req) {
  return new Promise((resolve) => {
    let data = "";
    req.on("data", (chunk) => (data += chunk));
    req.on("end", () => resolve(data));
  });
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);

  if (req.method === "POST" && url.pathname === "/gwprocess/v4/api.php") {
    const body = new URLSearchParams(await readBody(req));
    if (body.get("store_passwd") !== STORE_PASSWORD) {
      res.writeHead(200, { "Content-Type": "application/json" });
      return res.end(JSON.stringify({ status: "FAILED", failedreason: "Invalid store credentials" }));
    }
    const tranId = body.get("tran_id");
    const amount = Number(body.get("total_amount"));
    sessions.set(tranId, { amount, currency: body.get("currency") ?? "BDT", orderNumber: body.get("value_a") });
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(
      JSON.stringify({
        status: "SUCCESS",
        sessionkey: `stub-${tranId}`,
        GatewayPageURL: `http://127.0.0.1:${PORT}/pay/${tranId}`,
      }),
    );
  }

  if (req.method === "GET" && url.pathname.startsWith("/pay/")) {
    const tranId = url.pathname.split("/")[2];
    const session = sessions.get(tranId);
    res.writeHead(200, { "Content-Type": "text/html" });
    return res.end(
      `<!doctype html><meta charset="utf-8"><title>Stub gateway</title>
       <p>Stub checkout for <code>${tranId}</code> — amount ৳${session?.amount ?? "?"}</p>`,
    );
  }

  if (req.method === "GET" && url.pathname === "/validator/api/validationserverAPI.php") {
    const valId = url.searchParams.get("val_id");
    const tranId = String(valId ?? "").replace(/^val-/, "");
    const session = sessions.get(tranId);
    res.writeHead(200, { "Content-Type": "application/json" });
    if (!session) {
      return res.end(JSON.stringify({ status: "INVALID_TRANSACTION" }));
    }
    const amount = overrides.has(tranId) ? overrides.get(tranId) : session.amount;
    return res.end(
      JSON.stringify({
        status: "VALID",
        tran_id: tranId,
        val_id: valId,
        amount: amount.toFixed(2),
        currency: session.currency,
        bank_tran_id: `BANK${tranId.slice(-6)}`,
      }),
    );
  }

  /* Test-only control endpoints. */
  if (url.pathname === "/__override") {
    overrides.set(url.searchParams.get("tran_id"), Number(url.searchParams.get("amount")));
    res.writeHead(200).end("ok");
    return;
  }
  if (url.pathname === "/__reset") {
    overrides.clear();
    res.writeHead(200).end("ok");
    return;
  }

  res.writeHead(404, { "Content-Type": "application/json" });
  res.end(JSON.stringify({ status: "NOT_FOUND", path: url.pathname }));
});

server.listen(PORT, "127.0.0.1", () => {
  console.log(`stub gateway listening on http://127.0.0.1:${PORT}`);
});

export { STORE_PASSWORD };
