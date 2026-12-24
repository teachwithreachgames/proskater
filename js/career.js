/* =========================================================================
   career.js — career mode, chapter 1: do the paper route, pay your bill,
   decide what to spend, and save for a new board and a contest entry.
   Every number a teacher might want to change is in MONEY.
   ========================================================================= */
'use strict';
const CAREER={};
(function(){
const MONEY={
  base:30, tip:1, challenge:4, phone:10, board:45, entry:15,
  dog:{base:3, heart:1},                                  // Mr. Tornado: flat pay, plus a tip per heart (3 hearts)
  fun:[
    {cost:5,  name:'Keep it cheap',  text:'Snacks from home and one slushie.'},
    {cost:15, name:'Hang out',       text:'A slice of pizza and a trip to the arcade.'},
    {cost:25, name:'Go all out',     text:'A movie, popcorn and candy.'},
  ],
};
const GOAL=MONEY.board+MONEY.entry, KEY='proskater.career', QUICK=3;      // quick shifts open after this many full routes
const CHAL={hs:'Score 8,000 points',pro:'Score 25,000 points',skate:'Collect S‑K‑A‑T‑E',combo:'Land a 3,000 combo',rail:'Grind the hockey net',tape:'Find the hidden tape'};
const income=w=>w.base+w.tips+w.chal+(w.dog||0);          // everything earned in a week
const $$=n=>'$'+n, plural=(n,w)=>n+' '+w+(n===1?'':'s');
let st=null, playing=null, choice=null, at='';           // at: which screen is up, so Back knows where to go
CAREER.MONEY=MONEY; Object.defineProperty(CAREER,'state',{get:()=>st}); Object.defineProperty(CAREER,'playing',{get:()=>playing});

/* ---------------- saving ---------------- */
const fresh=()=>({v:1,stage:'intro',week:1,saved:0,log:[],paid:{},routes:0,cur:newWeek(),bought:{}});
function newWeek(){ return {route:false,base:0,tips:0,chal:0,dog:0,walked:false}; }
function save(){ try{ localStorage.setItem(KEY,JSON.stringify(st)); }catch(e){} }
function load(){ try{ const s=JSON.parse(localStorage.getItem(KEY)); if(s&&s.v===1&&Array.isArray(s.log)&&s.cur) return Object.assign(fresh(),s); }catch(e){} return null; }
CAREER.summary=()=>{ const s=load(); if(!s) return ''; return s.stage==='done'?'Chapter 1 finished':s.stage==='intro'||s.stage==='lessons'||s.stage==='offer'?'Chapter 1 started':'Week '+s.week+' · '+$$(s.saved)+' of '+$$(GOAL)+' saved'; };

/* ---------------- screen helpers ---------------- */
function el(tag,cls,text){ const e=document.createElement(tag); if(cls) e.className=cls; if(text!=null) e.textContent=text; return e; }
function screen(eyebrow,title,body,buttons){
  playing=null; at=''; GAME.toScreen('career'); document.body.classList.remove('route');
  $('caEyebrow').textContent=eyebrow; $('caTitle').textContent=title; const b=$('caBody'); b.innerHTML='';
  for(const x of [].concat(body)) b.append(typeof x==='string'?el('p','lede',x):x);
  const r=$('caBtns'); r.innerHTML=''; buttons.forEach(([t,f,alt,off],i)=>{ const q=el('button','cta'+(alt?' alt':''),t); q.type='button'; q.disabled=!!off; if(!i) q.dataset.first=''; q.onclick=f; r.append(q); });
  const f=r.querySelector('button:not(:disabled)'); if(f) f.focus({preventScroll:true}); $('career').scrollTop=0;
}
function jar(v){ const w=el('div','jar'), t=el('div','jar-t'); t.append(el('span',null,'Savings'),el('b',null,$$(v)+' of '+$$(GOAL))); const o=el('div','jar-bar'), i=el('i'); i.style.width=clamp(v/GOAL*100,0,100)+'%'; o.append(i); o.setAttribute('role','img'); o.setAttribute('aria-label',$$(v)+' saved out of '+$$(GOAL)); w.append(t,o); return w; }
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
  const c=st.cur, left=Object.keys(CHAL).filter(k=>!st.paid[k]), todo=el('ul','todo');
  const li=(done,t,s)=>{ const l=el('li',done?'done':''); l.append(el('span','box'),el('span',null,t),el('b',null,s)); todo.append(l); };
  li(c.route,c.route?'Paper route done':'Do your paper route',c.route?'+'+$$(c.base+c.tips):$$(MONEY.base)+' + tips');
  li(!left.length,left.length?'Skate challenges: '+plural(left.length,'one').replace(/ones?$/,'')+'left':'All skate challenges done',c.chal?'+'+$$(c.chal)+' this week':left.length?$$(MONEY.challenge)+' each, paid once':'');
  if(st.met) li(!!c.walked,c.walked?'Dog walked':'Walk Mr. Tornado’s dog',c.walked?'+'+$$(c.dog):$$(MONEY.dog.base)+' + tip');
  li(false,'Plan your money',c.route?'Ready':'After your route');
  const b=[]; if(c.route) b.push(['Plan your money',plan]); else b.push(['Start paper route',routeInfo]);
  if(!c.route&&st.routes>=QUICK) b.push(['Quick shift ('+$$(MONEY.base)+', no tips)',quick,true]);
  b.push(['Skate the cul-de-sac',skate,true],['Main menu',GAME.toHome,true]);
  screen('Chapter 1 · Week '+st.week,'Your week',[jar(st.saved),todo],b); at='hub';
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
    const k=inc-MONEY.phone-choice, after=st.saved+k; n.append(el('span',null,k>=0?'You save this week':'You take from your savings'),el('b',k<0?'neg':'',$$(Math.abs(k)))); n.append(el('span',null,'Savings after this week'),el('b',null,$$(after)+' of '+$$(GOAL))); };
  MONEY.fun.forEach(f=>{ const b=el('button','lvl'); b.type='button'; b.setAttribute('role','radio'); b.setAttribute('aria-checked','false'); b.append(el('span','lvl-name',$$(f.cost)),el('span','fun-n',f.name),el('span','lvl-best',f.cost>have?'You can’t afford this.':f.text)); b.disabled=f.cost>have;
    b.onclick=()=>{ choice=f.cost; g.querySelectorAll('button').forEach(x=>x.setAttribute('aria-checked',String(x===b))); $('caBtns').firstChild.disabled=false; paint(); if(PAD.active) $('caBtns').firstChild.focus({preventScroll:true}); }; g.append(b); });
  screen('Week '+st.week,'Plan your money',[top,h,g,out],[['Lock it in',lock,false,true],['Back',hub,true]]); paint(); const f=g.querySelector('button:not(:disabled)'); if(f) f.focus({preventScroll:true});
}
function lock(){
  if(choice===null||!st.cur.route) return; const c=st.cur, inc=income(c), keep=inc-MONEY.phone-choice; if(st.saved+keep<0) return;
  st.log.push({week:st.week,base:c.base,tips:c.tips,chal:c.chal,dog:c.dog||0,phone:MONEY.phone,fun:choice,saved:keep}); st.saved+=keep; st.week++; st.cur=newWeek(); st.stage=st.saved>=GOAL?'goal':'week'; choice=null; save();
  let msg; if(st.stage==='goal') msg='You did it. You have enough!'; else if(keep<=0) msg='You didn’t save anything this week. At this pace, you’ll never reach your goal. What could you change?'; else { const n=Math.ceil((GOAL-st.saved)/keep); msg='Keep this up and you’ll reach your goal in '+plural(n,'more week').replace('more weeks','more weeks')+'.'; }
  screen('End of week '+(st.week-1),keep>0?'You saved '+$$(keep):keep<0?'You used '+$$(-keep)+' of your savings':'Nothing saved',[jar(st.saved),msg],[[st.stage==='goal'?'Go to the skate shop':'Start week '+st.week,go]]);
}

