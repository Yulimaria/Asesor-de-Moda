export function navigate(update,{types=[]}={}){const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;if(!document.startViewTransition||reduce){update();return}try{return document.startViewTransition({update,types})}catch{return document.startViewTransition(update)}}
export function route(){return(location.hash.replace(/^#\/?/,'').split('?')[0])||'inicio'}
export function go(path,types=['forward']){navigate(()=>{location.hash='#/'+path},{types})}
