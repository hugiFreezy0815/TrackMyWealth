// #754: the mocked API for the native builds (port 8747): the depots of this check, everything
// else from ../745-web-check/mock-server.mjs (port 8745).
//   EXPO_PUBLIC_API_URL=http://localhost:8747, on Android also: adb reverse tcp:8747 tcp:8747
import http from "node:http";
import { answer } from "./data.mjs";

http
  .createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost");
    const path = url.pathname.replace("/api/v1", "");
    for await (const _ of req); // the mock ignores request bodies
    const json = { "Content-Type": "application/json" };
    const own = req.method === "GET" && answer(path);
    if (own) return res.writeHead(200, json).end(JSON.stringify(own));
    const response = await fetch(`http://localhost:8745${req.url}`, {
      method: req.method,
    });
    const body = await response.text();
    res.writeHead(response.status, json).end(body);
  })
  .listen(8747, "127.0.0.1", () => console.log("ready"));
