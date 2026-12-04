
const el=id=>document.getElementById(id), body=document.body;
let world,transition=false,held=false,holdStart=0;
import('../assets/journey-mobile.js').then(({createWorld})=>{
  world=createWorld(el('world'));
  if(body.dataset.scene!=='platform')world.cabin();
  if(body.classList.contains('blown'))world.blow();
}).catch(error=>{console.warn('使用插画模式',error);body.classList.add('illustrated')});
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
function show(name){for(const id of ['platform','cabin','letter'])el(id).hidden=id!==name;body.dataset.scene=name;el(name).querySelector('h2,button')?.focus({preventScroll:true})}
el('board').onclick=async()=>{
  if(transition)return;transition=true;el('board').classList.add('punched');world?.board();
  
  await wait(calm?0:330);body.classList.add('dark');await wait(calm?40:680);
  world?.cabin();show('cabin');body.classList.remove('dark');transition=false;
};
function startWish(){if(transition||held||body.dataset.scene!=='cabin')return;held=true;holdStart=performance.now();world?.hold(true);body.classList.add('holding');el('wish').textContent='想着你的心愿…'}
function cancelWish(){held=false;world?.hold(false);body.classList.remove('holding');el('wish').textContent='按住许愿，松手吹熄'}
async function finishWish(force=false){
  if(!held)return;const elapsed=performance.now()-holdStart;cancelWish();
  if(elapsed<350&&!force){el('status').textContent='多按住一小会儿，再松手。';return}
  transition=true;world?.blow();body.classList.add('blown');el('wish').textContent='愿你的心愿成真';await wait(calm?30:760);show('letter');transition=false;
}
const surface=el('world');let flamePointer=null;
surface.addEventListener('pointerdown',e=>{if(world?.isFlame(e.clientX,e.clientY)){e.stopImmediatePropagation();surface.setPointerCapture(e.pointerId);flamePointer=e.pointerId;startWish()}},true);
surface.addEventListener('pointerup',e=>{if(flamePointer===e.pointerId){flamePointer=null;finishWish()}});
surface.addEventListener('pointercancel',()=>{flamePointer=null;cancelWish()});
const wish=el('wish');
wish.onpointerdown=e=>{wish.setPointerCapture(e.pointerId);startWish()};wish.onpointerup=()=>finishWish();wish.onpointercancel=cancelWish;
wish.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();if(!e.repeat)startWish()}};
wish.onkeyup=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();finishWish(true)}};
wish.onclick=e=>{if(e.detail===0&&!held&&!transition){startWish();finishWish(true)}};
wish.onblur=()=>{if(held)cancelWish()};
el('again').onclick=async()=>{if(transition)return;transition=true;body.classList.add('dark');await wait(calm?30:660);world?.reset();cancelWish();el('board').classList.remove('punched');body.classList.remove('blown');show('platform');body.classList.remove('dark');transition=false};
