// #684 native check (port 8689): the answers of data.mjs. Everything else goes to
// ../745-web-check/mock-server.mjs (port 8745).
import http from "node:http";
import { answer } from "./data.mjs";

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost");
    const json = { "Content-Type": "application/json" };
    const own =
      req.method === "GET" &&
      answer(url.pathname.replace("/api/v1", ""), url.searchParams);
    if (own) return res.writeHead(200, json).end(JSON.stringify(own));
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const response = await fetch(`http://localhost:8745${req.url}`, {
      method: req.method,
      headers: { "content-type": "application/json" },
      body: chunks.length ? Buffer.concat(chunks) : undefined,
    });
    res.writeHead(response.status, json).end(await response.text());
  })
  .listen(8689, "127.0.0.1", () => console.log("ready"));
