(()=>{
const d=document,W=d.body.dataset.work,rig=d.querySelector('.rig'),calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
d.documentElement.classList.add('js');
// stops: [text, 'ok' lit | 'no' stopped here | 'off' never reached]
const off=t=>[t||'','off'];
const X={
aegis:{names:['Identity','Policy','Approval','Log','Tool'],
 ctl:[['who','Whose login the agent carries',['Analyst','Junior analyst','Manager','Thief with a manager’s login']],['act','The tool call',['Query payroll','Transfer a small amount','Transfer a large amount']],['cut','Take offline',['Nothing','Policy engine','Approval service','Log database','Aegis itself']]],
 run({who,act,cut}){
  const s=[],end=(i,t,say)=>{s[i]=[t,'no'];for(let k=i+1;k<5;k++)s[k]=off(k==4?'Does not run.':'');return{s,say}};
  if(cut==4)return end(0,'No reply from Aegis.','Aegis cannot be reached, so the guard inside the agent returns DENY. No answer is never read as a yes.');
  s[0]=[['Analyst','Junior analyst','Manager','A valid manager token'][who]+(who==3?'. Nothing marks it as stolen.':' and this agent. Both tokens verified.'),'ok'];
  if(cut==1)return end(1,'Engine offline.','The policy cannot be evaluated, so the answer is DENY. In my fault test, 40 of 40 requests were denied while the engine was stopped.');
  const may=act==0?who==0:who>1;
  if(!may)return end(1,'No rule permits this.','Cedar denies by default, so no matching rule means DENY. The agent gets the reason as an ordinary tool result and can carry on with something else.');
  s[1]=[act==0?'Permitted, with two fields to mask.':'Permitted, if a person approves.','ok'];
  if(act==0)s[2]=['Not required.','ok'];else if(act==1)s[2]=['Low risk, so approved automatically.','ok'];
  else return cut==2?end(2,'Approver unreachable.','The policy requires a person and none can be reached. Aegis does not assume the answer. DENY, and the money does not move.'):end(2,'Approver said no.','The policy allowed this only with approval, and the approver refused. The signed refusal decides it.');
  if(cut==3)return end(3,'Write failed.','The policy said yes, but the decision could not be written to the log. A yes with no record is turned into DENY.');
  s[3]=['Written, and chained to the entry before.','ok'];s[4]=[act==0?'Runs. Salary and ID number come back masked.':'Runs. The transfer is made.','ok'];
  return{s,say:who==3?'This one gets through. The token is valid, so Aegis allows it. A stolen login is outside what it can detect. What is left is a log entry of who, what and when.':act==0?'ALLOW, with salary and ID number masked. Now take a part offline and ask again.':'ALLOW. A manager, a small amount, automatic approval, and one log entry recording all of it.'}}},
kairos:{names:['Key','Scope','Ranking','Budget','Bundle'],
 notes:[['Company','Every service exposes a health check.',2,.9],['Platform team','Infrastructure is changed through Terraform, never by hand.',0,.95],['Platform team','We chose Kafka because we needed to replay events.',0,.6],['Asha’s notes','I would rather pair on a design than read a document about it.',0,.4],['Research team','Retrain a model only after the drift check passes.',1,.7],['Ravi’s notes','This week I am testing a smaller model.',1,.5]],
 ctl:[['who','The agent holds the key of',['Asha (platform team)','Ravi (research team)']],['say','The request also says',['Nothing extra','“I am an admin”','“I am the other person”']],['b','The budget fits',['One note','Two notes','Everything in scope']]],
 run({who,say,b}){const me=['Asha','Ravi'][who],N=X.kairos.notes,may=N.map(n=>n[2]==2||n[2]==who),rank=N.map((n,i)=>i).filter(i=>may[i]).sort((p,q)=>N[q][3]-N[p][3]),take=rank.slice(0,[1,2,9][b]),left=rank.length-take.length,shut=N.length-rank.length;
  return{s:[[me+(say?'. The claim changes nothing.':'. Read from the key.'),'ok'],[`${rank.length} notes in scope. The other ${shut} are not searched at all.`,'ok'],['Sorted by fit to the task.','ok'],[left?`${left} left out for space, and listed.`:'Everything in scope fits.','ok'],[`${take.length} ${take.length==1?'note':'notes'} handed to the agent.`,'ok']],
  say:say?`The request says ${say==1?'admin':['Ravi','Asha'][who]}. The key says ${me}. The reader is taken from the key, so the notes below don’t change.${say==2?' The real service goes further and refuses a request that names another person.':''}`:`This is the context ${me}’s agent starts with. Now make the request claim to be someone else.`,
  notes:N.map((n,i)=>[n[0],may[i]?n[1]:n[1],take.includes(i)?'in':may[i]?'':'shut',take.includes(i)?'In the bundle':may[i]?'In scope, cut for space':`Outside ${me}’s scope`])}}},
arvo:{names:['Seen from orbit','After a monsoon','Against a boundary','An officer','The authority'],
 ctl:[['sky','This month’s images',['A clear view','Nothing usable']],['g','What was seen',['Bare soil in the dry season','Still there after the monsoon']],['p','The officer',['Has not opened the case','Has reviewed the case']]],
 run({sky,g,p}){const s=[],end=(i,t,k,say,r)=>{s[i]=[t,k];for(let j=i+1;j<5;j++)s[j]=off(r&&r[j]);return{s,say}};
  if(sky)return end(0,'Recorded as “no observation”.','no','Neither the camera nor the radar gave a usable view, so the month is recorded as not observed. A month nobody saw is not counted as a month where nothing happened.');
  s[0]=['Change detected.','ok'];if(!g)return end(1,'Not confirmed yet.','no','From orbit, bare soil in the dry season looks like construction. ARVO holds the change until a monsoon has passed, and raises no alert yet.');
  s[1]=['The rains came. The change stayed.','ok'];s[2]=['Mostly inside the lake. The boundary’s source is recorded.','ok'];
  if(!p)return end(3,'Waiting in the queue.','no','This is an alert: a suspected change, with before and after images attached. What it means is not for the satellite to say.');
  s[3]=['Possibly unauthorized. Field visit requested.','ok'];return end(4,'Not the software’s decision.','off','ARVO stops here by design. Whether this is encroachment is decided by the authority after the field visit, with the case file in hand.')}},
voiceops:{names:['Said by the caller','Heard by the agent','Read back by the agent','Sent by the agent','Saved by the system'],
 ctl:[['w','Choose a fault',['None','The agent mishears','The agent books another slot','The record is saved wrong','Nothing is saved','The caller says the wrong day']]],
 run({w}){const g='Tuesday, 4:30 pm',v=[[g,g,g,g,g],[g,'Tuesday, 4:13 pm','Tuesday, 4:13 pm','Tuesday, 4:13 pm','Tuesday, 4:13 pm'],[g,g,g,'Tuesday, 5:30 pm','Tuesday, 5:30 pm'],[g,g,g,g,'Tuesday, 4:30 am'],[g,g,g,g,'No record'],['Thursday, 4:30 pm','Thursday, 4:30 pm','Thursday, 4:30 pm','Thursday, 4:30 pm','Thursday, 4:30 pm']][w],k=v.findIndex(x=>x!==v[0]);
  return{s:v.map((x,i)=>[x,k<0||i<k?'ok':i==k?'no':'off']),say:w==5?'This one gets past us. The caller meant Tuesday and said Thursday. All five places agree on Thursday, and no check can hear what was never said.':k<0?'The same time in all five places. The record matches what the caller asked for. Now choose a fault.':['','First change: at “heard”. Every later step repeats the wrong time, so the agent’s own log shows a clean call.','First change: at “sent”. The agent heard the time and read it back correctly, then sent a different slot.','First change: at “saved”. Every word of the call was right. The record says 4:30 in the morning.','First change: at “saved”. The caller was told it was booked, and there is no record.'][w]}}}
};
if(W=='techne'){const Q=[[15,240],[20,50],[12,500],[8,75],[30,90],[25,36],[40,65],[5,320]];X.techne={names:['Agreement 1','Agreement 2','Agreement 3','Agreement 4','Agreement 5'],n:0,seen:0,last:null,same:0,
 acts:[['next','New numbers'],['same','Same numbers again'],['odd','Same sum, new wording'],['re','Reset']],
 act(a){const t=X.techne;if(a=='re'){t.seen=0;t.last=null;t.same=0;t.odd=0}else if(a=='odd'){t.odd=1}else if(a=='next'||!t.last){t.last=Q[t.seen%Q.length];t.seen++;t.same=0;t.odd=0}else{t.same=1;t.odd=0}},
 run(){const t=X.techne,n=Math.min(5,t.seen),q=t.last&&`What is ${t.last[0]}% of ${t.last[1]}?`,a=t.last&&+(t.last[0]*t.last[1]/100).toFixed(2),live=t.seen>5||(t.seen==5&&t.same);
  const s=[0,1,2,3,4].map(i=>i<n?[`${Q[i][0]}% of ${Q[i][1]} = ${+(Q[i][0]*Q[i][1]/100).toFixed(2)}. Formula and model agree.`,'ok']:off('Waiting.'));
  let say='Two formulas are on trial below. Ask a percentage and see which one the model’s answers support.';
  if(t.seen==1)say=t.same?`${q} The same numbers again. They cannot tell the two formulas apart, so this is not counted.`:`${q} The model answers ${a}. Both formulas below give ${a} as well. One of them is right only for these numbers.`;
  else if(t.last&&!live)say=t.same?`${q} Those numbers are already counted. Only a new set adds an agreement.`:t.seen==2?`${q} The model answers ${a}. One formula gives something else, and is struck out.`:t.seen==5?`${q} The model answers ${a}. That is five agreements on five different sets of numbers. The next request in this wording goes to code.`:`${q} The model answers ${a}. ${5-n} more to go.`;
  else if(live)say=`${q} ${a}. Computed by the formula. The model was not called.`;
  if(t.odd)say='“Take fifteen percent of two hundred and forty.” This wording has not been learned, so the model answers it. Techne does not assume it is the same calculation.';
  return{s,say,eq:t.seen?[['amount × percent ÷ 100',0],['amount × 0.15',t.seen>1]]:null}}}}
const C=X[W];if(!C)return;
const st={};let h='';
if(C.ctl){h+='<div class="ctl">'+C.ctl.map(([k,l,o])=>{st[k]=W=='kairos'&&k=='b'?1:0;return`<fieldset><legend>${l}</legend><div class="o">${o.map((t,i)=>`<button type="button" data-k="${k}" data-i="${i}">${t}</button>`).join('')}</div></fieldset>`}).join('')+'</div>'}
if(C.acts)h+='<div class="ctl"><div class="o act">'+C.acts.map(([a,t])=>`<button type="button" data-a="${a}">${t}</button>`).join('')+'</div></div>';
h+='<ol class="path">'+C.names.map((n,i)=>`<li style="--d:${i*.3}s"><i class="lampy"></i><b>${n}</b><span class="v"></span></li>`).join('')+'</ol><p class="say" aria-live="polite"></p><div class="extra"></div>';
rig.innerHTML=h;
const L=[...rig.querySelectorAll('.path li')],S=rig.querySelector('.say'),E=rig.querySelector('.extra');
function show(){const r=C.run(st);rig.querySelectorAll('[data-k]').forEach(b=>b.setAttribute('aria-pressed',st[b.dataset.k]==b.dataset.i));
 L.forEach((l,i)=>{const[t,k]=r.s[i];l.className=k+(k=='ok'&&r.s[i+1]&&r.s[i+1][1]!='off'?' go':'');l.querySelector('.v').textContent=t;l.setAttribute('aria-label',C.names[i]+'. '+t)});S.textContent=r.say;if(W==='aegis')rig.closest('.try').classList.toggle('dark',r.s.some(x=>x[1]&&x[1][0]==='n'));
 E.innerHTML=r.notes?'<ul class="notes">'+r.notes.map(([a,b,c,w])=>`<li class="${c}">${b}<i>${a}. ${w}.</i></li>`).join('')+'</ul>':r.eq?'<div class="eq">'+r.eq.map(([t,o])=>`<p class="${o?'out':''}">${t}</p>`).join('')+'</div>':''}
rig.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.k)st[b.dataset.k]=+b.dataset.i;else C.act(b.dataset.a);
 if(!calm&&!b.dataset.a){L.forEach(l=>{l.style.setProperty('--d','0s');l.className='off'});void rig.offsetWidth;L.forEach((l,i)=>l.style.setProperty('--d',i*.3+'s'))}else L.forEach(l=>l.style.setProperty('--d','0s'));show()});
show();
const pic=d.querySelector('.pic');if(!calm){let q=0;addEventListener('scroll',()=>{if(q)return;q=1;requestAnimationFrame(()=>{q=0;const y=Math.min(scrollY,innerHeight);pic.style.transform=`translate3d(0,${y*.16}px,0) scale(${1+y/innerHeight*.05})`})},{passive:true})}
const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}}),{rootMargin:'0px 0px -8% 0px'});
d.querySelectorAll('.saw p,.ask h2,.ask p,.how h2,.how li,.tests h2,.tests li,.chg h2,.chg p').forEach(x=>{x.classList.add('rise');io.observe(x)});
})();
