import {bodyBox, overlap, clamp, moveBody, solids} from './geometry.mjs';
export const ENEMY_TYPES = Object.freeze({
  bell:{hp:2,weakAt:1,w:30,h:32,speed:46,notice:190,reach:280,windup:.72,active:.24,recover:.9,track:'chime'},
  lancer:{hp:4,weakAt:1,w:24,h:48,speed:54,notice:220,reach:148,windup:.56,active:.18,recover:.78,track:'thrust'},
  zombie:{hp:3,weakAt:1,w:24,h:40,speed:30,notice:140,reach:33,windup:.48,active:.18,recover:.7},
  bear:{hp:6,weakAt:2,w:46,h:55,speed:42,notice:200,reach:82,windup:.65,active:.25,recover:.9},
  ghost:{hp:3,weakAt:1,w:30,h:35,speed:40,notice:260,reach:200,windup:.7,active:.48,recover:1.1},
  spider:{hp:3,weakAt:1,w:28,h:28,speed:28,notice:290,reach:250,windup:.6,active:.15,recover:1.2},
  'masked-mutant-boss':{hp:24,weakAt:6,w:48,h:78,speed:76,notice:1000,reach:110,windup:.8,active:.3,recover:.85},
});
export const enemyBox = e => bodyBox(e,ENEMY_TYPES[e.type]);
export const isWeak = e => e.alive&&e.hp<=ENEMY_TYPES[e.type].weakAt;
export function createEnemy(spec,level) {
  const e={...structuredClone(spec),homeX:spec.x,homeY:spec.y,hp:ENEMY_TYPES[spec.type].hp,
    maxHp:ENEMY_TYPES[spec.type].hp,alive:true,state:'patrol',timer:0,stun:0,hitSwing:-1,
    pose:spec.type==='ghost'?'hover':spec.type==='spider'?'wall-idle':'idle',
    active:spec.type!=='masked-mutant-boss',pattern:0,vx:0,vy:0,fired:false,defeatTime:0,turnWait:.4,weak:false,
    climbDirection:spec.face,stateDuration:0,attackTrack:null,recoveryVisualStart:0,animationTime:0};
  if(e.type==='spider'&&level){
    const wall=level.walls.find(w=>w.id===e.wallId);
    e.face=e.x<wall.x+wall.w/2?-1:1;
    // Source attachment: root x32, wall plane x10. Keep body size unchanged.
    e.x=(e.face<0?wall.x:wall.x+wall.w)+e.face*22;
  }
  return e;
}
function enter(e,state,duration) {e.state=state;e.timer=duration;e.stateDuration=duration;e.recoveryVisualStart=0;e.fired=false;}
function facePlayer(e,p) {e.face=Math.sign(p.x-e.x)||e.face;}
// Keep a small air gap at masonry; interrupted dives may begin off their home.
function fly(e,level,dx,dy) {
  const t=ENEMY_TYPES.ghost,body={x:e.x,y:e.y+4};
  const hit=moveBody(body,{w:t.w+8,h:t.h+8},level,dx,dy);
  e.x=body.x;e.y=body.y-4;return hit;
}
export function enemyAttackBox(e) {
  const t=ENEMY_TYPES[e.type];
  if(e.type==='bell')return e.column;
  if(e.type==='lancer')return {x:e.face>0?e.x:e.x-t.reach,y:e.y-31,w:t.reach,h:22};
  return {x:e.face>0?e.x-4:e.x-t.reach,y:e.y-t.h,w:t.reach+4,h:t.h-4};
}
function patrol(e,level,dt) {
  const t=ENEMY_TYPES[e.type];
  if(e.type==='spider') {
    e.y+=e.climbDirection*t.speed*dt;
    if(e.y<=e.patrol.min||e.y>=e.patrol.max){e.y=clamp(e.y,e.patrol.min,e.patrol.max);e.climbDirection*=-1;}
    e.pose='climb';return;
  }
  const min=e.arena?e.arena.x+t.w/2:e.patrol.min, max=e.arena?e.arena.x+e.arena.w-t.w/2:e.patrol.max;
  if(e.x<=min||e.x>=max)e.face=e.x<=min?1:-1;
  if(e.type==='bell') {
    e.x=clamp(e.x+e.face*t.speed*dt,min,max);e.y=e.homeY+Math.sin(e.phase)*5;e.pose='walk';return;
  }
  if(e.type==='ghost') {
    e.x=clamp(e.x+e.face*t.speed*dt,min,max);e.y=e.homeY+Math.sin(e.phase)*9;e.pose='hover';return;
  }
  // Turn at ledges or physical walls, not only author patrol limits.
  const ahead=e.x+e.face*(t.w/2+4);
  const support=[...level.surfaces,...level.walls].some(s=>ahead>=s.x&&ahead<=s.x+s.w&&Math.abs(e.y-s.y)<3);
  if(!support)e.face*=-1;
  e.vy=Math.min(720,e.vy+1900*dt);
  const hit=moveBody(e,t,level,e.face*t.speed*dt,e.vy*dt);
  if(hit.hitX)e.face*=-1;if(hit.hitY)e.vy=0;
  e.x=clamp(e.x,min,max);e.pose=e.type==='masked-mutant-boss'?'move':'walk';
}
export function updateEnemy(e,g,dt) {
  e.animationTime+=dt;
  if(!e.alive){e.defeatTime+=dt;e.pose='defeat';return;}
  if(!e.active)return;
  e.weak=isWeak(e);
  e.phase=(e.phase||0)+dt*2;e.timer=Math.max(0,e.timer-dt);e.stun=Math.max(0,e.stun-dt);
  if(e.stun){
    if(e.recoil){
      const x=clamp(e.x+e.recoil*dt,e.patrol.min,e.patrol.max);
      moveBody(e,ENEMY_TYPES[e.type],g.level,x-e.x,0);
      e.recoil*=Math.exp(-12*dt);
    }
    e.pose='hurt';return;
  }
  e.recoil=0;
  const p=g.p,t=ENEMY_TYPES[e.type],distance=Math.hypot(p.x-e.x,p.y-e.y);
  const boss=e.type==='masked-mutant-boss';
  if(e.state==='patrol'||e.state==='approach') {
    const verticalOK=e.type==='bell'?p.y>=e.y-30&&p.y<=e.y+t.reach:e.type==='ghost'||e.type==='spider'||Math.abs(p.y-e.y)<60;
    const trigger=e.type==='bell'?85:e.type==='zombie'||e.type==='bear'||e.type==='lancer'?t.reach+18:t.notice;
    const noticed=distance<t.notice&&verticalOK;
    const facing=Math.sign(p.x-e.x)===e.face;
    if(noticed&&!facing&&e.type!=='spider'){e.turnWait-=dt;if(e.turnWait<=0){facePlayer(e,p);e.turnWait=.45;}}
    else e.turnWait=.45;
    e.state=noticed?'approach':'patrol';
    if((e.type==='bell'?Math.abs(p.x-e.x):distance)<trigger&&verticalOK&&(facing||e.type==='bell'||e.type==='ghost'||e.type==='spider')) {
      if(e.type==='ghost')facePlayer(e,p);
      e.attackTrack=t.track??(boss?(e.pattern%2?'burst':'slash')+(e.hp<=e.maxHp/2?'-enraged':''):e.type==='ghost'?'dive':e.type==='spider'?'venom':'melee');
      commitAttack(e,g.level,p,dt);enter(e,'windup',boss&&e.hp<=e.maxHp/2?.58:t.windup);
      if(boss||e.type==='spider')g.events.push(boss?'boss-windup':'spider-windup');
      e.pose=t.track?'windup':boss?'windup':e.type==='bear'?'slash-windup':e.type==='ghost'?'dive-windup':e.type==='spider'?'venom-windup':'attack';
    }else if(!noticed||facing)patrol(e,g.level,dt);
    else e.pose=e.type==='ghost'?'hover':e.type==='spider'?'wall-idle':'idle';
  } else if(e.state==='windup') {
    e.pose=t.track?'windup':boss?'windup':e.type==='bear'?'slash-windup':e.type==='ghost'?'dive-windup':e.type==='spider'?'venom-windup':'attack';
    if(!e.timer) {
      enter(e,'attack',boss&&e.pattern%2===1?.42:t.active);
      if(e.type!=='spider')g.events.push(e.type==='ghost'?'ghost-dive':e.type==='bear'?'bear-slash':'sword');
    }
  } else if(e.state==='attack') {
    if(e.type==='spider') {
      e.pose='spit';
      if(!e.fired){e.fired=true;const x=e.x+e.face*16,y=e.y-23;g.projectiles.push({owner:'enemy',kind:'venom',x,y,origin:{x,y},age:0,vx:e.vx*.55,vy:e.vy*.55,life:2.5});g.events.push('venom');}
    } else if(e.type==='ghost') {
      e.pose='dive';const hit=fly(e,g.level,e.vx*dt,e.vy*dt);
      if(overlap(enemyBox(e),p.box))g.damagePlayer(1,e.x);
      if(hit.hitX||hit.hitY){enter(e,'recover',t.recover);e.pattern++;return;}
    } else {
      e.pose=t.track?'active':boss?(e.pattern%2?'burst':'slash'):e.type==='bear'?'slash':'attack';
      if(boss&&e.pattern%2) {
        rush(e,g.level,dt);
      }
      if(overlap(enemyAttackBox(e),p.box))g.damagePlayer(1,e.x);
    }
    if(!e.timer){enter(e,'recover',t.recover);e.pattern++;if(boss)e.interrupted=false;}
  } else {
    e.pose=t.track?'recovery':e.type==='ghost'?'hover':e.type==='spider'?'wall-idle':'idle';
    if(e.type==='ghost')fly(e,g.level,(e.homeX-e.x)*Math.min(1,dt*3),(e.homeY-e.y)*Math.min(1,dt*3));
    if(!e.timer){enter(e,'patrol',0);e.turnWait=.45;}
  }
}

