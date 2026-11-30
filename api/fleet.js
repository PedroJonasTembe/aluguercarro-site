import { readData, writeData, storageMode } from '../lib/store.js';
import { verifyRequest } from '../lib/auth.js';

const CATS = ['eventos', 'ligeiros', 'pickups', 'passageiros', 'carga'];
const STATUS = ['disponivel', 'reservado', 'alugado', 'manutencao'];

const str = (v, max = 300) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const imgUrl = (v) => {
  const s = str(v, 600);
  if (!s) return '';
  if (s.startsWith('/img/') || s.startsWith('/.localstore/')) return s;
  try { const u = new URL(s); return u.protocol === 'https:' ? s : ''; } catch { return ''; }
};

function clean(input) {
  if (!input || !Array.isArray(input.vehicles)) throw new Error('Dados inválidos');
  if (input.vehicles.length > 200) throw new Error('Demasiadas viaturas');
  const seen = new Set();
  const vehicles = input.vehicles.map((v, i) => {
    let id = str(v.id, 60).toLowerCase().replace(/[^a-z0-9-]/g, '') || 'viatura-' + (i + 1);
    while (seen.has(id)) id += '-x';
    seen.add(id);
    const name = str(v.name, 80);
    if (!name) throw new Error('Cada viatura precisa de um nome (linha ' + (i + 1) + ')');
    return {
      id, name,
      sub: str(v.sub, 80),
      cat: CATS.includes(v.cat) ? v.cat : 'ligeiros',
      desc: str(v.desc, 400),
      specLabel: str(v.specLabel, 40),
      specValue: str(v.specValue, 60),
      ideal: str(v.ideal, 60),
      price: str(v.price, 60) || 'Sob consulta',
      img: imgUrl(v.img),
      status: STATUS.includes(v.status) ? v.status : 'disponivel',
      visible: v.visible !== false,
    };
  });
  const s = input.settings || {};
  const settings = {
    whatsapp: str(s.whatsapp, 20).replace(/\D/g, ''),
    phone1: str(s.phone1, 40), phone2: str(s.phone2, 40),
    email: str(s.email, 120), instagram: str(s.instagram, 60).replace(/^@/, ''),
    address: str(s.address, 200),
  };
  return { vehicles, settings, updatedAt: new Date().toISOString() };
}

export default async function handler(req, res) {
  if (req.method === 'GET') {
    const data = await readData();
    res.setHeader('Cache-Control', 'public, s-maxage=10, stale-while-revalidate=30');
    return res.status(200).json({ ...data, storage: storageMode() });
  }
  if (req.method === 'PUT') {
    if (!verifyRequest(req)) return res.status(401).json({ error: 'Sessão expirada. Entre de novo.' });
    try {
      const data = clean(req.body);
      await writeData(data);
      return res.status(200).json({ ok: true, updatedAt: data.updatedAt });
    } catch (e) {
      const msg = e.message || '';
      if (/token|store|blob/i.test(msg)) return res.status(500).json({ error: 'Erro no armazenamento (Vercel Blob). Verifique se o Blob Store está ligado ao projeto.' });
      return res.status(400).json({ error: msg || 'Erro ao guardar' });
    }
  }
  res.setHeader('Allow', 'GET, PUT');
  return res.status(405).json({ error: 'Método não permitido' });
}
