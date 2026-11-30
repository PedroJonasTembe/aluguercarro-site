import { checkPassword, issueToken, isConfigured } from '../lib/auth.js';

// Pequena proteção contra tentativas repetidas (por instância).
const attempts = new Map();

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Método não permitido' });
  if (!isConfigured()) {
    return res.status(503).json({ error: 'Defina a variável ADMIN_PASSWORD nas definições do projeto na Vercel.' });
  }
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0] || 'x';
  const now = Date.now();
  const rec = attempts.get(ip) || { n: 0, t: now };
  if (now - rec.t > 15 * 60 * 1000) { rec.n = 0; rec.t = now; }
  if (rec.n >= 10) return res.status(429).json({ error: 'Muitas tentativas. Tente de novo dentro de 15 minutos.' });

  const { password } = req.body || {};
  if (!checkPassword(password)) {
    rec.n += 1; attempts.set(ip, rec);
    await new Promise((r) => setTimeout(r, 600));
    return res.status(401).json({ error: 'Senha incorreta.' });
  }
  attempts.delete(ip);
  return res.status(200).json({ token: issueToken() });
}