function rush(e,level,dt) {
  const t=ENEMY_TYPES[e.type];
  moveBody(e,t,level,e.face*330*dt,0);
  e.x=clamp(e.x,e.arena.x+t.w/2,e.arena.x+e.arena.w-t.w/2);
}

// Lock aim once. Sample moving attacks with the same sweeps and stopping
// conditions as the live body, keeping the preview independent of later input.
function commitAttack(e,level,p,dt) {
  const t=ENEMY_TYPES[e.type],spit=e.type==='spider',dive=e.type==='ghost';
  const burst=e.attackTrack.startsWith('burst');
  if(e.type==='bell'){
    const x=e.x-23,y=e.y,w=46;
    let h=t.reach;
    for(const s of solids(level))if(s.x<x+w&&s.x+s.w>x&&s.y>=y)h=Math.min(h,s.y-y);
    e.column={x,y,w,h};
  }
  if(!spit&&!dive&&!burst){e.warning=[enemyAttackBox(e)];return;}
  const b={...e};
  if(spit){b.x+=e.face*16;b.y-=23;}
  const dx=p.x-b.x,dy=p.y-(spit?21:0)-b.y,len=Math.hypot(dx,dy)||1;
  e.vx=dx/len*380;e.vy=dy/len*380;
  const path=[],duration=burst?.42:spit?2.5:t.active;
  const blocks=spit?solids(level):null;
  for(let left=duration;left>0;left-=dt){
    if(spit){
      const x=b.x,y=b.y;
      b.x+=e.vx*.55*dt;b.y+=e.vy*.55*dt;
      const sweep={x:Math.min(x,b.x)-3,y:Math.min(y,b.y)-3,w:Math.abs(b.x-x)+6,h:Math.abs(b.y-y)+6};
      if(blocks.some(s=>overlap(sweep,s)))break;
      path.push(sweep);
    }else if(dive){
      const hit=fly(b,level,e.vx*dt,e.vy*dt);
      path.push(enemyBox(b));
      if(hit.hitX||hit.hitY)break;
    }else{
      rush(b,level,dt);
      path.push(enemyAttackBox(b));
    }
  }
  e.warning=path;
}
