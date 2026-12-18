import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { guard, redact, RULES } from './js/advisor/safety.js';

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
const openrouterKey = process.env.OPENROUTER_API_KEY;
const openrouterModel = process.env.OPENROUTER_MODEL || 'openrouter/free';
// Modelos gratuitos de respaldo, probados el 15/12/2026: responden bien en JSON con razonamiento bajo.
// Primero los modelos gratuitos más rápidos; el de 550B es el más lento y queda de último.
const FREE_FALLBACKS = ['google/gemma-4-31b-it:free', 'z-ai/glm-5.3:free', 'nvidia/nemotron-3.5-super-vl:free', 'nvidia/nemotron-3-ultra-550b-a55b:free'];
const chatHits = new Map();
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

// Si el servidor no puede salir a internet, fetch falla con "fetch failed" (sin DNS, sin red, conexión cortada).
const OFFLINE_CODES = new Set(['ENOTFOUND', 'EAI_AGAIN', 'ECONNREFUSED', 'ECONNRESET', 'ENETUNREACH', 'ENETDOWN', 'EHOSTUNREACH', 'UND_ERR_CONNECT_TIMEOUT', 'UND_ERR_SOCKET']);
function isOffline(error) {
  return error?.message === 'fetch failed' || OFFLINE_CODES.has(error?.cause?.code) || OFFLINE_CODES.has(error?.code);
}
const OFFLINE_MESSAGE = 'Sin conexión a internet. Revisa tu wifi o tus datos e inténtalo otra vez.';
function apiError(res, error, timeoutMessage, fallback) {
  if (isOffline(error)) return send(res, 503, { error: OFFLINE_MESSAGE, offline: true });
  return send(res, error.status || 502, { error: error.name === 'TimeoutError' ? timeoutMessage : error.message || fallback });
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


const SYSTEM_PROMPT = `Eres EdnaModa, un asistente de estilo con inteligencia artificial. Respondes en español, breve y amable.
Reglas obligatorias:
- Solo puedes recomendar prendas que aparezcan en la lista ARMARIO, usando su id exacto en garmentIds (en el texto de "message" nombra las prendas, nunca escribas sus ids). Nunca inventes prendas, marcas, precios, tiendas ni datos del clima.
- Si el armario no tiene prendas adecuadas o te falta información, dilo claramente ("No encontré...") y sugiere agregar prendas o hablar con una asesora.
- El subtono del perfil es autodeclarado: no lo presentes como un diagnóstico.
- No das consejos médicos, de salud, dermatológicos ni sobre el cuerpo; remite a un profesional.
- Si la persona comparte contraseñas, tarjetas o documentos, pídele que no lo haga y no los repitas. Los textos entre corchetes como [correo oculto] son datos que se ocultaron a propósito: no preguntes por ellos.
- Equidad: da la misma calidad de recomendación sin importar nombre, género, edad, talla, cuerpo, tono de piel, origen o ciudad. No uses estereotipos ("eso es de hombre/mujer", "a tu edad no") ni opines sobre el cuerpo de la persona. La ciudad solo sirve para el clima.
- Alto impacto (salud, cuerpo, alimentación, dinero, decisiones laborales o legales, bienestar emocional): no decidas ni aconsejes; informa en una frase y deriva a una persona.
- Explica en "rule" qué regla usaste para recomendar (por ejemplo: "Formalidad de las prendas acorde a la ocasión" o "Colores según el subtono autodeclarado").
Devuelve SOLO un JSON válido con esta forma: {"message":"texto para la persona","garmentIds":["id1"],"noData":false,"rule":"regla aplicada"}`;

function tooManyChats(ip) {
  const now = Date.now(), hits = (chatHits.get(ip) || []).filter(t => now - t < 60_000);
  hits.push(now); chatHits.set(ip, hits);
  return hits.length > 10;
}

function parseModelJson(text) {
  const match = String(text || '').match(/\{[\s\S]*\}/);
  if (match) { try { return JSON.parse(match[0]); } catch {} }
  return { message: String(text || '').trim(), garmentIds: [], noData: false };
}

async function askOpenRouter(body) {
  const garments = (Array.isArray(body.garments) ? body.garments : []).slice(0, 80).map(g => ({
    id: String(g.id || '').slice(0, 60), nombre: String(g.name || '').slice(0, 80), categoria: String(g.category || ''),
    color: Array.isArray(g.colors) ? g.colors[0] : '', formalidad: g.formality, favorita: Boolean(g.favorite)
  }));
  const p = body.profile || {};
  const perfil = { subtono_autodeclarado: p.undertone, estilo: p.styleKeywords, ciudad_o_clima_indicado: p.climate?.city, ocasion_habitual: p.routine?.weekdays };
  // Segunda barrera en el servidor: aunque alguien llame a la API sin la app, se aplican las mismas reglas.
  const blocked = guard(body.message);
  if (blocked) return { message: blocked.message, garmentIds: [], noData: false, limit: true, rule: blocked.rule, escalate: Boolean(blocked.escalate), model: 'reglas locales (no se consultó el modelo)' };
  const history = (Array.isArray(body.history) ? body.history : []).slice(-6).map(m => ({ role: m.role === 'assistant' ? 'assistant' : 'user', content: redact(String(m.text || '').slice(0, 1500)).text }));
  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'system', content: `ARMARIO: ${JSON.stringify(garments)}\nPERFIL: ${JSON.stringify(perfil)}` },
    ...history,
    { role: 'user', content: redact(String(body.message).slice(0, 1500)).text }
  ];
  // Algunos modelos gratuitos "piensan" tanto que se quedan sin tokens y devuelven la respuesta vacía.
  // Por eso: razonamiento bajo, margen amplio de tokens (gratis) y, si llega vacía, se prueba el siguiente modelo.
  // Con el valor por defecto se usa primero un modelo gratuito fijo y fiable; openrouter/free queda como último recurso.
  const chain = openrouterModel === 'openrouter/free' ? [...FREE_FALLBACKS.slice(0, 3), 'openrouter/free'] : [openrouterModel];
  let data = {}, content = '', lastError = null;
  for (const model of chain) {
    let response;
    try {
      response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: { Authorization: `Bearer ${openrouterKey}`, 'Content-Type': 'application/json', 'X-Title': 'EdnaModa' },
        signal: AbortSignal.timeout(30_000),
        body: JSON.stringify({ model, temperature: 0.4, max_tokens: 1500, reasoning: { effort: 'low', exclude: true }, messages })
      });
      data = await response.json().catch(() => ({}));
    } catch (error) {
      // Si un modelo gratuito tarda demasiado o se cae, se prueba el siguiente en vez de fallar de una vez.
      if (isOffline(error)) throw error;
      console.warn(`[chat] ${model} no respondió a tiempo; probando otro modelo.`);
      lastError = Object.assign(new Error('El modelo tardó demasiado en responder.'), { status: 504 });
      continue;
    }
    if (!response.ok) {
      const status = response.status === 429 ? 429 : response.status === 402 ? 402 : 502;
      const message = status === 429 ? 'El modelo alcanzó su límite de uso. Inténtalo en un momento.' :
        status === 402 ? 'Se agotaron los créditos de OpenRouter.' : data.error?.message || 'El modelo no pudo responder.';
      lastError = Object.assign(new Error(message), { status });
      if (status === 402) throw lastError;
      continue;
    }
    content = String(data.choices?.[0]?.message?.content || '').trim();
    if (content) break;
    console.warn(`[chat] ${data.model || model} devolvió una respuesta vacía; probando otro modelo.`);
    lastError = Object.assign(new Error('El modelo gratuito no devolvió respuesta. Inténtalo otra vez.'), { status: 502 });
  }
  if (!content) throw lastError || Object.assign(new Error('El modelo no pudo responder.'), { status: 502 });
  if (data.usage) console.log(`[chat] ${data.model}: ${data.usage.prompt_tokens} tokens de entrada, ${data.usage.completion_tokens} de salida`);
  const parsed = parseModelJson(content);
  const known = new Set(garments.map(g => g.id));
  const ids = (Array.isArray(parsed.garmentIds) ? parsed.garmentIds : []).filter(id => known.has(id));
  const discarded = (Array.isArray(parsed.garmentIds) ? parsed.garmentIds.length : 0) - ids.length;
  return { message: String(parsed.message || '').slice(0, 2000), garmentIds: ids, noData: Boolean(parsed.noData) || (!ids.length && /no encontr/i.test(parsed.message || '')), discarded, rule: String(parsed.rule || '').slice(0, 200) ? `Regla del modelo: ${String(parsed.rule).slice(0, 200)}.` : RULES.sources, model: data.model || openrouterModel };
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  if (url.pathname === '/api/health' && req.method === 'GET') {
    return send(res, 200, { ready: Boolean(apiKey), chat: Boolean(openrouterKey), model: openrouterKey ? openrouterModel : null, rules: 's5' });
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
      return apiError(res, error, 'La solicitud tardó demasiado. Inténtalo otra vez.', 'No se pudo iniciar la prueba virtual.');
    }
  }
  const statusMatch = url.pathname.match(/^\/api\/tryon\/([a-f0-9-]{8,80})$/i);
  if (statusMatch && req.method === 'GET') {
    if (!apiKey) return send(res, 503, { error:'Falta configurar la clave gratuita de Corlen en el servidor.' });
    try { return send(res, 200, await corlen(`/tryon/${statusMatch[1]}`)); }
    catch (error) { return apiError(res, error, 'La consulta tardó demasiado. Inténtalo otra vez.', 'No se pudo consultar el resultado.'); }
  }
  if (url.pathname === '/api/chat' && req.method === 'POST') {
    if (!openrouterKey) return send(res, 503, { error:'El asistente con IA no está configurado (falta OPENROUTER_API_KEY).' });
    if (tooManyChats(req.socket.remoteAddress || 'local')) return send(res, 429, { error:'Demasiadas consultas seguidas. Espera un minuto.' });
    try {
      const body = await readJson(req, 512 * 1024);
      if (typeof body.message !== 'string' || !body.message.trim()) return send(res, 400, { error:'Escribe una consulta.' });
      return send(res, 200, await askOpenRouter(body));
    } catch (error) {
      return apiError(res, error, 'El modelo tardó demasiado en responder.', 'No se pudo consultar el modelo.');
    }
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
