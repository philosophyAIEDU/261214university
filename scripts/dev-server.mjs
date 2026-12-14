// 로컬 테스트용 서버: npm run dev → http://localhost:8888
// public/ 정적 파일을 보여 주고, /api/chat 은 Netlify 함수와 같은 코드를 실행합니다.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, normalize } from "node:path";
import { Readable } from "node:stream";
import handler from "../netlify/functions/chat.mjs";

const PORT = Number(process.env.PORT || 8888);
const root = new URL("../public/", import.meta.url);
const types = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml" };

createServer(async (req, res) => {
  if (req.url === "/api/chat") {
    const chunks = [];
    for await (const c of req) chunks.push(c);
    const response = await handler(
      new Request(`http://localhost${req.url}`, { method: req.method, body: req.method === "POST" ? Buffer.concat(chunks) : undefined }),
    );
    res.writeHead(response.status, Object.fromEntries(response.headers));
    if (response.body) Readable.fromWeb(response.body).pipe(res);
    else res.end();
    return;
  }
  const path = normalize(req.url.split("?")[0] === "/" ? "index.html" : req.url.split("?")[0].slice(1));
  if (path.startsWith("..")) return res.writeHead(403).end();
  try {
    const data = await readFile(new URL(path, root));
    res.writeHead(200, { "content-type": types[extname(path)] || "application/octet-stream" }).end(data);
  } catch {
    res.writeHead(404).end("Not found");
  }
}).listen(PORT, () => console.log(`http://localhost:${PORT}`));
