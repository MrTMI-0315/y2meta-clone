// server.js
const express = require("express");
const cors = require("cors");
const { spawn } = require("child_process");

const app = express();
app.use(cors());

// 0) 기본 루트
app.get("/", (req, res) => {
  res.send("Server is running! 🚀");
});

// 1) hello
app.get("/hello", (req, res) => {
  res.send("Hello API!");
});

// 2) json
app.get("/json", (req, res) => {
  res.json({ message: "Hello JSON!", time: new Date() });
});

// 3) user/:id
app.get("/user/:id", (req, res) => {
  res.json({ userId: req.params.id });
});

// 4) search (?q=검색어)
app.get("/search", (req, res) => {
  const q = req.query.q || "none";
  res.json({ result: `You searched for: ${q}` });
});

// 5) NEW: YouTube inspect (메타데이터 조회)
app.get("/api/inspect", (req, res) => {
  const url = String(req.query.url || "");
  if (!/^https?:\/\/(www\.)?(youtube\.com|youtu\.be)\//.test(url)) {
    return res.status(400).json({ error: "YouTube URL only" });
  }

  const y = spawn("yt-dlp", ["-J", url]); // -J = JSON 메타데이터
  let out = "", err = "";
  y.stdout.on("data", d => (out += d));
  y.stderr.on("data", d => (err += d));
  y.on("close", code => {
    if (code !== 0) {
      return res.status(500).json({ error: "yt-dlp failed", detail: err });
    }
    try {
      const meta = JSON.parse(out);
      const audioOptions = (meta.formats || [])
        .filter(f => (f.acodec || "none") !== "none")
        .map(f => ({ id: f.format_id, ext: f.ext, abr: f.abr || null }));
      res.json({
        title: meta.title,
        uploader: meta.uploader,
        duration: meta.duration,
        thumbnail: meta.thumbnail,
        audioOptions
      });
    } catch {
      res.status(500).json({ error: "parse failed" });
    }
  });
});

const PORT = 3001;
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
