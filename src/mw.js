import rateLimit from "express-rate-limit";
import { cfg } from "./config.js";
import { getClientByKey } from "./db.js";

export const publicLimiter = rateLimit({ windowMs: 60*1000, max: 60, standardHeaders: true, legacyHeaders: false });
export const apiLimiter = rateLimit({ windowMs: 60*1000, max: 300, standardHeaders: true, legacyHeaders: false });

export async function requireAdmin(req, res, next){
  const token = (req.get('Authorization')||'').replace(/^Bearer\s+/i,'');
  if (token && token === cfg.adminToken) return next();
  res.status(401).json({ error: 'Unauthorized' });
}

export async function withClient(req, res, next){
  const key = (req.get('Authorization')||'').replace(/^Bearer\s+/i,'');
  if (!key) return res.status(401).json({ error: 'Missing API key' });
  const client = await getClientByKey(key);
  if (!client || client.active === false) return res.status(403).json({ error: 'Invalid/inactive API key' });
  req.client = client;
  next();
}