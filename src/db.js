import { cfg } from './config.js';
import { customAlphabet } from 'nanoid';
import pg from 'pg';

const nano = customAlphabet('0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz', 16);

let mode = 'memory';
let pool = null;
const mem = { clients: new Map(), uploads: new Map() };

if (cfg.databaseUrl) {
  mode = 'pg';
  pool = new pg.Pool({ connectionString: cfg.databaseUrl, max: 5 });
  const init = async()=>{
    await pool.query(`
      create table if not exists clients (
        id text primary key,
        name text not null,
        api_key text unique not null,
        plan text not null,
        limits_rpm int not null,
        limits_daily int not null,
        active boolean not null,
        created_at timestamp not null default now()
      );
      create table if not exists uploads (
        code text primary key,
        key text not null,
        url text not null,
        bytes int,
        width int,
        height int,
        format text,
        client_id text,
        created_at timestamp not null default now()
      );
    `);
  };
  init().catch(e=>console.error('DB init error', e));
}

export async function createClient({ name, plan='free', limits={rpm:120, daily:1000}, active=true }){
  const id = nano();
  const apiKey = nano() + nano();
  if (mode==='pg'){
    await pool.query(
      `insert into clients (id, name, api_key, plan, limits_rpm, limits_daily, active) values ($1,$2,$3,$4,$5,$6,$7)`,
      [id, name, apiKey, plan, limits.rpm|0, limits.daily|0, !!active]
    );
  } else {
    mem.clients.set(id, { id, name, apiKey, plan, limits, active, created_at: new Date() });
  }
  return { id, apiKey };
}

export async function listClients(limit=200){
  if (mode==='pg'){
    const { rows } = await pool.query(`
      select id, name, api_key as "apiKey", plan,
             limits_rpm as rpm, limits_daily as daily, active, created_at
      from clients order by created_at desc limit $1`, [limit]);
    return rows.map(r=>({ id:r.id, name:r.name, apiKey:r.apiKey, plan:r.plan, limits:{rpm:r.rpm, daily:r.daily}, active:r.active, createdAt:r.created_at }));
  } else {
    return [...mem.clients.values()].map(c=>({ ...c }));
  }
}

export async function getClientByKey(apiKey){
  if (mode==='pg'){
    const { rows } = await pool.query(`select id, name, plan, limits_rpm as rpm, limits_daily as daily, active from clients where api_key=$1 limit 1`, [apiKey]);
    if (!rows.length) return null;
    const r = rows[0];
    return { id:r.id, name:r.name, plan:r.plan, limits:{rpm:r.rpm, daily:r.daily}, active:r.active };
  } else {
    for (const c of mem.clients.values()){
      if (c.apiKey===apiKey) return c;
    }
    return null;
  }
}

export async function codeExists(code){
  if (mode==='pg'){
    const { rows } = await pool.query(`select 1 from uploads where code=$1 limit 1`, [code]);
    return !!rows.length;
  } else {
    return mem.uploads.has(code);
  }
}

export async function insertUpload(doc){
  if (mode==='pg'){
    await pool.query(
      `insert into uploads (code, key, url, bytes, width, height, format, client_id) values ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [doc.code, doc.key, doc.url, doc.bytes|0, doc.width|0, doc.height|0, doc.format, doc.clientId||null]
    );
  } else {
    if (mem.uploads.has(doc.code)) throw new Error('code exists');
    mem.uploads.set(doc.code, { ...doc, created_at: new Date() });
  }
}

export async function upsertUpload(doc){
  if (mode==='pg'){
    await pool.query(
      `insert into uploads (code, key, url, bytes, width, height, format, client_id) values ($1,$2,$3,$4,$5,$6,$7,$8)
       on conflict (code) do update set key=excluded.key, url=excluded.url, bytes=excluded.bytes, width=excluded.width, height=excluded.height, format=excluded.format, client_id=excluded.client_id`,
      [doc.code, doc.key, doc.url, doc.bytes|0, doc.width|0, doc.height|0, doc.format, doc.clientId||null]
    );
  } else {
    mem.uploads.set(doc.code, { ...doc, created_at: new Date() });
  }
}

export async function getUploadByCode(code){
  if (mode==='pg'){
    const { rows } = await pool.query(`select code, key, url from uploads where code=$1 limit 1`, [code]);
    return rows[0] || null;
  } else {
    const d = mem.uploads.get(code) || null;
    if (!d) return null;
    return { code: d.code, key: d.key, url: d.url };
  }
}