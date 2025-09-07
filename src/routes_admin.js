import express from "express";
import { requireAdmin } from "./mw.js";
import { createClient, listClients } from "./db.js";

const router = express.Router();

router.post('/clients/create', requireAdmin, async (req, res) => {
  try{
    const { name, plan='free', rpm=120, daily=1000 } = req.body||{};
    const out = await createClient({ name, plan, limits: { rpm, daily }, active: true });
    res.json({ ok:true, ...out });
  }catch(e){
    console.error(e);
    res.status(500).json({ error: e?.message || 'Error' });
  }
});

router.get('/clients', requireAdmin, async (req, res) => {
  try{
    const cls = await listClients();
    res.json({ ok:true, clients: cls });
  }catch(e){
    console.error(e);
    res.status(500).json({ error: e?.message || 'Error' });
  }
});

export default router;