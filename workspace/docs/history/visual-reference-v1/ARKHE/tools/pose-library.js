// Shared rig RIG-001; poses are rendering only, never modify simulation.
export const JOINTS=['pelvis','spine','chest','head',...['L','R'].flatMap(s=>['upperArm','forearm','hand','thigh','shin','foot'].map(n=>n+s))];
export const MOVING_ACTIONS=new Set(['wander','assault','turn','forage','retreat','gait']);
export function poseFor(action,time,id,moving,attackCooldown=0){
 const p={pelvis:{y:.91,x:0},joints:{}};const put=(n,x=0,y=0,z=0)=>p.joints[n]=[x,y,z];const t=time*7+id;
 for(const n of JOINTS)put(n);
 for(const [s,k] of [['L',-1],['R',1]]){
  const stride=moving?Math.sin(t)*k:0;
  put('thigh'+s,.57*stride);put('shin'+s,Math.max(0,-stride)*.7);put('foot'+s,-Math.max(0,-stride)*.3);
  put('upperArm'+s,-.52*stride,0,k*.10);put('forearm'+s,-.16-Math.max(0,stride)*.3);
 }
 p.pelvis.y-=moving?Math.abs(Math.sin(t))*.045:0;put('chest',0,moving?.07*Math.sin(t):0);
 put('head',.025*Math.sin(time*1.6+id));
 if(action==='chicken'||action==='imitate'){
  p.pelvis.y=.78+Math.abs(Math.sin(t*1.5))*.06;put('spine',.28);put('head',-.35+.28*Math.sin(t*2));
  for(const [s,k] of [['L',-1],['R',1]]){put('upperArm'+s,.15,0,k*(.65+.30*Math.sin(t*2)));put('forearm'+s,-1.7,0,-k*.23);put('thigh'+s,-.32+Math.sin(t)*k*.26);put('shin'+s,.60);put('foot'+s,-.28);}
 }else if(action==='talk'&&!moving){
  put('head',.045*Math.sin(t*.6),.04*Math.sin(t*.3),.045);put('upperArmR',-.42+.16*Math.sin(t*.65),0,.20);put('forearmR',-.78+.23*Math.sin(t*.8));put('upperArmL',-.16,0,-.12);put('forearmL',-.35);
 }else if(action==='deliverWood'){
  put('upperArmL',-.48,0,-.12);put('upperArmR',-.48,0,.12);put('forearmL',-1.10);put('forearmR',-1.10);
 }else if((action==='gatherWood'||action==='build')&&!moving){
  p.pelvis.y=.66;put('spine',.36);put('thighL',-.5);put('thighR',-.5);put('shinL',.85);put('shinR',.85);put('upperArmR',-.7+.32*Math.sin(t),0,.15);put('forearmR',-.75);put('upperArmL',-.55,0,-.15);put('forearmL',-.65);
 }else if(action==='laugh'){
  put('spine',.22+.12*Math.sin(t*2));put('head',-.22+.12*Math.sin(t*2));put('upperArmL',-.78,0,-.45);put('forearmL',-1.10);put('upperArmR',-.4,0,.2);put('forearmR',-.65);
 }else if(action==='watch'){
  put('head',.04,.05*Math.sin(t*.5),.20);put('upperArmR',-.38,0,.25);put('forearmR',-1.3);
 }else if(action==='concern'){
  put('head',.15,0,-.12);for(const [s,k] of [['L',-1],['R',1]]){put('upperArm'+s,-.60,0,k*.28);put('forearm'+s,-.72);}
 }else if((action==='forage'||action==='fish')&&!moving){
  p.pelvis.y=.61;put('spine',.42);put('head',-.15);for(const [s,k] of [['L',-1],['R',1]]){put('thigh'+s,-.63);put('shin'+s,1.08);put('foot'+s,-.45);put('upperArm'+s,-.42+.17*Math.sin(t*.8+k),0,k*.16);put('forearm'+s,-.65);}
 }else if(action==='rest'&&moving){
  put('spine',.10);put('head',.14);
 }else if(action==='rest'||action==='down'){
  p.pelvis.y=.20;p.pelvis.x=action==='down'?Math.PI/2:.12;put('thighL',-1.55);put('thighR',-1.55);put('shinL',1.45);put('shinR',1.45);put('spine',-.15);
 }else if(action==='gait'){
  p.pelvis.y=.32+.015*Math.sin(t);p.pelvis.x=.36;put('spine',1.05);put('chest',.18);put('head',-1.05);p.gait=true;
 }else if((action==='turn'||action==='assault')&&attackCooldown>.60&&!moving){
  const swing=Math.sin((1-Math.min(1,attackCooldown))*Math.PI);put('upperArmR',-1.4*swing-.25,0,.25);put('forearmR',-.7);put('chest',0,-.25*swing);
 }
 return p;
}
