import express from "express";
import { OAuth2Client } from "google-auth-library";
import { DatabaseSync } from "node:sqlite";
import { randomBytes } from "node:crypto";
const app = express(),
  google = new OAuth2Client(),
  clientId = process.env.GOOGLE_CLIENT_ID || "";
const db = new DatabaseSync(process.env.DB_PATH || "kasir.sqlite");
db.exec(
  "CREATE TABLE IF NOT EXISTS accounts(id TEXT PRIMARY KEY, version INTEGER, data TEXT)",
);
const sessions = new Map();
app.use("/api", express.json({ limit: "10mb" }), (req, res, next) => {
  res.set("Cache-Control", "no-store");
  if (req.method === "POST" && !req.is("application/json"))
    return res.sendStatus(403);
  req.sid = req.headers.cookie?.match(/(?:^|; )kasir=([a-f0-9]+)/)?.[1];
  const user = sessions.get(req.sid);
  if (user?.expires > Date.now()) req.user = user;
  next();
});
setInterval(() => {
  for (const [key, value] of sessions)
    if (value.expires < Date.now()) sessions.delete(key);
}, 3600000).unref();
app.post("/api/login", async (req, res) => {
  if (!clientId) return res.sendStatus(503);
  try {
    const ticket = await google.verifyIdToken({
      idToken: req.body.credential,
      audience: clientId,
    });
    const { sub, name, email, email_verified } = ticket.getPayload();
    if (!email_verified) return res.sendStatus(403);
    const sid = randomBytes(32).toString("hex"),
      maxAge = 12 * 3600000;
    sessions.delete(req.sid);
    sessions.set(sid, {
      id: sub,
      name: name || email,
      expires: Date.now() + maxAge,
    });
    res
      .cookie("kasir", sid, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge,
      })
      .sendStatus(200);
  } catch {
    res.sendStatus(401);
  }
});
app.post("/api/logout", (req, res) => {
  sessions.delete(req.sid);
  res.clearCookie("kasir").sendStatus(200);
});
app.get("/api/state", (req, res) => {
  if (!req.user) return res.json({ clientId });
  const row = db.prepare("SELECT * FROM accounts WHERE id=?").get(req.user.id);
  res.json({
    clientId,
    name: req.user.name,
    version: row?.version || 0,
    data: row && JSON.parse(row.data),
  });
});
app.post("/api/state", (req, res) => {
  if (!req.user) return res.sendStatus(401);
  const { version, data } = req.body;
  if (!data || !Array.isArray(data.orders) || !Array.isArray(data.menu))
    return res.sendStatus(400);
  const result =
    version === 0
      ? db
          .prepare("INSERT OR IGNORE INTO accounts VALUES (?,1,?)")
          .run(req.user.id, JSON.stringify(data))
      : db
          .prepare(
            "UPDATE accounts SET data=?, version=version+1 WHERE id=? AND version=?",
          )
          .run(JSON.stringify(data), req.user.id, version);
  res.sendStatus(result.changes ? 200 : 409);
});
app.use(express.static("dist"));
app.listen(process.env.PORT || 3000, "0.0.0.0");
