// Local preview of both pages, with the real headers: http://localhost:8797/?host=name.accurova.com
import http from "node:http";
import { notFound } from "../src/worker.js";

http.createServer(async (req, res) => {
  const host = new URL(req.url, "http://localhost").searchParams.get("host") || "wingmates.thebooleanjulian.dev";
  const page = notFound(new Request(`https://${host}/`, { headers: { Accept: "text/html" } }));
  res.writeHead(page.status, Object.fromEntries(page.headers));
  res.end(await page.text());
}).listen(8797, "127.0.0.1", () => console.log("http://localhost:8797"));
