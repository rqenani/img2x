import express from "express";
import multer from "multer";
import { compressImageToTarget } from "./image.js";
import { putObject, publicUrl, makeDeleteToken } from "./storage.js";
import { insertUpload, codeExists } from "./db.js";

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10*1024*1024 } });
const router = express.Router();

const validCode = s => /^[a-zA-Z0-9_-]{3,60}$/.test(s||"");

router.post('/upload-public', upload.single('image'), async (req, res) => {
  try {
    const { code, format='webp', maxKB='200', maxWidth='1600', quality='75' } = req.body;
    if (!req.file) return res.status(400).json({ error: 'Missing image file.' });
    if (!validCode(code)) return res.status(400).json({ error: 'Slug must be [a-zA-Z0-9_-], 3-60 chars.' });
    if (await codeExists(code)) return res.status(409).json({ error: 'Slug already taken. Pick another.' });

    const { buffer, info } = await compressImageToTarget(req.file.buffer, {
      format: String(format).toLowerCase(),
      maxKB: parseInt(maxKB,10),
      maxWidth: parseInt(maxWidth,10),
      quality: parseInt(quality,10)
    });

    const key = `${new Date().toISOString().slice(0,10).replace(/-/g,'/')}/${code}.${info.format}`;
    await putObject({ Key: key, Body: buffer, ContentType: `image/${info.format}`, CacheControl: 'public, max-age=31536000, immutable' });
    const url = publicUrl(key);
    const del = makeDeleteToken(key);

    await insertUpload({ code, key, url, bytes: info.size, width: info.width, height: info.height, format: info.format });

    res.json({ ok: true, code, key, url, bytes: info.size, width: info.width, height: info.height, format: info.format, delete_url: `/v1/delete?key=${encodeURIComponent(key)}&token=${del}` });
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e?.message || 'Error' });
  }
});

export default router;