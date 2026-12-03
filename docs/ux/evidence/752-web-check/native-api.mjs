// #752: the mocked API for the native builds (port 8747): the S2 data of this check, everything else
// from ../745-web-check/mock-server.mjs. GET /case/gaps or /case/frame switches the data.
//   EXPO_PUBLIC_API_URL=http://localhost:8747, on Android also: adb reverse tcp:8747 tcp:8747
import http from "node:http";
import { historyChange, positions, views } from "./data.mjs";

let name = "frame";
http
  .createServer(async (req, res) => {
    const path = req.url.split("?")[0];
    if (path.startsWith("/case/")) {
      name = path.slice(6);
      return res.end(name);
    }
    const json = { "Content-Type": "application/json" };
    if (/\/accounts\/[^/]+\/positions$/.test(path))
      return res.writeHead(200, json).end(JSON.stringify(positions));
    for await (const _ of req); // the mock ignores request bodies
    if (path.endsWith("/portfolios/p3"))
      return res
        .writeHead(200, json)
        .end(
          JSON.stringify(
            (
              await (
                await fetch("http://localhost:8745/api/v1/portfolios")
              ).json()
            ).content.find((p) => p.id === "p3"),
          ),
        );
    const response = await fetch(`http://localhost:8745${req.url}`, {
      method: req.method,
    });
    let body = await response.json();
    if (path.endsWith("/portfolios/p3/view"))
      body = { ...body, ...views[name] };
    if (path.endsWith("/portfolios/p3/history"))
      body = { ...body, ...historyChange(name, body) };
    res.writeHead(response.status, json).end(JSON.stringify(body));
  })
  .listen(8747, "127.0.0.1", () => console.log("ready"));
