// #753: the mocked API for the native builds (port 8747): the accounts of this check, everything
// else from ../745-web-check/mock-server.mjs.
//   EXPO_PUBLIC_API_URL=http://localhost:8747, on Android also: adb reverse tcp:8747 tcp:8747
import http from "node:http";
import { accounts, answer } from "./data.mjs";

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost");
    const path = url.pathname.replace("/api/v1", "");
    for await (const _ of req); // the mock ignores request bodies
    const json = { "Content-Type": "application/json" };
    const own = req.method === "GET" && answer(path, url.searchParams);
    if (own) return res.writeHead(200, json).end(JSON.stringify(own));
    const response = await fetch(`http://localhost:8745${req.url}`, {
      method: req.method,
    });
    let body = await response.json();
    if (path === "/accounts") body = { ...body, content: accounts };
    res.writeHead(response.status, json).end(JSON.stringify(body));
  })
  .listen(8747, "127.0.0.1", () => console.log("ready"));
