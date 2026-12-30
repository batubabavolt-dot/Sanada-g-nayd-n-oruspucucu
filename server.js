const express = require("express");
const Database = require("better-sqlite3");
const crypto = require("crypto");
const path = require("path");

const app = express();
const db = new Database(process.env.DB_FILE || "links.db");
const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || "";
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;

db.exec(`
  CREATE TABLE IF NOT EXISTS links (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    target TEXT NOT NULL,
    clicks INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS visits (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    link_id INTEGER NOT NULL,
    visited_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
    device TEXT NOT NULL DEFAULT 'Other',
    referrer TEXT NOT NULL DEFAULT 'Direct',
    FOREIGN KEY(link_id) REFERENCES links(id)
  );
`);

app.use(express.json({limit:"20kb"}));
app.use(express.static(path.join(__dirname, "public")));

function auth(req, res, next) {
  const supplied = req.headers["x-admin-password"] || req.body.adminPassword;
  if (!ADMIN_PASSWORD || supplied !== ADMIN_PASSWORD) {
    return res.status(401).json({error:"Admin password is missing or incorrect. Set ADMIN_PASSWORD in your environment."});
  }
  next();
}
function deviceFromUA(ua="") {
  if (/mobile|android|iphone/i.test(ua)) return "Mobile";
  if (/tablet|ipad/i.test(ua)) return "Tablet";
  if (/windows|macintosh|linux/i.test(ua)) return "Desktop";
  return "Other";
}
function validTarget(value) {
  try { const u = new URL(value); return ["http:","https:"].includes(u.protocol); }
  catch { return false; }
}
app.get("/api/health", (req,res)=>res.json({ok:true, service:"link tracker"}));
app.post("/api/links", auth, (req,res)=>{
  const name = String(req.body.name || "").trim().slice(0,100);
  const target = String(req.body.target || "").trim();
  if (!name || !validTarget(target)) return res.status(400).json({error:"Link adı ve geçerli http/https hedef adresi gerekli."});
  let code;
  do { code = crypto.randomBytes(4).toString("hex"); }
  while (db.prepare("SELECT id FROM links WHERE code=?").get(code));
  const result = db.prepare("INSERT INTO links(code,name,target) VALUES(?,?,?)").run(code,name,target);
  res.json({id:result.lastInsertRowid,code,name,target,shortUrl:`${BASE_URL}/t/${code}`,clicks:0});
});
app.get("/api/links", auth, (req,res)=>{
  const links = db.prepare("SELECT id,code,name,target,clicks,created_at FROM links ORDER BY id DESC").all()
    .map(x=>({...x,shortUrl:`${BASE_URL}/t/${x.code}`} ));
  const total = db.prepare("SELECT COALESCE(SUM(clicks),0) n FROM links").get().n;
  res.json({links,totalClicks:total});
});
app.delete("/api/links/:id", auth, (req,res)=>{
  const id = Number(req.params.id);
  db.prepare("DELETE FROM visits WHERE link_id=?").run(id);
  const result = db.prepare("DELETE FROM links WHERE id=?").run(id);
  res.json({deleted:result.changes===1});
});
app.get("/api/links/:id/analytics", auth, (req,res)=>{
  const id=Number(req.params.id);
  const link=db.prepare("SELECT id,name,clicks FROM links WHERE id=?").get(id);
  if(!link) return res.status(404).json({error:"Link bulunamadı"});
  const devices=db.prepare("SELECT device,COUNT(*) count FROM visits WHERE link_id=? GROUP BY device").all(id);
  const refs=db.prepare("SELECT referrer,COUNT(*) count FROM visits WHERE link_id=? GROUP BY referrer").all(id);
  const recent=db.prepare("SELECT visited_at,device,referrer FROM visits WHERE link_id=? ORDER BY id DESC LIMIT 30").all(id);
  res.json({link,devices,referrers:refs,recent});
});
app.get("/t/:code", (req,res)=>{
  const link=db.prepare("SELECT id,target FROM links WHERE code=?").get(req.params.code);
  if(!link) return res.status(404).send("Bu takip bağlantısı bulunamadı.");
  const ua=req.get("user-agent")||"";
  const rawRef=req.get("referer")||"";
  let ref="Direct";
  try { if(rawRef) ref=new URL(rawRef).hostname.slice(0,100); } catch {}
  // IP address is deliberately not collected or stored.
  db.prepare("UPDATE links SET clicks=clicks+1 WHERE id=?").run(link.id);
  db.prepare("INSERT INTO visits(link_id,device,referrer) VALUES(?,?,?)").run(link.id,deviceFromUA(ua),ref);
  res.redirect(302,link.target);
});
app.listen(PORT,()=>console.log(`Link paneli çalışıyor: ${BASE_URL}`));
