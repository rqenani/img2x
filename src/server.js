import express from "express";
import helmet from "helmet";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import { cfg } from "./config.js";
import publicRoutes from "./routes_public.js";
import apiRoutes from "./routes_api.js";
import adminRoutes from "./routes_admin.js";
import { publicLimiter, apiLimiter } from "./mw.js";
import { getUploadByCode } from "./db.js";
import { getObjectStream } from "./storage.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: cfg.corsOrigin }));
app.use(express.json({ limit: '1mb' }));

// Health
app.get('/healthz', (_,res)=>res.json({ ok:true }));

// Static frontend
app.use('/ui', express.static(path.join(__dirname, '..', 'web')));

// Public uploader endpoints (no auth)
app.use('/v1', publicLimiter, publicRoutes);

// API endpoints (clients with API keys)
app.use('/v1', apiLimiter, apiRoutes);

// Admin API
app.use('/admin/api', adminRoutes);

// Raw bytes: GET /raw/:code  -> stream image bytes (no redirect)
app.get('/raw/:code', async (req, res) => {
  try{
    const code = String(req.params.code||'');
    const doc = await getUploadByCode(code);
    if (!doc || !doc.key) return res.status(404).send('Not found');
    const { Body, ContentType, CacheControl, ContentLength } = await getObjectStream(doc.key);
    res.setHeader('Content-Type', ContentType);
    if (CacheControl) res.setHeader('Cache-Control', CacheControl);
    if (ContentLength) res.setHeader('Content-Length', String(ContentLength));
    Body.pipe(res);
  }catch(e){
    console.error(e);
    res.status(500).send('Error');
  }
});

// Slug redirect: GET /:code  -> redirect to image URL
app.get('/:code', async (req, res) => {
  try{
    const code = String(req.params.code||'');
    const doc = await getUploadByCode(code);
    if (!doc || !doc.url) return res.status(404).send('Not found');
    return res.redirect(302, doc.url);
  }catch(e){
    console.error(e);
    res.status(500).send('Error');
  }
});

// Root: serve public uploader UI
app.get('/', (req,res)=>{
  res.sendFile(path.join(__dirname, '..', 'web', 'index.html'));
});
// Admin UI
app.get('/admin', (req,res)=>{
  res.sendFile(path.join(__dirname, '..', 'web', 'admin.html'));
});

app.listen(cfg.port, ()=>{
  console.log('tinyimg2url listening on :' + cfg.port);
});