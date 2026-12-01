import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('.', import.meta.url)));
try {
  const envFile = await readFile(resolve(root, '.env'), 'utf8');
  for (const line of envFile.split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2].replace(/^(['"])(.*)\1$/, '$2');
  }
} catch {}
const port = Number(process.env.PORT || 8000);
const host = process.env.HOST || '127.0.0.1';
const apiKey = process.env.CORLEN_API_KEY;
const mime = { '.html':'text/html; charset=utf-8', '.css':'text/css; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.json':'application/json; charset=utf-8', '.svg':'image/svg+xml', '.png':'image/png', '.jpg':'image/jpeg', '.jpeg':'image/jpeg', '.webp':'image/webp', '.ico':'image/x-icon' };

function send(res, status, data) {
  res.writeHead(status, { 'Content-Type':'application/json; charset=utf-8', 'Cache-Control':'no-store' });
  res.end(JSON.stringify(data));
}

async function readJson(req, limit = 24 * 1024 * 1024) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw Object.assign(new Error('La solicitud supera el tamaño permitido.'), { status:413 });
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); }
  catch { throw Object.assign(new Error('La solicitud no contiene JSON válido.'), { status:400 }); }
}

function validImage(value) {
  return typeof value === 'string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/i.test(value);
}

function garmentCategory(garment) {
  const words = `${garment.subcategory || ''} ${garment.name || ''}`
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (garment.category === 'superior') {
    if (/camiseta|t[ -]?shirt|polo/.test(words)) return 't_shirt';
    if (/blusa/.test(words)) return 'blouse';
    if (/camisa/.test(words)) return 'shirt';
    if (/jersey|sueter|sweater/.test(words)) return 'sweater';
    if (/sudadera|hoodie|buzo/.test(words)) return 'hoodie';
    return 't_shirt';
  }
  if (garment.category === 'inferior') {
    if (/jean|denim/.test(words)) return 'jeans';
    if (/falda/.test(words)) return 'skirt';
    if (/short|bermuda/.test(words)) return 'shorts';
    return 'pants';
  }
  if (garment.category === 'vestido-enterizo') return /mono|enterizo|jumpsuit/.test(words) ? 'jumpsuit' : 'dress';
  if (garment.category === 'abrigo') {
    if (/blazer/.test(words)) return 'blazer';
    if (/abrigo|coat|parka/.test(words)) return 'coat';
    return 'jacket';
  }
  return 't_shirt';
}

async function corlen(path, options = {}) {
  const response = await fetch(`https://www.corlen.io/api/v1${path}`, {
    ...options,
    headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type':'application/json', ...options.headers },
    signal: AbortSignal.timeout(30_000)
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const status = response.status === 429 ? 429 : response.status === 402 ? 402 : 502;
    const message = response.status === 402 ? 'Se agotaron las generaciones gratis de Corlen.' :
      response.status === 429 ? 'Corlen recibió demasiadas solicitudes. Espera un momento e inténtalo de nuevo.' :
      data.error || 'Corlen no pudo procesar la imagen.';
    throw Object.assign(new Error(message), { status });
  }
  return data;
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (url.pathname === '/api/health' && req.method === 'GET') {
    return send(res, 200, { ready: Boolean(apiKey) });
  }
  if (url.pathname === '/api/tryon' && req.method === 'POST') {
    if (!apiKey) return send(res, 503, { error:'Falta configurar la clave gratuita de Corlen en el servidor.' });
    try {
      const body = await readJson(req);
      if (!validImage(body.personPhoto)) return send(res, 400, { error:'Sube una foto válida en formato JPG, PNG o WebP.' });
      if (!Array.isArray(body.garments) || body.garments.length < 2 || body.garments.length > 4) {
        return send(res, 400, { error:'El look debe tener entre 2 y 4 prendas.' });
      }
      if (body.personPhoto.length > 10_700_000 || body.garments.some(g => !validImage(g.image) || g.image.length > 10_700_000)) {
        return send(res, 413, { error:'Cada imagen debe pesar menos de 8 MB.' });
      }
      const garments = body.garments.map(g => ({
        garmentImageUrl: g.image,
        category: g.category === 'superior' || g.category === 'abrigo' ? 'upper_body' :
          g.category === 'inferior' ? 'lower_body' : 'full_body',
        garmentCategory: garmentCategory(g)
      }));
      const result = await corlen('/tryon/combo', { method:'POST', body:JSON.stringify({ customerPhotoBase64:body.personPhoto, garments }) });
      return send(res, 202, result);
    } catch (error) {
      return send(res, error.status || 502, { error:error.name === 'TimeoutError' ? 'La solicitud tardó demasiado. Inténtalo otra vez.' : error.message || 'No se pudo iniciar la prueba virtual.' });
    }
  }
  const statusMatch = url.pathname.match(/^\/api\/tryon\/([a-f0-9-]{8,80})$/i);
  if (statusMatch && req.method === 'GET') {
    if (!apiKey) return send(res, 503, { error:'Falta configurar la clave gratuita de Corlen en el servidor.' });
    try { return send(res, 200, await corlen(`/tryon/${statusMatch[1]}`)); }
    catch (error) { return send(res, error.status || 502, { error:error.message || 'No se pudo consultar el resultado.' }); }
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(res, 405, { error:'Método no permitido.' });

  const requested = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
  if (requested.split('/').some(part => part.startsWith('.'))) return send(res, 404, { error:'Archivo no encontrado.' });
  const file = resolve(root, `.${requested}`);
  if (file !== root && !file.startsWith(root + sep)) return send(res, 403, { error:'Ruta no permitida.' });
  try {
    if (!(await stat(file)).isFile()) return send(res, 404, { error:'Archivo no encontrado.' });
    res.writeHead(200, { 'Content-Type':mime[extname(file).toLowerCase()] || 'application/octet-stream', 'Cache-Control':'no-cache' });
    if (req.method === 'HEAD') return res.end();
    createReadStream(file).pipe(res);
  } catch { send(res, 404, { error:'Archivo no encontrado.' }); }
});

server.listen(port, host, () => console.log(`EdnaModa disponible en http://${host}:${port}`));
