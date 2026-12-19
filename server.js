// 星尘网站本地服务器（零依赖，仅用 Node 内置模块）
// 启动：node server.js   然后访问 http://localhost:3000
const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const DATA_FILE = path.join(ROOT, "messages.json");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

function readMessages() {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, "utf8"));
  } catch {
    return [];
  }
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || "localhost"}`);

  // ===== 接收表单提交 =====
  if (req.method === "POST" && url.pathname === "/api/contact") {
    let body = "";
    req.on("data", (chunk) => { body += chunk; });
    req.on("end", () => {
      res.setHeader("Content-Type", "application/json; charset=utf-8");
      try {
        const msg = JSON.parse(body);
        if (!msg.name || !msg.email || !msg.message) {
          throw new Error("姓名、邮箱和留言均为必填");
        }
        const record = {
          name: String(msg.name).slice(0, 100),
          email: String(msg.email).slice(0, 200),
          message: String(msg.message).slice(0, 5000),
          time: new Date().toISOString(),
        };
        const all = readMessages();
        all.push(record);
        fs.writeFileSync(DATA_FILE, JSON.stringify(all, null, 2));
        console.log(`📨 收到新留言：${record.name} <${record.email}>`);
        res.writeHead(200);
        res.end(JSON.stringify({ ok: true }));
      } catch (e) {
        res.writeHead(400);
        res.end(JSON.stringify({ ok: false, error: e.message }));
      }
    });
    return;
  }

  // ===== 静态文件服务 =====
  let pathname = decodeURIComponent(url.pathname);
  let filePath = path.normalize(path.join(ROOT, pathname === "/" ? "index.html" : pathname));
  // 防止路径穿越，只允许访问网站目录内的文件
  if (!filePath.startsWith(ROOT + path.sep) && filePath !== path.join(ROOT, "index.html")) {
    res.writeHead(403);
    res.end("403 Forbidden");
    return;
  }
  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404);
      res.end("404 Not Found");
      return;
    }
    res.writeHead(200, { "Content-Type": MIME[path.extname(filePath).toLowerCase()] || "application/octet-stream" });
    res.end(data);
  });
});

server.listen(PORT, () => {
  console.log(`✨ 星尘网站已启动：http://localhost:${PORT}`);
  console.log(`📁 留言将保存在：${DATA_FILE}`);
});