/* ---------------- reaching the goal ---------------- */
function goal(){
  const B=st.bought, buy=(k,cost)=>()=>{ if(B[k]||st.saved<cost) return; B[k]=true; st.saved-=cost; if(B.board&&B.entry) st.stage='done'; save(); GAME.blip('chime'); go(); };
  const list=slip([['New board',B.board?'Bought':$$(MONEY.board)],['Contest entry',B.entry?'Paid':$$(MONEY.entry)],['Money you have',$$(st.saved),'tot']]), b=[];
  if(!B.board) b.push(['Buy the board',buy('board',MONEY.board)]); if(!B.entry) b.push(['Pay the entry fee',buy('entry',MONEY.entry),b.length>0]);
  screen('Chapter 1','You made it',[B.board?'The new board feels great. One thing left.':B.entry?'You’re in the contest. Now you need a board to ride.':'You saved up enough for both things on your list.',list],b);
}
/* How many weeks it would have taken with a different fun choice every week (same pay). */
CAREER.whatIf=function(log,fun){ let s=0; for(let i=0;i<200;i++){ const w=log[Math.min(i,log.length-1)], inc=i<log.length?income(w):w.base+w.tips; s+=inc-MONEY.phone-fun; if(s>=GOAL) return i+1; } return Infinity; };
function review(){
  const L=st.log, sum=k=>L.reduce((a,w)=>a+(w[k]||0),0), earned=sum('base')+sum('tips')+sum('chal')+sum('dog'), fun=sum('fun'), phone=sum('phone'), n=L.length;
  const bars=el('div','bars'); for(const [t,v,c] of [['Your goal',GOAL,'a'],['Phone',phone,'b'],['Snacks and fun',fun,'c'],['Left over',st.saved,'d']]){ if(!v) continue; const r=el('div','bar'); r.append(el('span',null,t)); const o=el('div','bar-o'), i=el('i',c); i.style.width=v/earned*100+'%'; o.append(i); r.append(o,el('b',null,$$(v))); bars.append(r); }
  const cheap=CAREER.whatIf(L,MONEY.fun[0].cost), tip=cheap<n?'If you had picked the '+$$(MONEY.fun[0].cost)+' choice every week, it would have taken '+plural(cheap,'week')+' instead of '+n+'. Was the fun worth it? That’s up to you.':'You kept your spending low, so you couldn’t have done it much faster.';
  screen('Chapter 1 complete','Where your money went',['It took you '+plural(n,'week')+' and you earned '+$$(earned)+'.',bars,tip,'Next stop: the contest at Delaney. Chapter 2 is coming soon.'],
    [['Main menu',GAME.toHome],['Skate the cul-de-sac',skate,true],['Start career over',restart,true]]);
}
function restart(){ screen('Career','Start over?','This erases your career money and progress. Your skater stays the same.',[['Keep my progress',go],['Erase and start over',()=>{ st=fresh(); save(); intro(); },true]]); }

