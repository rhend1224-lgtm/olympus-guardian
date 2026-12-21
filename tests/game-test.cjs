// Runs core game logic in a minimal controlled browser API stub. No display/emulator required.
const vm=require("node:vm"), fs=require("node:fs"), path=require("node:path"), assert=require("node:assert/strict");
const root=path.join(__dirname,"../app/src/main/assets");
class El {
 constructor(){this.children=[];this.style={};this.hidden=false;this.innerText="";this.textContent="";this.disabled=false;this.classList={add(){},toggle(){}};this.map=new Map();this.events={};this.firstElementChild=null;}
 set innerHTML(str){this.html=str;this.firstElementChild=new ElProxy(str);}
 get innerHTML(){return this.html;}
 append(...x){this.children.push(...x)} appendChild(x){this.append(x);return x}
 replaceChildren(...x){this.children=x}
 querySelector(sel){if(!this.map.has(sel))this.map.set(sel,new El());return this.map.get(sel)}
 addEventListener(ev,fn){this.events[ev]=fn}
 getContext(){return canvasCtx}
 getBoundingClientRect(){return {width:960,height:540}}
}
class ElProxy extends El{constructor(s){super();this.html=s}}
const canvasCtx=new Proxy({}, {get:(o,k)=> (k==='createLinearGradient'||k==='createRadialGradient')?()=>({addColorStop(){}}):()=>{},set:()=>true});
const elements=new Map();
let store={}, timers=[];
const sand={console,document:{getElementById:id=>{if(!elements.has(id))elements.set(id,new El());return elements.get(id)},createElement:()=>new El(),querySelectorAll:()=>[]},window:{addEventListener(){}},Image:class{constructor(){this.complete=true;this.naturalWidth=1536;this.naturalHeight=1024}},localStorage:{getItem:k=>store[k]||null,setItem:(k,v)=>store[k]=v},requestAnimationFrame(){},devicePixelRatio:1,setTimeout(fn,ms){timers.push(fn)},Math};
vm.createContext(sand);
vm.runInContext(fs.readFileSync(path.join(root,"story.js"),"utf8")+"\n"+fs.readFileSync(path.join(root,"game.js"),"utf8"),sand);
const e=s=>vm.runInContext(s,sand);
assert.equal(e("EPISODES.length"),5);
assert.equal(e("EPISODES.reduce((a,b)=>a+b.q.length,0)"),10);
assert.equal(e("EPISODES.every(e=>e.q.every(q=>q.a.length===4&&q.why&&q.hint&&q.correct>=0&&q.correct<4))"),true);
e("story(0);beginStage(0,false);draw(.016);");
assert.equal(e("mode"),"battle");assert.equal(e("boss"),null);assert.equal(e("enemy.length"),2);
e("keys.right=true;for(let i=0;i<50;i++)update(.02);keys.right=false;");
assert(e("px>350"));
e("px=enemy[0].x-60; facing=1; cd=0; attack(); cd=0;attack(); cd=0;attack()");
assert(e("saved.xp>0"));
e("enemy.filter(x=>!x.dead).forEach(x=>hit(x,999));update(.016)");
assert.equal(e("mode"),"quiz");assert.equal(e("question"),0);
let first=e("answerOrder.indexOf(1)");
let wrong=e("answerOrder.indexOf(0)");
let answers=e('$("overlay").firstElementChild.querySelector(".answers").children');
answers[wrong].events.click();assert.equal(e("saved.wrong.length"),1);assert.equal(e("saved.correct.length"),0);
answers[first].events.click();
assert.equal(e("saved.correct.length"),1);assert.equal(e("stage()"),0);
e("resumeCheckpoint(0)");
assert.equal(e("mode"),"battle");assert.equal(e("checkpoint"),1);assert.equal(e("boss"),null);
e("enemy.filter(x=>!x.dead).forEach(x=>hit(x,999));update(.016)");
assert.equal(e("mode"),"quiz");assert.equal(e("question"),1);
let second=e("answerOrder.indexOf(0)");
e('$("overlay").firstElementChild.querySelector(".answers").children')[second].events.click();
assert.equal(e("stage()"),1);
e("reward(0); resumeCheckpoint(1)");
assert.equal(e("checkpoint"),2);assert(e("boss!==null"));
e("px=600;guard=0;magicCd=0;magic();draw(.016)");
assert(e("magicCd>0"));
e("keys.jump=true;update(.02);keys.jump=false;update(.1)");
assert(e("py<G"));
e("px=length-260;update(.016);");
assert(e("bossActive()"));
e("boss.hp=1; hit(boss,100)");
assert(e("saved.cleared.includes(0)"));
timers.forEach(fn=>fn());
assert.equal(e("mode"),"win");
assert(JSON.parse(store["olympus.guardian.v1"]).correct.length===2);
e("home();map();beginStage(0,true);enemy.forEach(x=>hit(x,999));update(.016)");
assert.equal(e("mode"),"battle");assert.equal(e("hunt"),true);
console.log("PASS: 5 stories/10 questions, battle first, two checkpoint quizzes, incorrect retry, awaken after 2 distinct answers, combat resumes, boss lock, free hunt, progress.");
