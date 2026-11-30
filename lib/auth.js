// Autenticação simples do painel: uma senha (ADMIN_PASSWORD) e um token assinado válido 12 horas.
import crypto from 'node:crypto';

const TTL_MS = 12 * 60 * 60 * 1000;

function secret() {
  const p = process.env.ADMIN_PASSWORD;
  if (!p) return null;
  return crypto.createHash('sha256').update('aluguercarro:' + p).digest();
}

function sign(payload) {
  return crypto.createHmac('sha256', secret()).update(payload).digest('base64url');
}

export function checkPassword(input) {
  const p = process.env.ADMIN_PASSWORD;
  if (!p || typeof input !== 'string') return false;
  const a = crypto.createHash('sha256').update(input).digest();
  const b = crypto.createHash('sha256').update(p).digest();
  return crypto.timingSafeEqual(a, b);
}

export function issueToken() {
  const payload = String(Date.now() + TTL_MS);
  return payload + '.' + sign(payload);
}

export function verifyRequest(req) {
  if (!secret()) return false;
  const h = req.headers['authorization'] || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : '';
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return false;
  const expected = sign(payload);
  if (sig.length !== expected.length) return false;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return false;
  return Number(payload) > Date.now();
}

export const isConfigured = () => Boolean(process.env.ADMIN_PASSWORD);
