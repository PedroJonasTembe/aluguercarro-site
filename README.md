# AluguerCarro — Site + Painel de administração

Landing page da AluguerCarro (Maputo) com painel para gerir a frota.

- `/` — site público (menu hambúrguer no telemóvel, frota com estados e filtro "Só disponíveis")
- `/admin` — painel: fotos, estados (Disponível / Reservado / Alugado / Manutenção), mostrar/ocultar, ordem, adicionar/editar/apagar viaturas e contactos (WhatsApp, telefones, e-mail, Instagram, morada)

## Estrutura
| Pasta / ficheiro | Para quê |
|---|---|
| `index.html`, `assets/` | Site público |
| `admin.html` | Painel |
| `api/fleet.js` | Ler (GET) e publicar (PUT) os dados |
| `api/upload.js` | Carregar fotos |
| `api/login.js` | Entrada no painel |
| `lib/defaults.js` | Dados iniciais (as 15 viaturas do catálogo) |

## Configuração na Vercel (uma vez)
1. **Storage → Create Database → Blob** → criar (acesso **Public**) → **Connect** a este projeto. Isto cria `BLOB_READ_WRITE_TOKEN` automaticamente.
2. **Settings → Environment Variables** → adicionar `ADMIN_PASSWORD` com uma senha forte (Production + Preview).
3. **Deployments → ⋯ → Redeploy** para as variáveis entrarem em vigor.

Depois: abrir `https://<seu-dominio>/admin`, entrar com a senha, fazer alterações e clicar **Guardar e publicar**.

## Notas
- Os dados ficam num ficheiro JSON no Vercel Blob (guarda as 20 últimas versões).
- As fotos são reduzidas no navegador (máx. 1600 px, JPEG) antes do envio.
- Se a API não responder, o site mostra a versão estática que está no `index.html`.
