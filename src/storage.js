import { S3Client, PutObjectCommand, DeleteObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import crypto from "crypto";
import { cfg } from "./config.js";

export const s3 = new S3Client({
  region: cfg.s3.region,
  endpoint: cfg.s3.endpoint,
  forcePathStyle: true,
  credentials: { accessKeyId: cfg.s3.accessKeyId, secretAccessKey: cfg.s3.secretAccessKey }
});

export async function putObject({Key, Body, ContentType, CacheControl}){
  await s3.send(new PutObjectCommand({ Bucket: cfg.s3.bucket, Key, Body, ContentType, CacheControl, ACL: 'public-read' }));
}
export async function deleteObject(Key){
  await s3.send(new DeleteObjectCommand({ Bucket: cfg.s3.bucket, Key }));
}
export function publicUrl(Key){
  if (cfg.s3.publicBaseUrl) return `${cfg.s3.publicBaseUrl.replace(/\/$/,'')}/${Key}`;
  const base = cfg.s3.endpoint?.replace(/^https?:\/\//,'') || 's3.amazonaws.com';
  return `https://${cfg.s3.bucket}.${base}/${Key}`;
}
export function makeDeleteToken(Key){
  return crypto.createHmac('sha256', cfg.deleteSecret).update(Key).digest('base64url');
}
export function verifyDeleteToken(Key, token){
  try{
    const exp = makeDeleteToken(Key);
    return crypto.timingSafeEqual(Buffer.from(exp), Buffer.from(token));
  }catch{return false;}
}
export async function getObjectStream(Key){
  const resp = await s3.send(new GetObjectCommand({ Bucket: cfg.s3.bucket, Key }));
  return {
    Body: resp.Body,
    ContentType: resp.ContentType || 'application/octet-stream',
    ContentLength: resp.ContentLength,
    CacheControl: resp.CacheControl || 'public, max-age=31536000, immutable'
  };
}