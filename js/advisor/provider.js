import{generateOutfit}from'./outfitEngine.js';
import{guard,redact,RULES}from'./safety.js';

// Las reglas de privacidad y alto impacto viven en safety.js (las usa también server.js).

function sourcesFor(items,profile,extra=[]){
  const s=[];
  if(items.length)s.push(`Tu armario: ${items.length} prenda${items.length>1?'s':''} registrada${items.length>1?'s':''}`);
  if(profile?.undertone)s.push(`Tu perfil: subtono ${profile.undertone} (autodeclarado)`);
  return s.concat(extra);
}

export class LocalProvider{
  async advise(text,context){
    const blocked=guard(text);if(blocked)return blocked;
    const o=generateOutfit(context.garments,context.profile,context.occasion,context.season);
    if(/hola|buenas|qué tal/i.test(text))return{message:'Buenas. ¿Qué ocasión resolvemos hoy?',items:[],kind:'answer',sources:[]};
    if(/color|paleta/i.test(text))return{message:`Según el subtono que indicaste, te pueden favorecer tonos ${context.profile.undertone==='calido'?'cálidos':context.profile.undertone==='frio'?'fríos':'neutros'}. Es una guía orientativa, no un diagnóstico.`,items:[],kind:'answer',sources:sourcesFor([],context.profile)};
    if(!o.items.length)return{message:`No encontré en tu armario prendas suficientes para esta consulta (revisé ${context.garments.length}). Prefiero no inventar un conjunto: agrega prendas o habla con una asesora.`,items:[],kind:'nodata',sources:[`Tu armario: ${context.garments.length} prendas revisadas`],rule:RULES.nodata};
    return{message:o.rationale,items:o.items,kind:'answer',sources:sourcesFor(o.items,context.profile,['La temporada se estima por la fecha: orientativo']),rule:RULES.sources};
  }
}

// Modelo vía OpenRouter, a través de server.js (la clave nunca llega al navegador).
export class RemoteProvider{
  async advise(text,context){
    const blocked=guard(text);if(blocked)return blocked;
    const garments=context.garments.map(({image,...g})=>g);
    // Privacidad: se ocultan correos, teléfonos, documentos y direcciones antes de que viajen al modelo.
    const clean=redact(text),history=(context.history||[]).map(m=>({...m,text:redact(m.text).text}));
    // Del perfil solo viaja lo necesario para vestir (sin nombre, tono de piel ni altura).
    const {undertone,styleKeywords,climate,routine}=context.profile||{};
    const res=await fetch('/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({message:clean.text,garments,profile:{undertone,styleKeywords,climate:{city:climate?.city},routine:{weekdays:routine?.weekdays}},history})});
    const data=await res.json().catch(()=>({}));
    if(!res.ok)throw Object.assign(new Error(data.error||'El asistente no respondió.'),{status:res.status,offline:data.offline===true});
    const items=data.garmentIds.map(id=>context.garments.find(g=>g.id===id)).filter(Boolean);
    const extra=[`Modelo: ${data.model}`];
    if(data.discarded)extra.push(`Se descartaron ${data.discarded} prenda(s) que no están en tu armario`);
    if(data.limit)return{message:data.message,items:[],kind:'limit',sources:[],rule:data.rule,escalate:data.escalate,ai:false};
    const rules=[data.rule||(data.noData?RULES.nodata:RULES.sources)];
    if(clean.count)rules.push(RULES.redact);
    return{message:data.message,items,kind:data.noData?'nodata':'answer',sources:sourcesFor(items,context.profile,extra),rule:rules.join(' '),ai:true};
  }
}

let remoteReady=null,remoteWhy='';
async function hasRemote(){
  if(remoteReady)return true;
  // Se vuelve a comprobar en cada consulta mientras no esté listo (por si se inició el servidor o se añadió la clave).
  try{const r=await fetch('/api/health',{cache:'no-store'});const d=r.ok?await r.json():{};remoteReady=d.chat===true;remoteWhy=remoteReady?'':(r.ok?'Falta configurar OPENROUTER_API_KEY en el archivo .env del servidor.':'El servidor de EdnaModa no respondió.')}
  catch{remoteReady=false;remoteWhy='No se encontró el servidor de EdnaModa. Ábrela con "npm start" en http://localhost:8000 (Live Server no incluye la API).'}
  return remoteReady;
}
// Tiempo mínimo para que el estado "pensando" se alcance a ver aunque la respuesta local sea instantánea.
const MIN_THINKING_MS=900;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
export const OFFLINE_MESSAGE='Revisa tu wifi o tus datos. Cuando vuelva la conexión, pulsa "Reintentar con IA".';

// Usa el modelo remoto si está configurado; si no está o falla, avisa con el error y responde con el motor local.
export async function advise(text,context){
  const started=Date.now(),local=new LocalProvider();
  let result;
  if(guard(text))result={...guard(text),engine:'local'};
  else if(!navigator.onLine)result={...(await local.advise(text,context)),engine:'local',error:OFFLINE_MESSAGE,offline:true};
  else if(!(await hasRemote()))result={...(await local.advise(text,context)),engine:'local',error:remoteWhy};
  else{try{result={...(await new RemoteProvider().advise(text,context)),engine:'remote'}}
  catch(err){console.error(err);remoteReady=null;result={...(await local.advise(text,context)),engine:'local',error:err.offline?OFFLINE_MESSAGE:err.message,offline:err.offline===true}}}
  const left=MIN_THINKING_MS-(Date.now()-started);if(left>0)await wait(left);
  return result;
}
export function createProvider(){return new LocalProvider()}
