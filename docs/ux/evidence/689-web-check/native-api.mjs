// #689 native check (port 8689): the answers of data.mjs, and a Reconcile that can be decided. All
// other requests go to ../745-web-check/mock-server.mjs (port 8745).
import http from "node:http";
import { answers } from "./data.mjs";

const RESULT = "/accounts/viac/reconciliations/r1";
const state = structuredClone(answers);
// On the device, Reconcile opens from the inbox, so the check names the account of M15.
Object.assign(state["/data-checks"].open[0], {
  accountId: "viac",
  accountName: "3a Global 100",
  portfolioName: "VIAC 3a",
  differenceAmount: "-12.40",
  currency: "CHF",
  asOf: "2026-09-30",
  probableCause: "UNRECORDED_FEE",
  affectedSections: ["PILLAR_3A"],
});
const settle = (status) => {
  state[RESULT] = {
    ...state[RESULT],
    status,
    version: state[RESULT].version + 1,
  };
  state["/data-checks"].open = state["/data-checks"].open.filter(
    (c) => c.reconciliationId !== "r1",
  );
  return state[RESULT];
};

function own(method, path, body) {
  if (method === "GET") return state[path];
  if (method !== "POST") return undefined;
  if (path === "/accounts/viac/transactions")
    return settle("RESOLVED") && { id: "t1" };
  if (path === `${RESULT}/accept`)
    return body.note ? settle("ACCEPTED") : undefined;
  if (path === `${RESULT}/dismiss`)
    return body.note ? settle("DISMISSED") : undefined;
  return undefined;
}

http
  .createServer(async (req, res) => {
    const path = new URL(req.url, "http://localhost").pathname.replace(
      "/api/v1",
      "",
    );
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const sent = Buffer.concat(chunks);
    const json = { "Content-Type": "application/json" };
    const body = own(req.method, path, sent.length ? JSON.parse(sent) : {});
    if (req.method !== "GET")
      console.log(
        req.method,
        path,
        req.headers["if-match"] ?? "",
        sent.length && path.includes("accounts") ? String(sent) : "",
      );
    if (body) return res.writeHead(200, json).end(JSON.stringify(body));
    const response = await fetch(`http://localhost:8745${req.url}`, {
      method: req.method,
      headers: { "content-type": "application/json" },
      body: sent.length ? sent : undefined,
    });
    res.writeHead(response.status, json).end(await response.text());
  })
  .listen(8689, "127.0.0.1", () => console.log("ready"));
