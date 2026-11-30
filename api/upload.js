import { saveImage } from '../lib/store.js';
import { verifyRequest } from '../lib/auth.js';

const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const MAX = 3 * 1024 * 1024; // 3 MB (o painel reduz as fotos antes de enviar)

export const config = { api: { bodyParser: { sizeLimit: '4.5mb' } } };

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método não permitido' });
  if (!verifyRequest(req)) return res.status(401).json({ error: 'Sessão expirada. Entre de novo.' });
  const { name, contentType, data } = req.body || {};
  const ext = TYPES[contentType];
  if (!ext || typeof data !== 'string') return res.status(400).json({ error: 'Envie uma imagem JPG, PNG ou WEBP.' });
  const buf = Buffer.from(data, 'base64');
  if (!buf.length || buf.length > MAX) return res.status(413).json({ error: 'Imagem demasiado grande (máx. 3 MB).' });
  // Confirma pela assinatura do ficheiro que é mesmo uma imagem.
  const sig = buf.subarray(0, 12).toString('hex');
  const ok = (ext === 'jpg' && sig.startsWith('ffd8ff')) || (ext === 'png' && sig.startsWith('89504e47')) ||
    (ext === 'webp' && sig.startsWith('52494646') && buf.subarray(8, 12).toString() === 'WEBP');
  if (!ok) return res.status(400).json({ error: 'O ficheiro não é uma imagem válida.' });
  const base = String(name || 'viatura').toLowerCase().replace(/\.[a-z0-9]+$/, '').replace(/[^a-z0-9]+/g, '-').slice(0, 40) || 'viatura';
  try {
    const url = await saveImage(base + '.' + ext, buf, contentType);
    return res.status(200).json({ url });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: 'Não foi possível guardar a imagem. Verifique o Blob Store na Vercel.' });
  }
}