/* ---------------- playing: challenges and the route ---------------- */
function skate(){
  GAME.loadLevel('culdesac'); GAME.startGame('free'); playing='skate';
  for(const k in st.paid) GAME.goalsDone[k]=true; GAME.renderGoals();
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
HOOK.goalNote=id=>playing==='skate'?(st.paid[id]?' · paid':' · '+$$(MONEY.challenge)):'';
HOOK.goal=id=>{ if(playing!=='skate'||st.stage==='done'||st.paid[id]) return; st.paid[id]=true; st.cur.chal+=MONEY.challenge; save(); setTimeout(()=>GAME.toast('Challenge paid: +'+$$(MONEY.challenge)),900); };
HOOK.lessonsDone=()=>{ if(playing==='skate'&&st.stage==='lessons'){ st.stage='offer'; save(); offer(); } };
HOOK.leave=()=>{ if(!playing) return false; const r=playing; GAME.loadLevel('culdesac'); go(); return !!r; };
HOOK.back=()=>{ if($('career').hidden) return false; if(st.stage==='week'&&at!=='hub') hub(); else GAME.toHome(); return true; };
HOOK.start=()=>{ playing=null; document.body.classList.remove('route'); $('job').hidden=true; $('throwHint').hidden=true; $('grindBtn').textContent='Grind'; };
HOOK.inCareer=()=>playing;
/* the dog walk (sidequest.js): can it pay right now? */
CAREER.dog=()=>playing!=='skate'?'fun':st.stage==='week'?(st.cur.walked?'done':'pay'):st.stage==='lessons'||st.stage==='offer'?'later':'fun';
CAREER.met=()=>{ if(playing==='skate'&&!st.met){ st.met=true; save(); } };
CAREER.payDog=h=>{ const p=MONEY.dog.base+h*MONEY.dog.heart; st.cur.walked=true; st.cur.dog=p; save(); return p; };
HOOK.restart=()=>{ if(playing==='route'){ route(); return true; } if(playing==='skate'){ skate(); return true; } return false; };
})();
