const listeners=new Set();
export const state={profile:{name:'',styleGender:'sin-genero',skinTone:'medio',undertone:'neutro',heightCm:165,styleKeywords:['minimalista'],favoriteColors:[],avoidColors:[],climate:{mode:'tropical',city:'Bogotá'},routine:{weekdays:'trabajo-oficina',weekends:'casual'}},garments:[],messages:[],weekOccasions:{},theme:'auto',tryOn:{photo:'',result:'',items:[]}};
export function subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn)}
export function emit(){listeners.forEach(fn=>fn(state))}
export function setState(partial){Object.assign(state,partial);emit()}
