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
function answer(correct){let idx=e("answerOrder.indexOf(EPISODES[Math.floor(quizId/2)].q[quizId%2].correct)");if(!correct)idx=(idx+1)%4;elements.get("overlay").firstElementChild.querySelector(".answers").children[idx].events.click()}
function next(){elements.get("overlay").firstElementChild.querySelector("#qbuttons").children[0].events.click()}
function clearWave(){e("enemy.filter(x=>!x.dead).forEach(x=>hit(x,99999));update(.016)");assert.equal(e("mode"),"quiz")}
// The next question after a miss must come from the full unanswered bank, not just this episode.
clearWave();assert.equal(e("quizId"),0);assert.equal(e("enemyMaxHp(0)"),30);assert.equal(e("enemyMaxHp(0,true)"),198);assert.equal(e("enemyMaxHp(10)"),133);assert.equal(e("enemyMaxHp(10,true)"),660);
answer(false);assert.equal(e("saved.correct.length"),0);
let originalRandom=sand.Math.random;sand.Math.random=()=>.999;next();sand.Math.random=originalRandom;
assert.equal(e("quizId"),9);assert.equal(e("saved.correct.includes(quizId)"),false);
e("checkpointStory(0,{id:quizId,bridge:quizBridge})");assert(elements.get("overlay").innerHTML.includes(e("EPISODES[4].title")));
e("quiz(0,{id:quizId,bridge:quizBridge})");answer(true);assert.equal(e("saved.correct.length"),1);next();assert.equal(e("mode"),"battle");assert.equal(e("checkpoint"),1);
clearWave();assert.equal(e("quizId"),1);answer(false);sand.Math.random=()=>.999;next();sand.Math.random=originalRandom;assert.equal(e("quizId"),8);answer(true);next();assert.equal(e("mode"),"reward");assert.equal(e("stage()"),1);e("resumeCheckpoint(1)");assert.equal(e("mode"),"battle");assert(e("boss!==null"));
assert.equal(e("saved.correct.includes(0)||saved.correct.includes(1)"),false);
e("px=2450;py=G;tryChest()");assert.equal(e("saved.relics.length"),1);
e("boss.hp=1;hit(boss,100)");timers.splice(0).forEach(fn=>fn());assert.equal(e("mode"),"win");assert.equal(e("saved.cleared.length"),1);
let zeusXp=e("saved.xp");
e('chooseHero("poseidon")');assert.equal(e("saved.xp"),0);assert.equal(e("saved.correct.length"),0);assert.equal(e("saved.controls.attack.size"),155);
e('chooseHero("zeus")');assert.equal(e("saved.xp"),zeusXp);assert.equal(e("saved.cleared.length"),1);
// Fill the rest of Zeus's bank, deferring both misses until the other unanswered questions are learned.
for(let i=1;i<EPISODES_COUNT();i++){
 e("beginStage("+i+",false)");clearWave();if(i<4)assert(e("quizId")>1);answer(true);next();clearWave();if(i<4)assert(e("quizId")>1);
 if(i===4){ // Exactly one wrong question remains, so insert a review before its next retry.
   assert.equal(e("questionBank().filter(id=>!saved.correct.includes(id)).length"),1);let last=e("quizId");answer(false);next();assert.notEqual(e("quizId"),last);assert.equal(e("quizBridge"),true);assert.equal(e("saved.correct.includes(quizId)"),true);answer(true);next();assert.equal(e("quizId"),last);
 }
 answer(true);next();e("resumeCheckpoint(1);px=2450;py=G;tryChest();boss.hp=1;hit(boss,100)");timers.splice(0).forEach(fn=>fn());assert.equal(e("mode"),"win");
}
function EPISODES_COUNT(){return e("EPISODES.length")}
assert.equal(e("saved.correct.length"),10);assert.equal(e("saved.relics.length"),5);assert.equal(e("saved.wins"),5);
e("beginStage(0,false)");clearWave();let r0=e("quizId");answer(false);next();assert.notEqual(e("quizId"),r0);answer(true);next();clearWave();answer(true);next();e("resumeCheckpoint(1);px=2450;py=G;tryChest();boss.hp=1;hit(boss,100)");timers.splice(0).forEach(fn=>fn());
assert.equal(e("saved.correct.length"),10);assert.equal(e("saved.relics.length"),5);assert.equal(e("saved.wins"),6);
// Run every episode sequentially on the remaining heroes. Verify art, attack and skill code run and progress remains independent.
for(let h=1;h<14;h++){
 e("chooseHero(HEROES["+h+"].id)");
 assert.equal(e("saved.correct.length"),0);let count=e("EPISODES.length");
 for(let i=0;i<count;i++){e("beginStage("+i+",false);draw(.016)");clearWave();answer(true);next();clearWave();answer(true);next();e("resumeCheckpoint(1);px=2450;py=G;tryChest();magicCd=0;magic();boss.hp=1;hit(boss,9999)");timers.splice(0).forEach(fn=>fn());assert.equal(e("mode"),"win");assert.equal(e("saved.cleared.length"),i+1);}
 assert.equal(e("saved.correct.length"),count*2);assert.equal(e("stage()"),5);assert.equal(e("saved.relics.length"),count);
}
assert.equal(e("Object.keys(saved.profiles).length"),14);e('chooseHero("zeus")');assert.equal(e("saved.correct.length"),10);assert.equal(e("saved.controls.attack.size"),155);
const html=fs.readFileSync(path.join(root,"index.html"),"utf8");
assert(html.includes("#overlay button:not(.preview-control),#overlay .hero-card,#overlay summary,#overlay .portrait{touch-action:pan-y}"));
assert(html.includes("#overlay .layout-preview,#overlay .preview-control{touch-action:none}"));
assert(html.includes("overflow:visible;max-height:none;flex:0 0 auto;margin-block:auto"));
assert(html.includes("overflow-y:auto;overflow-x:hidden"));
console.log("PASS: 14 heroes, 82 chapters, 164 four-option questions, 77 new chapter clear paths plus Zeus replay, independent progression, v0.1.3 migration, full-bank unanswered randomization, deferred misses, last-question review, cross-episode story, enemy HP +15%/+10%, drag/resize/hide/restore controls, pause/resume.");
