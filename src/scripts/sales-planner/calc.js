// Pure formulas for /free/commission-calculator. Tested in tests/sales-planner.test.mjs.
// Every plan is a list of straight pieces: commission = b + r × (sales − from). r is a fraction.
export const flatPlan=p=>[{from:0,r:p/100,b:0}];
export function stairPlan(tiers,mode){
  const t=tiers.filter(t=>t.from>=0).sort((a,b)=>a.from-b.from),out=[{from:0,r:0,b:0}];
  for(const {from,rate} of t){
    const p=out.at(-1),r=rate/100,b=mode==='all'?from*r:p.b+p.r*(from-p.from);
    if(p.from===from)out.pop();
    out.push({from,r,b});
  }
  return out;
}
// Sales split by share or percent can land a hair under the step they reach (999,999.9999999999), so a step has a tiny relative tolerance.
export const pieceAt=(plan,x)=>plan.findLast(p=>x>=p.from*(1-1e-12))||plan[0];
export const comm=(plan,x)=>{const p=pieceAt(plan,x);return p.b+p.r*(x-p.from)};
// Sales level after which m·x + s·commission − F never goes below zero again. null = never.
export function staysAbove(plan,s,m,F){
  for(let i=plan.length-1;i>=0;i--){
    const {from,r,b}=plan[i],k=m+s*r,f=m*from+s*b-F,end=plan[i+1]?.from;
    if(end===undefined){if(k<-1e-12||(Math.abs(k)<=1e-12&&f<-1e-6))return null}
    else if(f+k*(end-from)<-1e-6)return end;
    if(f<-1e-6)return+(from-f/k).toFixed(4); // answers are rounded up: a float tail would turn 875,000 into 875,001
  }
  return 0;
}
export function teamCost(plan,sales,fixed,gm){
  const c=sales.map(x=>comm(plan,x)),com=c.reduce((a,b)=>a+b,0),tot=sales.reduce((a,b)=>a+b,0),pay=com+fixed*sales.length;
  return{each:c,com,sales:tot,pay,left:tot*gm/100-pay,even:staysAbove(plan,-1,gm/100,fixed)};
}
// Yearly goal split. Lost customers must be replaced before the company grows at all.
export function salesGoal({cur,grow,lost,hand}){
  const target=cur*(1+grow/100),keep=Math.min(target,cur*(1-lost/100)),fresh=target-keep,old=keep*hand/100;
  return{target,keep,fresh,old,own:keep-old,team:fresh+old};
}
// n sellers hired on day one. Output rises in a straight line over the ramp months, so ramp costs ramp/2 full months.
export const fullMonths=ramp=>12-ramp/2;
export function hirePlan(plan,n,team,{base,oth,gm,ramp}){
  const goal=team/(n*fullMonths(ramp));let c=(12-ramp)*comm(plan,goal);
  for(let m=0;m<ramp;m++)c+=comm(plan,goal*(m+.5)/ramp);
  const com=n*c,fixed=n*12*(base+oth),cost=com+fixed;
  return{n,goal,com,fixed,cost,pct:team?cost/team*100:0,left:team*gm/100-cost,income:base+comm(plan,goal)};
}
export const sellersNeeded=(team,cap,ramp)=>cap>0?Math.max(1,Math.ceil(team/(cap*fullMonths(ramp))-1e-9)):null;
// kind: what the variable pay is based on. case = baht per customer passed on, the rest = % of yearly sales.
export const roleCost=(x,g,cases)=>x.n*12*(x.base+x.oth)+(x.kind==='case'?x.rate*cases*12:x.kind==='none'?0:x.rate/100*{fresh:g.fresh,old:g.old,team:g.team}[x.kind]);
// How many sellers the goal needs, and the first head count whose cost is more than the new sales earn.
// Only new sales count: the company already has the old customers' profit without hiring anyone.
export function hiringAnswer(plan,g,p){
  const need=sellersNeeded(g.team,p.cap,p.ramp),gain=n=>Math.round((g.fresh*p.gm/100-hirePlan(plan,n,g.team,p).cost)*100)/100||0; // to the satang, so an exact tie is not a loss
  if(need===null)return{need,gain,loss:null};
  let loss=need;while(loss<=need+200&&gain(loss)>=0)loss++;
  return{need,gain,loss:loss>need+200?null:loss};
}
