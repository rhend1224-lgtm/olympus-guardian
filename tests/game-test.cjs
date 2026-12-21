const vm=require("node:vm"), fs=require("node:fs"), path=require("node:path"), assert=require("node:assert/strict");
const root=path.join(__dirname,"../app/src/main/assets");
class El {
 constructor(){this.children=[];this.style={setProperty(k,v){this[k]=v}};this.dataset={};this.hidden=false;this.textContent="";this.disabled=false;this.classList={add(){},toggle(){}};this.map=new Map();this.events={};this.firstElementChild=null;}
 set innerHTML(str){this.html=str;this.firstElementChild=new ElProxy(str)}
 get innerHTML(){return this.html}
 append(...x){this.children.push(...x)} appendChild(x){this.append(x);return x}
 replaceChildren(...x){this.children=x}
 setPointerCapture(){} setAttribute(){}
 querySelector(sel){if(!this.map.has(sel))this.map.set(sel,new El());return this.map.get(sel)}
 addEventListener(ev,fn){this.events[ev]=fn}
 getContext(){return canvasCtx}
 getBoundingClientRect(){return {left:0,top:0,width:960,height:540}}
}
class ElProxy extends El{constructor(s){super();this.html=s}}
const canvasCtx=new Proxy({}, {get:(o,k)=> (k==='createLinearGradient'||k==='createRadialGradient')?()=>({addColorStop(){}}):()=>{},set:()=>true});
const elements=new Map();
let store={"olympus.guardian.v1":JSON.stringify({xp:34,gold:17,cleared:[],correct:[],wrong:[],relics:[],bestCombo:0,stickSize:145,mute:true})},timers=[];
const sand={console,document:{getElementById:id=>{if(!elements.has(id))elements.set(id,new El());return elements.get(id)},createElement:()=>new El(),querySelectorAll:()=>[]},window:{addEventListener(){}},Image:class{constructor(){this.complete=true;this.naturalWidth=1536;this.naturalHeight=1536}},localStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>store[k]=v},requestAnimationFrame(){},devicePixelRatio:1,setTimeout(fn){timers.push(fn)},Math};
vm.createContext(sand);
vm.runInContext(["story.js","roster.js","game.js"].map(f=>fs.readFileSync(path.join(root,f),"utf8")).join("\n"),sand);
const e=s=>vm.runInContext(s,sand);
assert.equal(e("HEROES.length"),14);
assert.equal(e("HEROES.reduce((a,h)=>a+h.episodes.length,0)"),82);
assert.equal(e("HEROES.flatMap(h=>h.episodes).flatMap(e=>e.q).length"),164);
assert.equal(e("HEROES.every(h=>h.powers.length===6&&h.episodes.every(ep=>ep.q.length===2&&ep.q.every(q=>q.a.length===4&&new Set(q.a).size===4&&q.why&&q.hint&&q.correct>=0&&q.correct<4&&q.a.every(x=>x.endsWith('.')))))"),true);
assert.equal(e("saved.xp"),34);assert.equal(e("saved.stickSize"),145);
e("controlSettings()");
const card=elements.get("overlay").firstElementChild, slider=card.querySelector("#stickSizeRange"), sel=card.querySelector("#controlSelect");
slider.value="120";slider.events.input();assert.equal(e("saved.controls.joystick.size"),120);
sel.value="attack";sel.events.change();slider.value="155";slider.events.input();assert.equal(e("saved.controls.attack.size"),155);
const xr=card.querySelector("#xRange");xr.value="45";xr.events.input();assert.equal(e("saved.controls.attack.x"),45);
const vis=card.querySelector("#visibleControl");vis.checked=false;vis.events.change();assert.equal(elements.get("attack").hidden,true);
const preview=card.querySelector("#layoutPreview"),attackPreview=preview.children.find(x=>x.dataset.control==="attack");
attackPreview.events.pointerdown({pointerId:4,preventDefault(){}});attackPreview.events.pointermove({pointerId:4,clientX:600,clientY:270,preventDefault(){}});attackPreview.events.pointerup({pointerId:4});
assert.equal(e("saved.controls.attack.x"),63);assert.equal(e("saved.controls.attack.y"),50);
vis.checked=true;vis.events.change();assert.equal(elements.get("attack").hidden,false);e("closeSettings()");
e("beginStage(0,false);controlSettings()");let px0=e("px"),hp0=e("hp");e("update(.1)");assert.equal(e("px"),px0);assert.equal(e("hp"),hp0);e("closeSettings()");assert.equal(e("mode"),"battle");
const joy=elements.get("joystick");joy.getBoundingClientRect=()=>({left:0,top:0,width:100,height:100});
let touch=(x,y,id=7)=>({clientX:x,clientY:y,pointerId:id,preventDefault(){}});
joy.events.pointerdown(touch(82,50));assert(e("stickX")>.99);e("update(.03)");assert(e("px")>px0);joy.events.pointermove(touch(18,50));assert(e("stickX")<-.99);joy.events.pointercancel(touch(18,50));assert.equal(e("stickX"),0);
function answer(correct){let idx=e("answerOrder.indexOf(EPISODES[episode].q[question].correct)");if(!correct)idx=(idx+1)%4;elements.get("overlay").firstElementChild.querySelector(".answers").children[idx].events.click()}
function next(){elements.get("overlay").firstElementChild.querySelector("#qbuttons").children[0].events.click()}
function clearWave(){e("enemy.filter(x=>!x.dead).forEach(x=>hit(x,99999));update(.016)");assert.equal(e("mode"),"quiz")}
clearWave();assert.equal(e("question"),0);answer(false);assert.equal(e("saved.correct.length"),0);next();assert.equal(e("question"),1);answer(true);assert.equal(e("saved.correct.length"),1);next();assert.equal(e("mode"),"battle");assert.equal(e("checkpoint"),1);clearWave();assert.equal(e("question"),0);answer(false);next();assert.equal(e("question"),1);answer(true);next();assert.equal(e("question"),0);assert.equal(e("saved.correct.length"),1);answer(true);next();assert.equal(e("mode"),"reward");assert.equal(e("stage()"),1);e("resumeCheckpoint(1)");assert.equal(e("mode"),"battle");assert(e("boss!==null"));
e("px=2450;py=G;tryChest()");assert.equal(e("saved.relics.length"),1);
e("boss.hp=1;hit(boss,100)");timers.splice(0).forEach(fn=>fn());assert.equal(e("mode"),"win");assert.equal(e("saved.cleared.length"),1);
let zeusXp=e("saved.xp");
e('chooseHero("poseidon")');assert.equal(e("saved.xp"),0);assert.equal(e("saved.correct.length"),0);assert.equal(e("saved.controls.attack.size"),155);
e('chooseHero("zeus")');assert.equal(e("saved.xp"),zeusXp);assert.equal(e("saved.cleared.length"),1);
// Replay Zeus's first episode: XP and wins can grow but awakening/relics cannot double count.
e("beginStage(0,false)");clearWave();answer(true);next();clearWave();answer(true);next();e("resumeCheckpoint(1);px=2450;py=G;tryChest();boss.hp=1;hit(boss,100)");timers.splice(0).forEach(fn=>fn());
assert.equal(e("saved.correct.length"),2);assert.equal(e("saved.relics.length"),1);assert.equal(e("saved.wins"),2);
// Run every episode sequentially on the remaining heroes. Verify art, attack and skill code run and progress remains independent.
for(let h=1;h<14;h++){
 e("chooseHero(HEROES["+h+"].id)");
 assert.equal(e("saved.correct.length"),0);let count=e("EPISODES.length");
 for(let i=0;i<count;i++){e("beginStage("+i+",false);draw(.016)");clearWave();answer(true);next();clearWave();answer(true);next();e("resumeCheckpoint(1);px=2450;py=G;tryChest();magicCd=0;magic();boss.hp=1;hit(boss,9999)");timers.splice(0).forEach(fn=>fn());assert.equal(e("mode"),"win");assert.equal(e("saved.cleared.length"),i+1);}
 assert.equal(e("saved.correct.length"),count*2);assert.equal(e("stage()"),5);assert.equal(e("saved.relics.length"),count);
}
assert.equal(e("Object.keys(saved.profiles).length"),14);e('chooseHero("zeus")');assert.equal(e("saved.correct.length"),2);assert.equal(e("saved.controls.attack.size"),155);
console.log("PASS: 14 heroes, 82 chapters, 164 four-option questions, 77 new chapter clear paths plus Zeus replay, independent progression, v0.1.3 migration, wrong question rotation and review, drag/resize/hide/restore controls, pause/resume.");
