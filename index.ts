import Database from "bun:sqlite";
import { mkdir } from "fs/promises";

await mkdir("./data", { recursive: true });

const db = new Database(process.env.DATABASE_URL || "./data/snake.db");
db.exec(`
  CREATE TABLE IF NOT EXISTS scores (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    score INTEGER NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

const html = await Bun.file(`${import.meta.dir}/public/index.html`).text();

export default {
  port: process.env.PORT || 3000,
  async fetch(req: Request) {
    const url = new URL(req.url);

    if (url.pathname === "/api/scores" && req.method === "GET") {
      const rows = db.query("SELECT name, score, created_at FROM scores ORDER BY score DESC LIMIT 10").all();
      return Response.json(rows);
    }

    if (url.pathname === "/api/scores" && req.method === "POST") {
      const body = await req.json() as { name: string; score: number };
      const name = String(body.name || "Anonymous").slice(0, 20);
      const score = Math.max(0, Math.floor(Number(body.score) || 0));
      db.query("INSERT INTO scores (name, score) VALUES (?, ?)").run(name, score);
      const rank = (db.query("SELECT COUNT(*) as c FROM scores WHERE score > ?").get(score) as { c: number }).c + 1;
      return Response.json({ rank });
    }

    return new Response(html, { headers: { "Content-Type": "text/html" } });
  },
};
