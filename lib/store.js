// Armazenamento dos dados do site e das imagens.
// Em produção usa o Vercel Blob (precisa de BLOB_READ_WRITE_TOKEN, criado ao ligar um Blob Store ao projeto).
// Sem esse token (desenvolvimento local) guarda tudo numa pasta local (.localstore).
import { DEFAULT_DATA } from './defaults.js';

const DATA_PREFIX = 'data/site-';
const hasBlob = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);

async function blob() {
  return await import('@vercel/blob');
}

async function localDir() {
  const path = await import('node:path');
  const fs = await import('node:fs/promises');
  const dir = process.env.LOCAL_STORE_DIR || path.join(process.cwd(), '.localstore');
  await fs.mkdir(path.join(dir, 'uploads'), { recursive: true });
  return { dir, path, fs };
}

export async function readData() {
  try {
    if (hasBlob()) {
      const { list } = await blob();
      const { blobs } = await list({ prefix: DATA_PREFIX, limit: 1000 });
      if (!blobs.length) return { ...DEFAULT_DATA, updatedAt: null };
      blobs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
      const r = await fetch(blobs[0].url, { cache: 'no-store' });
      if (!r.ok) throw new Error('blob fetch ' + r.status);
      return await r.json();
    }
    const { dir, path, fs } = await localDir();
    const raw = await fs.readFile(path.join(dir, 'site.json'), 'utf8').catch(() => null);
    return raw ? JSON.parse(raw) : { ...DEFAULT_DATA, updatedAt: null };
  } catch (e) {
    console.error('readData', e);
    return { ...DEFAULT_DATA, updatedAt: null };
  }
}

export async function writeData(data) {
  const body = JSON.stringify(data);
  if (hasBlob()) {
    const { put, list, del } = await blob();
    // Cada versão tem um nome novo, para nunca servir uma cópia antiga em cache.
    const saved = await put(DATA_PREFIX + Date.now() + '.json', body, {
      access: 'public', addRandomSuffix: true, contentType: 'application/json', cacheControlMaxAge: 60,
    });
    // Mantém as 20 versões mais recentes (histórico) e apaga as outras.
    const { blobs } = await list({ prefix: DATA_PREFIX, limit: 1000 });
    blobs.sort((a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt));
    const old = blobs.slice(20).map((b) => b.url);
    if (old.length) await del(old);
    return saved.url;
  }
  const { dir, path, fs } = await localDir();
  await fs.writeFile(path.join(dir, 'site.json'), body);
  return 'local';
}

export async function saveImage(name, buffer, contentType) {
  if (hasBlob()) {
    const { put } = await blob();
    const r = await put('vehicles/' + name, buffer, { access: 'public', addRandomSuffix: true, contentType });
    return r.url;
  }
  const { dir, path, fs } = await localDir();
  const file = Date.now() + '-' + name;
  await fs.writeFile(path.join(dir, 'uploads', file), buffer);
  return '/.localstore/uploads/' + file;
}

export const storageMode = () => (hasBlob() ? 'blob' : 'local');
