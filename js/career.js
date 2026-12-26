/* =========================================================================
   career.js — career mode. Chapter 1: do the paper route, pay your bill,
   decide what to spend, and save for a new board and a contest entry.
   Chapter 2: Delaney, the Skate Jam (contest.js), then the Warehouse.
   Every number a teacher might want to change is in MONEY.
   ========================================================================= */
'use strict';
const CAREER={};
(function(){
const MONEY={
  base:30, tip:1, phone:10, entry:15,
  challenge:{culdesac:4, delaney:5, warehouse:6},         // what each skate challenge pays, once, in each level
  unlock:8,                                               // challenges needed, Cul-de-sac and Delaney added together, to enter the tournament
  prize:[60,40,25],                                       // 1st, 2nd, 3rd
  parts:{deck:25, trucks:12, wheels:8},                   // skate shop prices; a whole new board is all three
  dog:{base:3, heart:1},                                  // Mr. Tornado: flat pay, plus a tip per heart (3 hearts)
  fun:[
    {cost:5,  name:'Keep it cheap',  text:'Snacks from home and one slushie.'},
    {cost:15, name:'Hang out',       text:'A slice of pizza and a trip to the arcade.'},
    {cost:25, name:'Go all out',     text:'A movie, popcorn and candy.'},
  ],
};
MONEY.board=MONEY.parts.deck+MONEY.parts.trucks+MONEY.parts.wheels;
const GOAL=MONEY.board+MONEY.entry, KEY='proskater.career', QUICK=3;      // quick shifts open after this many full routes
const paid=(id,s=st)=>id==='culdesac'?s.paid:s.lv[id]||{};    // challenges already paid for in a level
const total=id=>GAME.goalList(LEVELS[id]).length, did=(id,s=st)=>GAME.goalList(LEVELS[id]).filter(g=>paid(id,s)[g.id]).length;
const both=()=>did('culdesac')+did('delaney');
const income=w=>w.base+w.tips+w.chal+(w.dog||0);          // everything earned in a week
const $$=n=>'$'+n, plural=(n,w)=>n+' '+w+(n===1?'':'s');
let st=null, playing=null, choice=null, at='';           // at: which screen is up, so Back knows where to go
CAREER.MONEY=MONEY; Object.defineProperty(CAREER,'state',{get:()=>st}); Object.defineProperty(CAREER,'playing',{get:()=>playing});

/* ---------------- saving ---------------- */
const fresh=()=>({v:1,stage:'intro',week:1,saved:0,log:[],paid:{},routes:0,cur:newWeek(),bought:{},
  owned:{deck:[],trucks:[],wheels:[]}, board:null, gear:0, end:null,                       // parts you own, what's on your board, spent on extras, chapter 1 totals
  lv:{delaney:{},warehouse:{}}, tour:{tries:0,week:0,place:0,best:0,spent:0,won:0}, ch2:false});
function newWeek(){ return {route:false,base:0,tips:0,chal:0,dog:0,walked:false}; }
function save(){ try{ localStorage.setItem(KEY,JSON.stringify(st)); }catch(e){} }
function load(){ try{ const s=JSON.parse(localStorage.getItem(KEY)); if(s&&s.v===1&&Array.isArray(s.log)&&s.cur){ const o=Object.assign(fresh(),s); o.lv=Object.assign(fresh().lv,s.lv); o.tour=Object.assign(fresh().tour,s.tour); if(o.stage==='done'&&!o.end) o.end={weeks:o.log.length,saved:o.saved,gear:0}; return o; } }catch(e){} return null; }
CAREER.summary=()=>{ const s=load(); if(!s) return ''; return s.end?(s.tour.place?'Level 4 unlocked':'Level 2: Delaney')+' · Week '+s.week+' · '+$$(s.saved):s.stage==='intro'||s.stage==='lessons'||s.stage==='offer'?'Chapter 1 started':'Week '+s.week+' · '+$$(s.saved)+' of '+$$(need(s))+' saved'; };
// what is still left to pay for in chapter 1
function need(s){ return (s.bought.board?0:MONEY.board)+(s.bought.entry?0:MONEY.entry); }

/* ---------------- screen helpers ---------------- */
function el(tag,cls,text){ const e=document.createElement(tag); if(cls) e.className=cls; if(text!=null) e.textContent=text; return e; }
function screen(eyebrow,title,body,buttons){
  playing=null; at=''; GAME.toScreen('career'); document.body.classList.remove('route');
  $('caEyebrow').textContent=eyebrow; $('caTitle').textContent=title; const b=$('caBody'); b.innerHTML='';
  for(const x of [].concat(body)) b.append(typeof x==='string'?el('p','lede',x):x);
  const r=$('caBtns'); r.innerHTML=''; buttons.forEach(([t,f,alt,off],i)=>{ const q=el('button','cta'+(alt?' alt':''),t); q.type='button'; q.disabled=!!off; if(!i) q.dataset.first=''; q.onclick=f; r.append(q); });
  const f=r.querySelector('button:not(:disabled)'); if(f) f.focus({preventScroll:true}); $('career').scrollTop=0;
}
function jar(v){ if(st.end) return slip([['Money you have',$$(v)]]); const goal=need(st), w=el('div','jar'), t=el('div','jar-t'); t.append(el('span',null,'Savings'),el('b',null,$$(v)+' of '+$$(goal))); const o=el('div','jar-bar'), i=el('i'); i.style.width=clamp(v/goal*100,0,100)+'%'; o.append(i); o.setAttribute('role','img'); o.setAttribute('aria-label',$$(v)+' saved out of '+$$(goal)); w.append(t,o); return w; }
function slip(rows){ const d=el('dl','slip'); for(const [k,v,cls] of rows){ const a=el('dt',cls,k), b=el('dd',cls,v); d.append(a,b); } return d; }
const minus=n=>'−$'+n;

/* ---------------- the story ---------------- */
CAREER.open=function(){
  st=load(); GAME.loadLevel('culdesac');
  if(!st){ st=fresh(); intro(); return; }
  go();
};
function go(){ ({intro,lessons:lessonsCard,offer,week:hub,goal,done:review}[st.stage]||hub)(); }
function intro(){
  const named=GAME.skaterName();
  screen('Career · Chapter 1','Start small',['It’s summer. You live on a quiet cul-de-sac, and the kids on your street have built ramps out of plywood.','You want to become a pro skater. It starts right here.'],
    GAME.hasSkater()?[[named?'Skate as '+named:'Use my skater',toLessons],['Make a new skater',()=>GAME.creator(true,toLessons),true],['Back',GAME.toHome,true]]
      :[['Create your skater',()=>GAME.creator(true,toLessons)],['Back',GAME.toHome,true]]);
}
function toLessons(){ st.stage=GAME.lessonsLeft()?'lessons':'offer'; save(); go(); }
function lessonsCard(){ screen('Chapter 1','Learn to skate','First, learn the basics. Follow the steps on the screen and take as long as you like.',[['Go skate',skate],['Skip the lessons',()=>{ GAME.skipLessons(); st.stage='offer'; save(); offer(); },true],['Main menu',GAME.toHome,true]]); }
function offer(){
  const list=slip([['New board',$$(MONEY.board)],['Contest entry',$$(MONEY.entry)],['You need',$$(GOAL),'tot']]);
  screen('Chapter 1','Crack!',['Your old board is done. It snapped right down the middle, so you’ve borrowed one for now.','There’s a skate contest at Delaney soon, and you want in.',list,'Your neighbour says the paper needs a new carrier. The job pays '+$$(MONEY.base)+' a week, plus tips. Want it?'],
    [['Take the job',()=>{ st.stage='week'; save(); hub(); }],['Main menu',GAME.toHome,true]]);
}

/* ---------------- the week ---------------- */
function hub(){
  const c=st.cur, todo=el('ul','todo');
  const li=(done,t,s)=>{ const l=el('li',done?'done':''); l.append(el('span','box'),el('span',null,t),el('b',null,s)); todo.append(l); };
  li(c.route,c.route?'Paper route done':'Do your paper route',c.route?'+'+$$(c.base+c.tips):$$(MONEY.base)+' + tips');
  for(const id of st.end?['culdesac','delaney',...(st.tour.place?['warehouse']:[])]:['culdesac']){ const n=did(id), m=total(id); li(n===m,LEVELS[id].name+' challenges: '+n+' of '+m,n===m?'All done':$$(MONEY.challenge[id])+' each'); }
  if(st.end) li(st.tour.place>0,'Delaney Skate Jam',st.tour.place?'Best: '+ORD[st.tour.place]:both()<MONEY.unlock?both()+' of '+MONEY.unlock+' challenges':jamReady()?'You can enter!':'Next week');
  if(c.chal) li(true,'Challenge money this week','+'+$$(c.chal));
  if(st.met) li(!!c.walked,c.walked?'Dog walked':'Walk Mr. Tornado’s dog',c.walked?'+'+$$(c.dog):$$(MONEY.dog.base)+' + tip');
  li(false,'Plan your money',c.route?'Ready':'After your route');
  const b=[]; if(c.route) b.push(['Plan your money',plan]); else b.push(['Start paper route',routeInfo]);
  if(!c.route&&st.routes>=QUICK) b.push(['Quick shift ('+$$(MONEY.base)+', no tips)',quick,true]);
  b.push(st.end?['Go skate',chapter2,true]:['Skate the cul-de-sac',skate,true],['Skate shop',shop,true]); if(st.end) b.push(['Chapter 1 review',review,true]); b.push(['Main menu',GAME.toHome,true]);
  screen((st.end?'Chapter 2':'Chapter 1')+' · Week '+st.week,'Your week',[jar(st.saved),todo],b); at='hub';
}

/* ---------------- chapter 2: where to skate, and the Skate Jam ---------------- */
const ORD=['','1st','2nd','3rd','4th','5th','6th','7th','8th'];
const fee=()=>st.tour.tries?MONEY.entry:0;                 // the first entry was paid in chapter 1
const jamReady=()=>both()>=MONEY.unlock&&(!st.tour.tries||st.tour.week<st.week);
function chapter2(){
  if(st.ch2){ places(); return; } st.ch2=true; st.stage='week'; save();
  screen('Chapter 2 · Level 2','Delaney',['This is the skatepark behind Delaney Arena. It has '+total('delaney')+' challenges, and each one pays '+$$(MONEY.challenge.delaney)+'.','The arena’s garage door is shut. Look for a yellow pipe beside it.','Finish '+MONEY.unlock+' challenges in total to enter the Delaney Skate Jam. The ones you did in the cul-de-sac count too. You have '+both()+' so far.'],
    [['Skate Delaney',()=>skate('delaney')],['Your week',hub,true]]); at='ch2';
}
function places(){
  const g=el('div','levels'), n=both(); const card=(tag,name,note,f)=>{ const b=el('button','lvl'); b.type='button'; b.disabled=!f; b.append(el('span','lvl-tag',tag),el('span','lvl-name',name),el('span','lvl-best',note)); if(f) b.onclick=f; g.append(b); };
  card('Level 1','Cul-de-sac',did('culdesac')+' of '+total('culdesac')+' challenges',()=>skate('culdesac'));
  card('Level 2','Delaney',did('delaney')+' of '+total('delaney')+' challenges',()=>skate('delaney'));
  card('Level 3','Skate Jam',n<MONEY.unlock?'Locked: '+n+' of '+MONEY.unlock+' challenges':!jamReady()?'Come back next week':st.tour.place?'Best: '+ORD[st.tour.place]+'. Enter again':'Enter the tournament',n<MONEY.unlock?null:jam);
  card('Level 4','Warehouse',st.tour.place?did('warehouse')+' of '+total('warehouse')+' challenges':'Locked: finish 1st, 2nd or 3rd',st.tour.place?()=>skate('warehouse'):null);
  screen('Week '+st.week,'Where to?',[g],[['Your week',hub,true]]); at='places'; const f=g.querySelector('button:not(:disabled)'); if(f) f.focus({preventScroll:true});
}
function jam(){
  const T=st.tour, cost=fee(), R=CONTEST.RULES, how=el('ul','how'); const add=(...x)=>{ const l=el('li'); l.append(...x); how.append(l); };
  add('You get one run. It lasts 2 minutes.'); add('Falling costs ',el('b',null,GAME.fmt(R.bail)+' points'),' and your combo.'); add('Standing still for '+R.idleAfter+' seconds costs '+GAME.fmt(R.idle)+' points.'); add('Doing the same trick again in a combo is worth less, so mix it up.');
  const pay=slip([['1st place',$$(MONEY.prize[0])],['2nd place',$$(MONEY.prize[1])],['3rd place',$$(MONEY.prize[2])],['Entry fee',cost?$$(cost):'Already paid'],['Money you have',$$(st.saved),'tot']]);
  const wait=!jamReady(), poor=st.saved<cost, b=[];
  if(!wait&&!poor) b.push([cost?'Pay '+$$(cost)+' and skate':'Start my run',()=>{ T.tries++; T.week=st.week; T.spent+=cost; st.saved-=cost; save(); CONTEST.start(T.tries,results); playing='contest'; }]);
  b.push(['Back',places,b.length>0]);
  screen('Level 3','Delaney Skate Jam',[...(wait?['You already skated this week. Work another week, then try again.']:poor?['You need '+$$(cost-st.saved)+' more for the entry fee. Work another week to earn it.']:['Finish 1st, 2nd or 3rd to win money'+(T.place?'.':' and unlock Level 4.')]),how,pay],b); at='jam';
}
function results(r){
  const T=st.tour, win=MONEY.prize[r.place-1]||0, first=win&&!T.place; st.saved+=win; T.won+=win; T.best=Math.max(T.best,r.score); if(win) T.place=T.place?Math.min(T.place,r.place):r.place; save();
  const ol=el('ol','board'); r.board.forEach((x,i)=>{ const li=el('li',(x.you?'you':'')+(i<3?' top':'')); li.append(el('span',null,ORD[i+1]),el('span',null,x.n),el('b',null,GAME.fmt(x.s))); ol.append(li); });
  const spent=T.spent+MONEY.entry, net=T.won-spent, money=slip([['You won today',$$(win)],['All your entry fees',$$(spent)],['All your prizes',$$(T.won)],[net>=0?'You’re ahead by':'You’re behind by',$$(Math.abs(net)),'tot']]);
  GAME.loadLevel('delaney');
  screen('Delaney Skate Jam',r.place===1?'You won!':win?ORD[r.place]+' place!':'You finished '+ORD[r.place],[ol,...(r.off?['You lost '+GAME.fmt(r.off)+' points to falls and standing still.']:[]),money,first?'You did it! Level 4, the Warehouse, is open.':win?'Nice work.':'Another try costs '+$$(MONEY.entry)+', and you have to work a week first. Practise in Delaney any time for free.'],
    [...(first?[['Go to the Warehouse',()=>skate('warehouse')]]:[]),['Your week',hub,!!first],['Skate shop',shop,true]]); if(win) GAME.blip('chime'); PAD.lockMenus(900);
}
function routeInfo(){
  if(st.routes||st.seen){ route(); return; }
  const k=GAME.key, p=el('ul','how'); const add=(...x)=>{ const l=el('li'); x.forEach(y=>l.append(typeof y==='string'?y:y)); p.append(l); }, key=n=>el('kbd',null,k(n));
  add('Your customers have ',el('b',null,'yellow mailboxes'),'. Follow the arrow to the next one.');
  add('When the ring turns ',el('b','grn','green'),', press ',key('grind'),' to throw a paper.');
  add('Each paper in the box is a '+$$(MONEY.tip)+' tip. You carry two spares.');
  add('Watch out! If you fall, you drop a paper. Use ',key('ollie'),' to jump over garbage cans.');
  add('Go around the block and roll back home to get paid.');
  screen('Week '+st.week,'Paper route',[p],[['Let’s go',()=>{ st.seen=true; save(); route(); }],['Back',hub,true]]);
}
function quick(){ Object.assign(st.cur,{route:true,base:MONEY.base,tips:0}); save(); payslip('You did a quick shift. No tips this time.'); }
function payslip(note){ const c=st.cur; screen('Week '+st.week,'Payday',[note,slip([['Base pay',$$(c.base)],['Tips',$$(c.tips)],['You earned',$$(c.base+c.tips),'tot']])],[['Plan your money',plan],['Skate the cul-de-sac first',skate,true]]); }

/* ---------------- the budget ---------------- */
function plan(){
  const c=st.cur, inc=income(c), have=st.saved+inc-MONEY.phone; choice=null;
  const top=slip([['Paper route',$$(c.base+c.tips)],...(c.chal?[['Skate challenges',$$(c.chal)]]:[]),...(c.dog?[['Dog walking',$$(c.dog)]]:[]),['Phone bill (you have to pay this)',minus(MONEY.phone)],['Left to spend or save',$$(inc-MONEY.phone),'tot']]);
  const h=el('div','lbl','Snacks and fun: pick one'), g=el('div','fun'); g.setAttribute('role','radiogroup'); g.setAttribute('aria-label','Snacks and fun');
  const out=el('div','keep'); out.setAttribute('role','status');
  const paint=()=>{ const n=out; n.innerHTML=''; if(choice===null){ n.append(el('span',null,'Your choice decides how much you save this week.')); return; }
    const k=inc-MONEY.phone-choice, after=st.saved+k; n.append(el('span',null,k>=0?'You save this week':'You take from your savings'),el('b',k<0?'neg':'',$$(Math.abs(k)))); n.append(el('span',null,'Savings after this week'),el('b',null,$$(after)+(st.end?'':' of '+$$(need(st))))); };
  MONEY.fun.forEach(f=>{ const b=el('button','lvl'); b.type='button'; b.setAttribute('role','radio'); b.setAttribute('aria-checked','false'); b.append(el('span','lvl-name',$$(f.cost)),el('span','fun-n',f.name),el('span','lvl-best',f.cost>have?'You can’t afford this.':f.text)); b.disabled=f.cost>have;
    b.onclick=()=>{ choice=f.cost; g.querySelectorAll('button').forEach(x=>x.setAttribute('aria-checked',String(x===b))); $('caBtns').firstChild.disabled=false; paint(); if(PAD.active) $('caBtns').firstChild.focus({preventScroll:true}); }; g.append(b); });
  screen('Week '+st.week,'Plan your money',[top,h,g,out],[['Lock it in',lock,false,true],['Back',hub,true]]); paint(); const f=g.querySelector('button:not(:disabled)'); if(f) f.focus({preventScroll:true});
}
function lock(){
  if(choice===null||!st.cur.route) return; const c=st.cur, inc=income(c), keep=inc-MONEY.phone-choice; if(st.saved+keep<0) return;
  st.log.push({week:st.week,base:c.base,tips:c.tips,chal:c.chal,dog:c.dog||0,phone:MONEY.phone,fun:choice,saved:keep}); st.saved+=keep; st.week++; st.cur=newWeek(); st.stage=!st.end&&st.saved>=need(st)?'goal':'week'; choice=null; save();
  let msg; if(st.stage==='goal') msg='You did it. You have enough!'; else if(st.end) msg=keep>0?'Keep saving, or spend some at the skate shop. It’s your call.':'You didn’t save anything this week.'; else if(keep<=0) msg='You didn’t save anything this week. At this pace, you’ll never reach your goal. What could you change?'; else { const n=Math.ceil((need(st)-st.saved)/keep); msg='Keep this up and you’ll reach your goal in '+plural(n,'more week').replace('more weeks','more weeks')+'.'; }
  screen('End of week '+(st.week-1),keep>0?'You saved '+$$(keep):keep<0?'You used '+$$(-keep)+' of your savings':'Nothing saved',[jar(st.saved),msg],[[st.stage==='goal'?'Next':'Start week '+st.week,go]]);
}

/* ---------------- reaching the goal ---------------- */
function goal(){
  const B=st.bought, pay=()=>{ if(B.entry||st.saved<MONEY.entry) return; B.entry=true; st.saved-=MONEY.entry; finish(); save(); GAME.blip('chime'); go(); };
  const list=slip([['New board',B.board?'Bought':$$(MONEY.board)],['Contest entry',B.entry?'Paid':$$(MONEY.entry)],['Money you have',$$(st.saved),'tot']]), b=[];
  const short=!B.entry&&st.saved<MONEY.entry;
  if(!B.board) b.push(['Go to the skate shop',shop]); if(short) b.push(['Work another week',()=>{ st.stage='week'; save(); hub(); },b.length>0]); else if(!B.entry) b.push(['Pay the entry fee',pay,b.length>0]);
  if(B.board) b.push(['Skate shop',shop,true]); b.push(['Main menu',GAME.toHome,true]);
  screen('Chapter 1','You made it',[short?'You don’t have enough for the contest right now. That’s okay. You can earn it back.':B.board?'Your new board feels great. One thing left.':B.entry?'You’re in the contest. Now you need a board to ride.':'You saved up enough for both things on your list.',list],b);
}
function finish(){ if(st.bought.board&&st.bought.entry&&!st.end){ st.end={weeks:st.log.length,saved:st.saved,gear:st.gear}; st.stage='done'; } }

/* ---------------- the skate shop (screen: shop.js) ----------------
   Always open. You keep every part you buy. */
const KINDS=['deck','trucks','wheels'];
function shop(){ SHOP.enter(()=>{ GAME.loadLevel('culdesac'); go(); }); }
// from the main menu or the pause menu: "back" returns there, or carries on with the challenges you were skating
CAREER.visit=function(back){
  const was=playing==='skate'?LEVEL.id:null; if(!was) st=load()||fresh(); const stage=st.stage;
  SHOP.enter(()=>{ if(!was) back(); else if(st.stage!==stage){ GAME.loadLevel('culdesac'); go(); } else skate(was); });
};
CAREER.started=()=>st.stage!=='intro';
CAREER.board=()=>{ const s=st||load(); return s&&s.board||BOARD.BORROWED; };
CAREER.hasBoard=()=>!!st.board;
CAREER.owns=(k,v)=>st.owned[k].includes(v);
// "free": the board was already paid for before the shop had parts to choose from
CAREER.bill=function(sel){
  const first=!st.board, free=first&&!!st.bought.board, items=KINDS.filter(k=>!CAREER.owns(k,sel[k])).map(k=>({k,cost:free?0:MONEY.parts[k]})), total=items.reduce((a,i)=>a+i.cost,0);
  return {first,free,items,total,have:st.saved,left:st.saved-total,entry:st.bought.entry?0:MONEY.entry};
};
CAREER.buy=function(sel){
  const b=CAREER.bill(sel); if(b.left<0) return false;
  for(const i of b.items) st.owned[i.k].push(sel[i.k]);
  st.saved=b.left; if(!b.first) st.gear+=b.total; st.bought.board=true; st.board={deck:sel.deck,trucks:sel.trucks,wheels:sel.wheels};
  if(st.stage==='week'&&!st.end&&st.saved>=need(st)) st.stage='goal';
  finish(); save(); SK.setBoard(st.board); return true;
};

/* How many weeks it would have taken with a different fun choice every week (same pay). */
CAREER.whatIf=function(log,fun){ let s=0; for(let i=0;i<200;i++){ const w=log[Math.min(i,log.length-1)], inc=i<log.length?income(w):w.base+w.tips; s+=inc-MONEY.phone-fun; if(s>=GOAL) return i+1; } return Infinity; };
function review(){
  const end=st.end, L=st.log.slice(0,end.weeks), sum=k=>L.reduce((a,w)=>a+(w[k]||0),0), earned=sum('base')+sum('tips')+sum('chal')+sum('dog'), fun=sum('fun'), phone=sum('phone'), n=L.length;
  const bars=el('div','bars'); for(const [t,v,c] of [['Your goal',GOAL,'a'],['Phone',phone,'b'],['Snacks and fun',fun,'c'],['Extra board parts',end.gear,'e'],['Left over',end.saved,'d']]){ if(!v) continue; const r=el('div','bar'); r.append(el('span',null,t)); const o=el('div','bar-o'), i=el('i',c); i.style.width=v/earned*100+'%'; o.append(i); r.append(o,el('b',null,$$(v))); bars.append(r); }
  const cheap=CAREER.whatIf(L,MONEY.fun[0].cost), gear=end.gear, tip=gear&&cheap<n&&fun<=n*MONEY.fun[0].cost?'You kept your spending on fun low. The '+$$(gear)+' you spent on extra board parts is why it took longer. Was it worth it? That’s up to you.':cheap<n?(gear?'You spent '+$$(gear)+' on extra board parts. If you had skipped those and picked the ':'If you had picked the ')+$$(MONEY.fun[0].cost)+' choice every week, it would have taken '+plural(cheap,'week')+' instead of '+n+'. Was it worth it? That’s up to you.':'You kept your spending low, so you couldn’t have done it much faster.';
  screen('Chapter 1 complete','Where your money went',['It took you '+plural(n,'week')+' and you earned '+$$(earned)+'.',bars,tip,...(st.board?[]:['Your new board is waiting at the skate shop. Go pick your deck!']),'Next stop: Delaney!'],
    [st.ch2?['Your week',()=>{ st.stage='week'; save(); hub(); }]:['Go to Delaney',chapter2],['Skate shop',shop,true],['Main menu',GAME.toHome,true],['Start career over',restart,true]]);
}
function restart(){ screen('Career','Start over?','This erases your career money, your board parts and your progress. Your skater stays the same.',[['Keep my progress',go],['Erase and start over',()=>{ st=fresh(); save(); SK.setBoard(BOARD.BORROWED); intro(); },true]]); }

/* ---------------- playing: challenges and the route ---------------- */
function skate(where){
  const id=typeof where==='string'?where:'culdesac', got=paid(id);
  GAME.loadLevel(id); GAME.startGame('free'); playing='skate';
  for(const k in GAME.goalsDone) delete GAME.goalsDone[k]; for(const k in got) GAME.goalsDone[k]=true;
  if(LEVEL.door) LEVEL.door.set(!!got.door,true); GAME.renderGoals();
}
function hud(){
  const J=LEVEL.job; $('jobN').textContent='Week '+st.week+' · Paper route'; $('jobD').textContent=J.delivered+' of '+J.customers.length; $('jobP').textContent=J.papers; $('jobT').textContent=$$(J.delivered*MONEY.tip);
  $('jobH').textContent=J.delivered===J.customers.length||(!J.customers.some(c=>!c.done&&c.h.way>J.p-5)&&J.corner)?'Head home to get paid.':!J.papers?'Out of papers. Head home to get paid.':'Follow the arrow to the next yellow mailbox.';
}
function route(){
  GAME.loadLevel('route'); const J=LEVEL.job, f=GAME.flash;
  J.reset(st.week,{ bail:GAME.bail, delivered:()=>{ f('+'+$$(MONEY.tip)+' tip','landed'); GAME.blip('chime'); hud(); }, missed:()=>{ f('Missed','bail'); hud(); }, dropped:()=>{ GAME.toast('You dropped a paper'); hud(); }, soaked:()=>GAME.toast('Soaked! You slow down.'), dog:()=>GAME.toast('Loose dog!'),
    finished:r=>{ st.routes++; Object.assign(st.cur,{route:true,base:MONEY.base,tips:r.delivered*MONEY.tip}); save(); GAME.loadLevel('culdesac'); payslip('You delivered '+r.delivered+' of '+r.of+' papers.'); } });
  GAME.startGame('free'); playing='route'; document.body.classList.add('route'); $('job').hidden=false; hud(); $('modeLbl').textContent='Paper route'; $('timer').textContent='Week '+st.week; $('grindBtn').textContent='Throw';
}

/* ---------------- called by game.js ---------------- */
HOOK.tick=dt=>{ if(playing!=='route') return; LEVEL.job.tick(dt,GAME.S); if(playing!=='route') return; hud(); };
HOOK.frame=()=>{ const on=playing==='route'&&GAME.playing()&&LEVEL.job.papers>0&&GAME.S.state!=='bail'&&LEVEL.job.near(GAME.S), h=$('throwHint'); if(h.hidden===on){ h.hidden=!on; if(on){ h.innerHTML=''; h.append(el('kbd',null,GAME.key('grind')),' Throw!'); } } };
HOOK.grind=()=>{ if(playing!=='route') return false; const r=LEVEL.job.throw(GAME.S); if(r==='thrown'){ GAME.blip('flick'); hud(); } else if(r==='none') GAME.toast('No customer close enough'); return true; };
HOOK.arrow=()=>playing==='route'?LEVEL.job.at:null;
HOOK.goalNote=id=>playing==='skate'&&MONEY.challenge[LEVEL.id]?(paid(LEVEL.id)[id]?' · paid':' · '+$$(MONEY.challenge[LEVEL.id])):'';
HOOK.goal=id=>{
  if(playing!=='skate') return; const lv=LEVEL.id, got=paid(lv), pay=MONEY.challenge[lv]; if(got[id]) return; const before=both();
  got[id]=true; st.cur.chal+=pay; save(); setTimeout(()=>GAME.toast('Challenge paid: +'+$$(pay)),900);
  if(st.end&&before<MONEY.unlock&&both()>=MONEY.unlock) setTimeout(()=>GAME.toast('You can enter the Skate Jam now!'),3400);
};
HOOK.lessonsDone=()=>{ if(playing==='skate'&&st.stage==='lessons'){ st.stage='offer'; save(); offer(); } };
HOOK.leave=()=>{ if(!playing) return false; const r=playing; if(r==='contest'){ GAME.loadLevel('delaney'); screen('Delaney Skate Jam','You left early',['That was your run for this week. Work another week, then you can try again.'],[['Your week',hub]]); return true; } GAME.loadLevel('culdesac'); go(); return !!r; };
HOOK.back=()=>{ if($('career').hidden) return false; if(at==='jam') places(); else if(st.stage==='week'&&at!=='hub') hub(); else GAME.toHome(); return true; };
HOOK.start=()=>{ playing=null; document.body.classList.remove('route'); $('job').hidden=true; $('throwHint').hidden=true; $('grindBtn').textContent='Grind'; };
HOOK.inCareer=()=>playing;
/* the dog walk (sidequest.js): can it pay right now? */
CAREER.dog=()=>playing!=='skate'?'fun':st.stage==='week'?(st.cur.walked?'done':'pay'):st.stage==='lessons'||st.stage==='offer'?'later':'fun';
CAREER.met=()=>{ if(playing==='skate'&&!st.met){ st.met=true; save(); } };
CAREER.payDog=h=>{ const p=MONEY.dog.base+h*MONEY.dog.heart; st.cur.walked=true; st.cur.dog=p; save(); return p; };
HOOK.restart=()=>{ if(playing==='route'){ route(); return true; } if(playing==='skate'){ skate(LEVEL.id); return true; } return false; };
})();
