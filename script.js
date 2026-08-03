"use strict";

const enabledNonCvcPatterns = ["magic-e", "digraph", "vowel-team", "r-controlled", "other-vowel-team"];
const mouthZoneSettings = { left: 43, top: 39, width: 20, height: 24 };
const showMouthZone = false;

const makeWords = (words, group, pattern) => words.split(" ").map(word => ({ word, group, pattern }));
const wordBank = [
  ...makeWords("cat bat hat mat rat sat man fan can van pan map cap tap nap bag tag rag jam ham dad mad sad wax", "cvc", "short-a"),
  ...makeWords("hen pen ten den men bed red leg peg net vet pet wet jet web", "cvc", "short-e"),
  ...makeWords("pig big dig wig pin tin fin bin sit hit kit lip zip kid lid six mix", "cvc", "short-i"),
  ...makeWords("dog log fog jog hop mop top pot hot cot fox box rod nod", "cvc", "short-o"),
  ...makeWords("bug mug rug jug sun run fun bun nut cut hut cup pup tub cub bus gum", "cvc", "short-u"),
  ...makeWords("cake lake make game name gate late plane snake grape bake wave cave same bike kite five nine line time ride hide smile slide home nose rose bone note rope hope stone cone cube tube mule cute flute", "not-cvc", "magic-e"),
  ...makeWords("ship shop fish dish shell chin chat chick much bath moth thin this whip when phone duck sock ring king song cheese chair shark thumb wheel", "not-cvc", "digraph"),
  ...makeWords("rain train tail sail paint snail day play stay tray gray see tree feet green sheep bee sea tea read leaf meat beach boat coat goat road soap snow grow blow yellow window blue glue true moon food room boot book look foot", "not-cvc", "vowel-team"),
  ...makeWords("car star farm park arm corn fork horse storm her fern bird girl shirt turn nurse purple", "not-cvc", "r-controlled"),
  ...makeWords("out mouth house cloud cow owl town coin soil point boy toy joy saw paw draw", "not-cvc", "other-vowel-team")
];

const game = document.querySelector("#game"), layer = document.querySelector("#word-layer"), mouth = document.querySelector("#monster-mouth-zone");
const scoreEl = document.querySelector("#score"), progressEl = document.querySelector("#progress"), heartsEl = document.querySelector("#hearts");
const overlay = document.querySelector("#overlay"), titleEl = document.querySelector("#result-title"), messageEl = document.querySelector("#result-message"), resultScore = document.querySelector("#result-score"), restartButton = document.querySelector("#restart-button");
const sounds = Object.fromEntries(["correct","wrong","win","game-over"].map(name => [name, new Audio(`audio/${name}.mp3`)]));
Object.entries(sounds).forEach(([name,audio]) => audio.addEventListener("error", () => console.warn(`Sound unavailable: audio/${name}.mp3`), { once:true }));

let score = 0, lives = 5, gameLocked = false;
const colors = ["#70d9f4","#ff90c5","#9ee66d","#ba9aff","#ff9d69","#61ded0","#f18de4","#76b7ff","#e2a1ff","#79e19c"];
const safePositions = [
  {left:10,top:24},{left:27,top:22},{left:73,top:22},{left:90,top:25},
  {left:11,top:43},{left:89,top:44},{left:12,top:65},{left:88,top:65},
  {left:27,top:79},{left:73,top:79}
];

function shuffle(items) { const a=[...items]; for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];} return a; }
function getRandomUniqueItems(items,count) { return shuffle(items).slice(0,count); }
function play(name) { const audio=sounds[name]; if(!audio)return; audio.currentTime=0; audio.play().catch(() => console.warn(`Could not play audio/${name}.mp3`)); }
function applyMouthSettings() { Object.entries(mouthZoneSettings).forEach(([key,value]) => mouth.style[key]=`${value}%`); game.classList.toggle("debug-mouth",showMouthZone); }
function renderHud() { scoreEl.textContent=`Score: ${score}`; progressEl.textContent=`${score} / 5`; heartsEl.innerHTML=""; for(let i=0;i<5;i++){const img=new Image();img.src="images/ui/heart.png";img.alt=i<lives?"Life":"Lost life";img.className=`heart ${i>=lives?"lost":""}`;heartsEl.append(img);} }
function newRound() {
  score=0; lives=5; gameLocked=false; overlay.hidden=true; layer.innerHTML=""; renderHud();
  const cvcWords=wordBank.filter(item=>item.group==="cvc");
  const nonCvcWords=wordBank.filter(item=>item.group==="not-cvc" && enabledNonCvcPatterns.includes(item.pattern));
  const roundWords=shuffle([...getRandomUniqueItems(cvcWords,5),...getRandomUniqueItems(nonCvcWords,5)]);
  const positions=shuffle(safePositions);
  roundWords.forEach((item,i)=>createCard(item,positions[i],i));
}
function createCard(item,pos,index) {
  const card=document.createElement("button"); card.type="button"; card.className="word-card"; card.textContent=item.word;
  card.style.setProperty("--left",`${pos.left}%`); card.style.setProperty("--top",`${pos.top}%`); card.style.setProperty("--tilt",`${(Math.random()*6-3).toFixed(1)}deg`); card.style.setProperty("--card",colors[index%colors.length]);
  card.dataset.group=item.group; card.dataset.homeLeft=pos.left; card.dataset.homeTop=pos.top; card.addEventListener("pointerdown",startDrag); layer.append(card);
}
function startDrag(event) {
  if(gameLocked || event.currentTarget.classList.contains("busy"))return;
  const card=event.currentTarget, gameRect=game.getBoundingClientRect(); card.classList.remove("returning"); card.classList.add("dragging"); card.setPointerCapture(event.pointerId);
  const move=e=>{card.style.left=`${((e.clientX-gameRect.left)/gameRect.width)*100}%`;card.style.top=`${((e.clientY-gameRect.top)/gameRect.height)*100}%`;};
  const end=e=>{card.removeEventListener("pointermove",move);card.removeEventListener("pointerup",end);card.removeEventListener("pointercancel",end);card.classList.remove("dragging"); if(overMouth(e.clientX,e.clientY))judge(card);else returnHome(card);};
  card.addEventListener("pointermove",move); card.addEventListener("pointerup",end); card.addEventListener("pointercancel",end); event.preventDefault();
}
function overMouth(x,y) { const r=mouth.getBoundingClientRect(); return x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom; }
function returnHome(card) { card.classList.add("returning");card.style.left=`${card.dataset.homeLeft}%`;card.style.top=`${card.dataset.homeTop}%`;setTimeout(()=>card.classList.remove("returning"),600); }
function judge(card) {
  card.classList.add("busy");
  if(card.dataset.group==="cvc") { play("correct");card.classList.add("correct");score++;renderHud();setTimeout(()=>card.remove(),480);if(score===5)setTimeout(()=>finish(true),650); }
  else { play("wrong");card.classList.add("wrong");lives--;renderHud();setTimeout(()=>{card.classList.remove("wrong","busy");returnHome(card);},520);if(lives===0)setTimeout(()=>finish(false),650); }
}
function finish(won) { gameLocked=true;play(won?"win":"game-over");titleEl.textContent=won?"Excellent job!":"Game Over";messageEl.textContent=won?"You fed the monster all the CVC words!":"The monster is still hungry!";resultScore.textContent=won?"Score: 5 / 5":`Score: ${score} / 5`;restartButton.textContent=won?"Play Again":"Start Again";overlay.hidden=false; }
restartButton.addEventListener("click",newRound); applyMouthSettings(); newRound();
