// #806 native check (port 8806): the #754 depots (synthetic) plus /securities/{id}. Yuh also holds
// "v", so the Position detail shows "Held in 2 depots". Everything else goes to the #745 mock (8745).
import http from "node:http";
import { answer } from "../754-web-check/data.mjs";

const security = (id, p) => ({
  id,
  displayName: p.displayName,
  legalName: p.displayName,
  isin: p.isin,
  syntheticKey: null,
  denominationCurrency: "CHF",
  instrumentType: "ETF",
  assetClass: "EQUITY",
  securityCountry: null,
  issuerCountry: "IE",
  state: "ACTIVE",
  completeness: { complete: true, missingFields: [] },
});

function own(path) {
  const base = answer(path);
  if (path === "/accounts/yu/positions" && base) {
    const v = answer("/accounts/sq/positions").positions.find((p) => p.securityId === "v");
    return { ...base, positions: [...base.positions, { ...v, valueInAccountCurrency: "4000.00", value: "4000.00" }] };
  }
  const m = /^\/securities\/([^/]+)$/.exec(path);
  if (m) {
    for (const a of ["sq", "yu", "vi"]) {
      const p = answer(`/accounts/${a}/positions`).positions.find((x) => x.securityId === m[1]);
      if (p) return security(m[1], p);
    }
  }
  return base;
}

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost");
    const path = url.pathname.replace("/api/v1", "");
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const json = { "Content-Type": "application/json" };
    const body = req.method === "GET" && own(path);
    if (body) return res.writeHead(200, json).end(JSON.stringify(body));
    const response = await fetch(`http://localhost:8745${req.url}`, {
      method: req.method,
      headers: { "content-type": req.headers["content-type"] ?? "application/json" },
      body: chunks.length ? Buffer.concat(chunks) : undefined,
    });
    res.writeHead(response.status, json).end(await response.text());
  })
  .listen(8806, "127.0.0.1", () => console.log("ready"));
