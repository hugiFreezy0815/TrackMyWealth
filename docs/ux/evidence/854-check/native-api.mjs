// #854 native check (port 8689): the import of data.mjs; every other request goes to
// ../745-web-check/mock-server.mjs (port 8745).
import http from "node:http";
import { importApi } from "./data.mjs";
const api = importApi(process.argv[2] === "de");
http
  .createServer(async (req, res) => {
    const url = new URL(req.url, "http://localhost");
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    const sent = Buffer.concat(chunks);
    const path = url.pathname.replace("/api/v1", "");
    const about = path.includes("/imports/");
    const answer = api(
      req.method,
      path,
      url.searchParams,
      req.headers["if-match"],
      about && sent.length ? JSON.parse(sent) : {},
    );
    if (about && req.method !== "GET")
      console.log(
        req.method,
        path.split("/rows")[1] ?? path,
        req.headers["if-match"],
        String(sent),
        answer?.status,
      );
    if (answer)
      return res
        .writeHead(answer.status, {
          "Content-Type":
            answer.status < 400
              ? "application/json"
              : "application/problem+json",
        })
        .end(JSON.stringify(answer.body));
    const response = await fetch(`http://localhost:8745${req.url}`, {
      method: req.method,
      headers: { "content-type": "application/json" },
      body: sent.length ? sent : undefined,
    });
    res
      .writeHead(response.status, { "Content-Type": "application/json" })
      .end(await response.text());
  })
  .listen(8689, "127.0.0.1", () => console.log("ready"));
