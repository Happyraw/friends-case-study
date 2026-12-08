'use strict';
const memoryCases={
 knee:'路由 → 兴趣与当前状态、计划\n相关旧值 → 经常跑步\n增量建议 → 跑步暂缓；考虑游泳，尚未开始\n原文 → 保留，不覆盖',
 swam:'路由 → 体验记录、计划状态\n相关旧值 → 想试游泳\n增量建议 → 记下第一次尝试；不能因此推断她会长期游泳\n原文 → 保留日期表述，不猜日历时间',
 unknown:'路由 → 居住信息\n相关旧值 → 原档案地址不变\n增量建议 → 转述与本人事实分开，未确认不更新\n原文 → 保留，等待下一条有来源的记录'
};
const oodaCases={
 support:'观察 → 三条独立记录分别表达喜欢桃酥\n判断 → 共同体验可能让认识更自然；也可能只是口味重合\n决定 → 想法可展示\n可选下一步 → 先问一人想不想参加盲尝，不自动建群',
 counter:'观察 → 其中一人只是代买，原线索不支持本人爱好\n判断 → “三人都喜欢”不成立\n决定 → 撤回三人猜想；不强凑第三人\n行动 → 可不行动',
 withdraw:'观察 → 一条记录已撤回授权\n判断 → 该来源和依赖它的猜想不能再显示\n决定 → 不展示当前猜想\n行动 → 不引用、不外发',
 noaction:'观察 → 有人明确不想认识新人\n判断 → 共同爱好不等于有意愿参加\n决定 → 不把此人纳入这次机会\n行动 → 不分享其姓名或原句'
};
const stockCases={
 partial:'第一次回执 → 3 张中已有 2 张有效\n显示 → 保留 2 张，不清空\n重试 → 只请求缺的 1 张（本例再用 1 次）\n状态 → 新结果到达后核验版本',
 late:'第一次回执 → 任务版本落后于当前记录\n显示 → 不采用迟到结果\n重试 → 不自动循环；重新检查当前状态与预算\n状态 → 保留仍然有效的库存',
 limit:'第一次回执 → 只有部分结果可用\n显示 → 保留仍有效的卡，说明缺口\n重试 → 0 次，不加预算\n状态 → 允许用户继续浏览',
 warm:'显示 → 直接用已有的有效卡\n请求 → 本例 0 次\n状态 → 浏览不消耗库存，也不算真实联系'
};
const sampler=(seed)=>()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
function digest(value){
 let h=2166136261;
 for(const c of value)h=Math.imul(h^c.codePointAt(0),16777619);
 return h>>>0;
}
function rotationSlots(people,history,scope){
 const unique=new Map(people.map(row=>[row.id,row]));
 const ordered=[...unique.values()].sort((a,b)=>{
  const age=(history.get(a.id)?.day||'').localeCompare(history.get(b.id)?.day||'');
  return age || digest(scope+'\n'+a.id)-digest(scope+'\n'+b.id) || (a.id<b.id?-1:1);
 });
 const position=new Map(ordered.map((v,i)=>[v.id,i]));
 const finite=ordered.filter(row=>row.chance && history.get(row.id)?.chance!==row.chance.key);
 finite.sort((a,b)=>(b.chance.urgent?1:0)-(a.chance.urgent?1:0)||a.chance.due.localeCompare(b.chance.due)||position.get(a.id)-position.get(b.id));
 const slots=[],seen=new Set();let cursor=0,opener=0;
 const pick=(row,chance)=>{if(row&&!seen.has(row.id)){seen.add(row.id);slots.push({id:row.id,chance});return true;}return false;};
 const rotate=()=>{while(cursor<ordered.length&&!pick(ordered[cursor++],'')){}};
 for(let group=0;group<3&&seen.size<unique.size;group++){
  rotate();rotate();
  while(opener<finite.length&&seen.has(finite[opener].id))opener++;
  const choice=finite[opener++];if(!pick(choice,choice?.chance.key))rotate();
 }
 return slots;
}
function run(count,days,visibleGroups,density,fair){
 const seen=Array(count).fill(0),recent=Array(count).fill(0),random=sampler(21821),events=new Map();
 let maxGap=0; const ids=seen.map((_,i)=>i);
 for(let day=1;day<=days;day++){
  let remaining=ids.slice(),planned=[];
  const take=id=>{planned.push(id);remaining=remaining.filter(x=>x!==id);};
  if(fair){
   const stamp=String(day).padStart(4,'0');
   const people=ids.map(i=>({id:String(i),chance:density&&(i+day)%density===0?{key:'case-'+day+'-'+i,urgent:false,due:stamp}:null}));
   const slots=rotationSlots(people,events,'portfolio-fixture');
   planned=slots.map(row=>Number(row.id));
   for(const row of slots.slice(0,visibleGroups*3))events.set(row.id,{day:stamp,chance:row.chance||events.get(row.id)?.chance});
  }else{
   while(remaining.length&&planned.length<9){
    const w=remaining.map(i=>(density&&i%density===0?2:1)*(recent[i]&&day-recent[i]<=3?.55:1));
    let x=random()*w.reduce((a,b)=>a+b,0),k=0;
    while(k<w.length-1&&x>=w[k])x-=w[k++];
    take(remaining[k]);
   }
  }
  for(const i of planned.slice(0,visibleGroups*3)){maxGap=Math.max(maxGap,day-seen[i]);seen[i]=day;recent[i]=day;}
 }
 return {coverage:seen.filter(Boolean).length,worst:Math.max(maxGap,...seen.map(d=>days-d))};
}
if(typeof module==='object')module.exports={run,rotationSlots};
if(typeof document!=='undefined'){
 const get=id=>document.getElementById(id);
 for(const [input,out,data] of [['memory-scenario','memory-out',memoryCases],['ooda-scenario','ooda-out',oodaCases],['stock-scenario','stock-out',stockCases]]) {
   const update=()=>{get(out).textContent=data[get(input).value];};get(input).addEventListener('change',update);update();
 }
 const ctx=()=>{
  const note=get('has-note').checked,shared=get('has-shared').checked,brief=get('style-brief').value,bright=get('style-bright').value;
  const hello=bright==='bright'?'欸！':'嗨，';
  const line=shared?'上次一起看日落，我想起那天天色很好。':note?'最近还在拍照吗？':'最近怎么样？';
  const extended=brief==='short'?'':' 有空的话，想听听你最近在忙什么。';
  get('context-out').textContent='材料 → '+([note?'兴趣：喜欢摄影':null,shared?'共同经历：一起看过日落':null].filter(Boolean).join('；')||'没有可引用的材料')+'\n输入组成 → 当前场景 + 可用来源 + 口吻约束\n预设开场 → '+hello+line+extended;
 };
 ['has-note','has-shared','style-brief','style-bright'].forEach(i=>get(i).addEventListener('change',ctx));ctx();
 const clamp=(id,low,high,fallback)=>Math.max(low,Math.min(high,Math.trunc(Number(get(id).value))||fallback));
 const rotation=()=>{
   const n=clamp('people',9,500,100),d=clamp('days',1,100,17),g=Number(get('groups').value),o=Number(get('density').value);
   const out=get('rotation-out');out.replaceChildren();
   for(const [label,kind] of [['优先公平轮换',true],['历史加权思路简化对照',false]]){
    const result=run(n,d,g,o,kind);
    const card=document.createElement('div'), title=document.createElement('strong'),meter=document.createElement('meter');
    card.className='measure';title.textContent=label+'：'+result.coverage+'/'+n+' 人已展示，最长间隔 '+result.worst+' 天';meter.min=0;meter.max=n;meter.value=result.coverage;meter.setAttribute('aria-label',label+'覆盖人数');card.append(title,meter);out.append(card);
   }
 };
 ['people','days','groups','density'].forEach(i=>get(i).addEventListener('input',rotation));rotation();
 function showDeepLink(){const el=document.getElementById(location.hash.slice(1));if(el?.tagName==='DETAILS')el.open=true;}
 window.addEventListener('hashchange',showDeepLink);showDeepLink();
}
