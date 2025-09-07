import sharp from "sharp";
export async function compressImageToTarget(buffer, { format='webp', maxKB=200, maxWidth=1600, quality=75 } = {}){
  const base = sharp(buffer, { failOn: { errorOn: 'none' } }).rotate();
  const meta = await base.metadata();
  let p = base;
  if (meta.width && meta.width > maxWidth) p = p.resize({ width: maxWidth });
  const encode = q => p.clone().toFormat(format, { quality: q });
  let q = quality, out;
  for (; q >= 40; q -= 7){
    const result = await encode(q).toBuffer({ resolveWithObject: true });
    out = result;
    if (result.data.length <= maxKB * 1024) break;
  }
  const mm = await sharp(out.data).metadata();
  return { buffer: out.data, info: { size: out.data.length, width: mm.width||null, height: mm.height||null, format } };
}