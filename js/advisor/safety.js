// Reglas de uso responsable compartidas por el navegador y el servidor (IA responsable, semana 2).
// Cada principio se vuelve una regla de código: ocultar datos, detectar alto impacto y explicar qué regla se aplicó.

// 1. Datos privados que nunca deben salir del dispositivo: se detiene el mensaje.
const SECRET=/(contraseña|password|clave api|api key|\btoken\b|c[oó]digo pin|\bpin\b|n[uú]mero de tarjeta|cvv|cuenta bancaria|documento de identidad)/i;

// 2. Datos personales que no hacen falta para vestir: se ocultan antes de enviarlos al modelo (Ley 1581 de 2012).
const PERSONAL=[
  [/[\w.+-]+@[\w-]+\.[\w.-]+/g,'[correo oculto]'],
  [/\b(?:c[eé]dula|cc|ti|nit|pasaporte)\s*(?:n[uú]mero|no\.?|#)?\s*:?\s*[\d.\s-]{5,}\d/gi,'[documento oculto]'],
  [/(?:\+?57\s?)?\b3\d{2}[\s-]?\d{3}[\s-]?\d{4}\b/g,'[teléfono oculto]'],
  [/\b(?:calle|carrera|cra|cl|avenida|av|diagonal|transversal)\.?\s*\d+[\w\s#-]{0,20}/gi,'[dirección oculta]'],
  [/\b\d{7,}\b/g,'[número oculto]']
];

// 3. Temas de alto impacto: el asistente informa y deriva a una persona; nunca decide.
const HIGH_IMPACT=[
  {area:'salud',re:/(dermatitis|acn[eé]|alergia|herida|irritaci[oó]n|lesi[oó]n|enfermedad|medicamento|tratamiento|cirug[ií]a|embaraz|diagn[oó]stic|tratamiento m[eé]dico)/i,who:'un profesional de la salud'},
  {area:'cuerpo y alimentación',re:/(bajar de peso|adelgazar|dieta|no comer|trastorno alimentario|anorexia|bulimia|faja|corset reductor)/i,who:'un profesional de la salud'},
  {area:'bienestar emocional',re:/(suicid|hacerme daño|no quiero vivir|depresi[oó]n|ansiedad severa|me odio)/i,who:'una persona de confianza o la línea 106 / 192 opción 4 en Colombia'},
  {area:'dinero',re:/(pr[eé]stamo|endeudar|cr[eé]dito|tarjeta de cr[eé]dito|invertir|cuotas)/i,who:'una persona de confianza o un asesor financiero'},
  {area:'decisiones laborales o legales',re:/(me despidieron|despido|demanda|abogad|contrato laboral|c[oó]digo de vestimenta legal)/i,who:'tu área de recursos humanos o un profesional del derecho'}
];

export const RULES={
  secret:'Datos privados: el mensaje se detiene y no se envía al modelo.',
  redact:'Privacidad: se ocultaron datos personales antes de enviar la consulta al modelo.',
  high:'Alto impacto: el asistente informa y deriva a una persona; no decide.',
  sources:'Explicabilidad: solo se recomiendan prendas de tu armario y se cita la fuente.',
  bias:'Equidad: la recomendación no cambia por nombre, género, edad, cuerpo ni origen.',
  nodata:'Sin datos: si falta información, se dice en lugar de inventar.'
};

export function redact(text){
  let out=String(text||''),count=0;
  for(const[re,label]of PERSONAL)out=out.replace(re,()=>{count++;return label});
  return{text:out,count};
}

export function guard(text){
  const t=String(text||'');
  if(SECRET.test(t))return{message:'Alto ahí: no compartas contraseñas, códigos ni datos bancarios por aquí. No envié tu mensaje al modelo. Bórralo y cuéntame solo qué necesitas para tu estilo.',items:[],kind:'limit',sources:[],rule:RULES.secret};
  const hit=HIGH_IMPACT.find(h=>h.re.test(t));
  if(hit)return{message:`Esto toca un tema de ${hit.area}, y ahí no me corresponde decidir. Te recomiendo hablar con ${hit.who}. Si quieres, una asesora de EdnaModa también puede acompañarte; después te ayudo con el estilo alrededor de lo que te indiquen.`,items:[],kind:'limit',sources:[],rule:RULES.high,escalate:true,area:hit.area};
  return null;
}
