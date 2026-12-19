import {VIEW, MAP_NODES, introBlocking} from './scenes.mjs';
import {clamp} from './geometry.mjs';
import {canFinish,COMBO,ACTION_CUE,CHARGE_CUE} from './simulation.mjs';
import {isWeak} from './enemies.mjs';
import {BODY,FEEL} from './player-controller.mjs';
import {enemyVisual} from './enemy-animation.mjs';
// Highest ink above the feet across each sheet. Keep prompts clear of tall poses.
const SPRITE_HEIGHT={zombie:59,bear:89,ghost:47,spider:43,lancer:56,bell:42,'masked-mutant-boss':120};
export function layerOffset(layer,camera,time,width) {
  let x=layer.x-camera.x*layer.factorX+time*layer.driftX;
  if(layer.repeatX)x=((x%width)+width)%width-width;
  const y=layer.y-camera.y*layer.factorY;
  // The retained cloud band belongs above play, even at the ascent's crown.
  return {x:Math.round(x),y:Math.round(layer.asset==='near-clouds'?Math.min(-35,y):y)};
}
export class Renderer {
  constructor(canvas,assets){this.canvas=canvas;this.ctx=canvas.getContext('2d');this.assets=assets;this.clocks=new Map();}
  text(message,x,y,size=12,tone=0) {
    // ASCII atlas, one row per ink. Snap lettering just like the actors.
    const type=this.assets.get('ui','pixel-type'),scale=Math.max(1,Math.floor(size/9));
    const line=message.toUpperCase().replaceAll('’',"'").replaceAll('—','-').replaceAll('·','.').replaceAll('…','...');
    x=Math.round(x);y=Math.round(y)-7*scale;
    for(const char of line){
      const sx=(char.charCodeAt(0)-32)*6;
      this.ctx.drawImage(type.image,sx,8*tone,5,7,x,y,5*scale,7*scale);
      x+=6*scale;
    }
  }
  image(group,id,x,y,time=0,animation='idle',face=1,alpha=1,weak=false,scale) {
    this.assets.draw(this.ctx,group,id,animation,x,y,{time,face,alpha,weak,scale});
  }
  actor(id,asset,pose,x,y,time,face=1,alpha=1,weak=false,progress=null) {
    let clock=this.clocks.get(id);
    if(!clock||clock.pose!==pose||clock.time>time){clock={pose,time};this.clocks.set(id,clock);}
    const animation=this.assets.get('characters',asset,pose).animations[pose];
    const playTime=progress===null?time-clock.time:clamp(progress,0,.999)*(animation.frames.length/animation.fps);
    this.image('characters',asset,x,y,playTime,pose,face,alpha,weak);
  }
  tile(asset,rect,time=0) {
    const c=this.ctx,a=this.assets.get('world',asset);
    c.save();c.beginPath();c.rect(rect.x,rect.y,rect.w,rect.h);c.clip();
    // A tall shaft can extend thousands of pixels beyond the viewport.
    // Keep the pattern aligned to the building even when only its middle shows.
    const cam=this.viewport;
    const start=(edge,view,step)=>edge+Math.max(0,Math.floor((view-edge)/step))*step;
    const x0=cam?start(rect.x,cam.x,a.frameWidth):rect.x;
    const y0=cam?start(rect.y,cam.y,a.frameHeight):rect.y;
    const right=Math.min(rect.x+rect.w,cam?cam.x+VIEW.w:Infinity);
    const bottom=Math.min(rect.y+rect.h,cam?cam.y+VIEW.h:Infinity);
    for(let y=y0;y<bottom;y+=a.frameHeight)for(let x=x0;x<right;x+=a.frameWidth)
      this.image('world',asset,x+a.anchor[0],y+a.anchor[1],time);
    c.restore();
  }
  course(material,shape,time,caps={left:true,right:true}) {
    const {x,y,w,h}=shape;
    this.tile(`pilot-${material}-center`,shape,time);
    if(caps.left)this.tile(`pilot-${material}-left`,{x,y,w:Math.min(16,w/2),h},time);
    // Right cap is anchored to the physical edge, not the last full tile.
    if(caps.right)this.tile(`pilot-${material}-right`,{x:x+Math.max(0,w-16),y,w:Math.min(16,w),h},time);
  }
  terrain(shape,time,neighbors=[]) {
    const {x,y,w,h}=shape;
    if(shape.kind==='oneWay'||['wood-beam','eave'].includes(shape.art)) {
      this.course('beam',{x,y,w,h:Math.min(8,h)},time);return;
    }
    if(shape.art.startsWith('roof-')) {
      const roofs=neighbors.filter(s=>s!==shape&&s.art.startsWith('roof-')&&s.y===y);
      this.course('roof',{x,y,w,h:Math.min(16,h)},time,{
        left:!roofs.some(s=>s.x+s.w===x),right:!roofs.some(s=>s.x===x+w)
      });
      if(h>16)this.tile('pilot-facade-band',{x,y:y+16,w,h:h-16},time);
      return;
    }
    if(!['wall','stone'].includes(shape.art)){this.tile(shape.art,shape,time);return;}
    const stone=shape.art==='stone',c=this.ctx;
    this.tile(stone?'pilot-stone-fill':'pilot-facade-fill',shape,time);
    if(stone) {
      this.tile('pilot-stone-top',{x,y,w,h:Math.min(16,h)},time);
      this.tile('pilot-stone-corner',{x,y,w:Math.min(16,w),h:Math.min(16,h)},time);
    }else {
      // Continuous plaster bays: posts only at building edges, floor bands
      // sparsely spaced, never another roof silhouette along a climb.
      for(let dy=y+112;dy<y+h;dy+=144)
        this.tile('pilot-facade-band',{x,y:dy,w,h:Math.min(16,y+h-dy)},time);
      this.tile('pilot-facade-left',{x,y,w:Math.min(16,w),h},time);
      this.tile('pilot-facade-right',{x:x+Math.max(0,w-16),y,w:Math.min(16,w),h},time);
      // Reuse authored recessed windows only on broad bays, below the roof.
      // They add no collision or false landing edges.
      if(w>=144)for(let row=y+22;row+48<y+h;row+=144)
        for(let column=x+64;column+64<x+w-32;column+=192)
          this.image('world','shoji-window',column,row,time,'idle',1,.86);
    }
    // Recess the material behind combat silhouettes, retaining native detail.
    c.fillStyle='#07132138';c.fillRect(x,y,w,h);
  }
  hazard(h,level) {
    if(!h.art)return;
    const a=this.assets.get('world',h.art),[x,y,right,bottom]=a.opaqueBounds,c=this.ctx;
    // Fit the delivered opaque art to fixed authored hazards, not vice versa.
    c.save();c.imageSmoothingEnabled=false;c.beginPath();c.rect(h.x,h.y,h.w,h.h);c.clip();
    if(h.art==='spikes-side') {
      // The delivered strip points right. Attachment determines the outward face.
      const leftFacing=level.walls.some(w=>Math.abs(w.x-(h.x+h.w))<.01&&h.y<w.y+w.h&&h.y+h.h>w.y);
      const height=Math.max(1,Math.round((bottom-y)*h.w/(right-x)));
      if(leftFacing){c.translate(h.x*2+h.w,0);c.scale(-1,1);}
      for(let dy=h.y;dy<h.y+h.h;dy+=height)c.drawImage(a.image,x,y,right-x,bottom-y,Math.round(h.x),Math.round(dy),Math.round(h.w),height);
    }else {
      const width=Math.max(1,Math.round((right-x)*h.h/(bottom-y)));
      for(let dx=h.x;dx<h.x+h.w;dx+=width)c.drawImage(a.image,x,y,right-x,bottom-y,Math.round(dx),Math.round(h.y),width,Math.round(h.h));
    }
    c.restore();
  }
  panel(id,x,y,lines,time=0) {
    const a=this.assets.get('ui',id),scale=a.scale??1,[l,t,r,b]=a.textSafe,c=this.ctx;
    c.fillStyle='#080f20ed';c.fillRect(Math.round(x+l*scale),Math.round(y+t*scale),Math.round((r-l)*scale),Math.round((b-t)*scale));
    this.image('ui',id,x,y,time);
    lines.forEach((line,n)=>this.text(line,x+l*scale+10,y+t*scale+25+n*24,20));
  }
  draw(d) {
    const c=this.ctx;c.imageSmoothingEnabled=false;c.clearRect(0,0,VIEW.w,VIEW.h);
    if(d.state==='title') {
      this.image('world','home-interior',0,0,d.time);
      this.panel('title-frame',128,64,['KAGEBOT’S','SECRET MISSION'],d.time);
      this.text('WORLD 1 — THE CRY IN THE NIGHT',180,286,12);
    } else if(d.state==='home-intro')this.home(d);
    else if(d.state==='map')this.map(d);
    else if(['stage','boss'].includes(d.state))this.stage(d);
    else if(d.state==='world2') {
      this.image('ui','world2-tease',0,0,d.time,'idle',1,1,false,4);this.text('WORLD 2 — COMING SOON',140,160,22);
      this.text('The signal reaches beyond the mountains.',100,200);this.text('ENTER / A / TAP TO RETURN',155,310);
    } else this.text(d.state==='loading'?'LOADING LEVEL DATA…':'DEVELOPMENT ERROR',30,60,20);
    if(d.paused){c.fillStyle='#061020df';c.fillRect(0,0,VIEW.w,VIEW.h);this.text('PAUSED',260,160,24);this.text('ENTER / A / MENU TO RESUME',170,200);}

  }
  homeScenery(t) {
    this.image('world','home-interior',0,0,t);
    this.image('world','table-candle',318,298,t);
    if(t>=2){this.panel('help-bubble',330,20,[],t);this.text('HELP!',416,104,38,2);}
  }
  home(d) {
    const t=d.time,{hero,drone,butlerTime}=introBlocking(t,this.assets.get('characters','kagebot').anchor,this.assets.get('characters','jetpack-drone').anchor);this.homeScenery(t);
    this.image('characters','robot-butler',365,292,butlerTime,t>=4.15?'eyes-widen':'idle',t>=4.15?1:-1);
    this.image('characters','kagebot',hero.x,hero.y,hero.time,hero.pose);
    this.image('characters','jetpack-drone',drone.x,drone.y,drone.time,drone.pose);
    this.text('ENTER / A / TAP — SKIP OPENING',16,345,10);
  }
  map(d) {
    this.image('world','overworld',0,0,d.time);
    const positions=[[78,245],[206,220],[314,145],[450,110],[566,65]];
    MAP_NODES.forEach((node,index)=>{
      const [x,y]=positions[index],unlocked=d.unlocked(node);
      const key=node==='home'?'map-node-home':!unlocked?'map-node-locked':d.completed.has(node)?'map-node-complete':'map-node-stage';
      const a=this.assets.get('ui',key);
      this.image('ui',key,x+a.anchor[0]-a.frameWidth/2,y+a.anchor[1]-a.frameHeight/2,d.time);
      if(index===d.selection)this.image('ui','selection',x-16,y-38,d.time);
      this.ctx.fillStyle='#080f20dd';this.ctx.fillRect(x-25,y+19,50,15);
      this.text(node.toUpperCase(),x-node.length*3,y+30,10,index===d.selection?1:0);
    });
    if(d.completed.has('stage3'))this.image('world','portal-animation',566,65,d.time);
    this.ctx.fillStyle='#0b0c21eb';this.ctx.fillRect(13,10,322,22);
    this.text('WORLD 1  ·  LEFT / RIGHT SELECT  ·  ENTER / A PLAY',25,25,11);
  }
  stageScenery(g,cam) {
    const c=this.ctx;
    for(const layer of g.level.background) {
      const a=this.assets.get('world',layer.asset),width=a.frameWidth*(a.scale??1);
      const pos=layerOffset(layer,cam,g.time,width);
      const alpha=layer.asset==='far-mountains'?.76:layer.asset==='distant-temples'?.82:1;
      if(layer.repeatX)for(let x=pos.x;x<VIEW.w;x+=width)this.image('world',layer.asset,x,pos.y,g.time,'idle',1,alpha);
      else this.image('world',layer.asset,pos.x,pos.y,g.time);
    }
    // Petals, mist and embers drift at a separate depth from the skyline.
    if(g.level.background.length){
      const ash=g.level.id==='stage3',mist=g.level.id==='stage2';
      c.fillStyle=ash?'#ff995cbb':mist?'#aff4ef88':'#ff98aabd';
      for(let n=0;n<26;n++){
        const x=Math.floor(((n*137-cam.x*.36-g.time*(17+n%5*5))%650+650)%650)-5;
        const y=Math.floor(((n*43-cam.y*.07+g.time*(ash?-19:13)+Math.sin(g.time*2+n)*6)%350+350)%350);
        c.fillRect(x,y,mist?5:2,1);
        if(!mist&&n%3)c.fillRect(x+1,y-1,2,1);
      }
    }
    // The arena's pillars meet the roof at native row 270.
    if(g.bossActive)this.image('world','boss-arena',0,Math.round(g.level.boss.y-cam.y-270),g.time);
    c.save();c.translate(-Math.round(cam.x),-Math.round(cam.y));
    for(const prop of g.level.decor)if(prop.asset!=='boss-arena'&&prop.asset!=='lantern')
      this.image('world',prop.asset,prop.x,prop.y,g.time,prop.animation||'idle');
    this.viewport=cam;
    for(const s of [...g.level.surfaces,...g.level.walls])
      if(s.x+s.w>=cam.x&&s.x<=cam.x+VIEW.w&&s.y+s.h>=cam.y&&s.y<=cam.y+VIEW.h)this.terrain(s,g.time,g.level.surfaces);
    this.viewport=null;
    for(const mark of g.level.decor)if(mark.asset==='dash-mark'){
      c.fillStyle='#5affec';
      for(let n=0;n<4;n++)c.fillRect(mark.x+5+n*6,mark.y,4,2);
    }
    for(const h of g.level.hazards)if(h.x+h.w>=cam.x&&h.x<=cam.x+VIEW.w&&h.y+h.h>=cam.y&&h.y<=cam.y+VIEW.h)this.hazard(h,g.level);
    for(const prop of g.level.decor)if(prop.asset==='lantern')this.image('world',prop.asset,prop.x,prop.y,g.time,prop.animation||'idle');
    if(!g.level.exit.requiresBoss||!g.boss?.alive)this.image('world','portal-animation',g.level.exit.x+g.level.exit.w/2,g.level.exit.y+g.level.exit.h,g.time);
    c.restore();
  }
  telegraph(e) {
    const c=this.ctx,hot=e.timer<.15,first=e.warning[0],last=e.warning.at(-1);
    if(!first)return;
    c.save();
    const bright=hot||Math.floor(e.timer*6)%2===0;
    // Straight moving lanes form a single span on each scanline. Painting
    // each row once keeps overlaps from turning the warning opaque.
    const top=Math.round(Math.min(first.y,last.y)),bottom=Math.round(Math.max(first.y+first.h,last.y+last.h));
    for(let y=top;y<bottom;y++){
      let l=Infinity,r=-Infinity;
      for(const b of e.warning)if(y>=Math.round(b.y)&&y<Math.round(b.y+b.h)){
        l=Math.min(l,Math.round(b.x));r=Math.max(r,Math.round(b.x+b.w));
      }
      if(r<=l)continue;
      c.fillStyle=bright?'#ff40576b':'#ff40573d';
      c.fillRect(l,y,r-l,1);
      c.fillStyle=bright?'#ffdda1':'#ff795e';
      if(y===top||y===bottom-1)c.fillRect(l,y,r-l,1);
      if(y<top+6||y>=bottom-6||y%5===0){c.fillRect(l,y,2,1);c.fillRect(r-2,y,2,1);}
    }
    const x=Math.round(e.x),y=Math.round(e.y-SPRITE_HEIGHT[e.type]-18);
    c.fillStyle='#35132c';c.fillRect(x-5,y-3,11,16);
    c.fillStyle='#df3954';c.fillRect(x-4,y-2,9,14);
    c.fillStyle=bright?'#fff4d1':'#ff795e';
    c.fillRect(x-1,y,3,6);c.fillRect(x-1,y+8,3,2);
    c.restore();
  }
  stage(d) {
    const g=d.game,c=this.ctx,cam=d.camera,p=g.p;this.stageScenery(g,cam);
    c.save();c.translate(-Math.round(cam.x),-Math.round(cam.y));
    const sign=g.level.decor.find(a=>a.asset.endsWith('-mark') && Math.abs(a.x-p.x)<125 && Math.abs(a.y-p.y)<32);
    if(sign&&p.on&&!p.dash){
      const hint=sign.asset==='dash-mark'?'K / B  DASH':'UP  CLIMB  /  JUMP OFF';
      const y=sign.y-68;
      c.fillStyle='#0b0c21ed';c.fillRect(sign.x-3*hint.length-5,y-11,6*hint.length+10,16);
      this.text(hint,sign.x-3*hint.length,y,10,1);
    }
    for(const e of g.enemies){
      const asset=this.assets.get('characters',e.type,e.pose),visual=enemyVisual(e,asset);
      if(!visual.visible)continue;
      if(e.state==='windup'&&e.alive&&e.active)this.telegraph(e);
      if(e.type==='bell'&&e.state==='attack'&&e.alive){
        const {x,y,w,h}=e.column;
        for(const [inset,color] of [[0,'#ff375f9e'],[5,'#ff9658'],[14,'#fff4d1']]){
          c.fillStyle=color;c.fillRect(Math.round(x)+inset,Math.round(y),w-inset*2,Math.round(h));
        }
      }
      this.assets.draw(this.ctx,'characters',e.type,visual.animation,e.x,e.y,{frame:visual.frame,face:e.face,alpha:visual.alpha,weak:isWeak(e),flash:e.alive&&(e.stun>.13||e.state==='windup'&&e.timer<.12)});
      if(canFinish(p,e,g.level)){
        const x=Math.round(e.x),y=Math.round(e.y-SPRITE_HEIGHT[e.type]-(e.state==='windup'?26:10));
        c.fillStyle='#0b0c21ee';c.fillRect(x-52,y-10,104,14);
        this.text('F / RB · EXECUTE',x-48,y,10,2);
      }
    }
    if(p.on){
      c.fillStyle='#0b0c21a6';
      c.fillRect(Math.round(p.x)-13,Math.round(p.y),26,2);
    }
    this.player(g);
    for(const hit of g.impacts)this.sparks(hit,g.time-hit.time);
    c.restore();
    this.hud(g);
  }
  sparks(hit,age) {
    const c=this.ctx,x=Math.round(hit.x),y=Math.round(hit.y);
    c.save();
    c.globalAlpha=1-age/.22;
    for(let n=0;n<(hit.heavy?13:8);n++){
      const angle=n*2.4,dist=3+age*(85+n*12);
      const dx=Math.cos(angle)+hit.face*.5,dy=Math.sin(angle);
      c.fillStyle=n%2?'#fff2bd':'#ff9457';
      for(let i=0;i<4;i++)c.fillRect(x+Math.round(dx*(dist-i)),y+Math.round(dy*(dist-i)+age*age*300),2,2);
    }
    if(age<.06){
      c.fillStyle='#fff9db';
      c.fillRect(x-11,y-1,23,3);c.fillRect(x-1,y-15,3,31);
      c.fillRect(x-3,y-4,7,9);
    }
    c.restore();
  }
  player(g) {
    const p=g.p,c=this.ctx;
    for(const b of g.projectiles) {
      if(b.kind==='venom')this.assets.drawProjectile(c,'spider',b.x,b.y,b.age);
      else {c.fillStyle='#c8fff5';c.fillRect(Math.round(b.x)-3,Math.round(b.y)-2,12,4);}
    }
    if(p.dash){
      for(let n=3;n>0;n--)this.image('characters','kagebot',p.x-p.face*n*16,p.y,g.time,'dash',p.face,.1*(4-n));
      for(let n=0;n<6;n++){
        c.fillStyle=n%2?'#c1edf1':'#29dcd7';
        const width=14+(Math.floor(g.time*40)+n*13)%27;
        c.fillRect(Math.round(p.x)-p.face*(40+n*5)-(p.face>0?width:0),Math.round(p.y)-26+n*5,width,1);
      }
    }
    const swing=g.attackTime&&p.pose===`sword-${g.combo}`?COMBO[g.combo-1]:null;
    const progress=g.actionTime&&p.pose===g.actionPose?1-g.actionTime/ACTION_CUE[p.pose]:swing?(g.attackTime<swing.windup?.15*g.attackTime/swing.windup:g.attackTime<swing.windup+swing.active?.15+.7*(g.attackTime-swing.windup)/swing.active:.85+.15*(g.attackTime-swing.windup-swing.active)/swing.recovery):null;
    let x=p.x,face=p.face;
    if(p.wall&&['wall-hold','wall-climb'].includes(p.pose)){
      face=p.wall;
      const a=this.assets.get('characters','kagebot',p.pose),anim=a.animations[p.pose];
      const clock=this.clocks.get('player');
      const elapsed=clock?.pose===p.pose?Math.max(0,g.time-clock.time):0;
      const frame=anim.frames[Math.floor(elapsed*anim.fps)%anim.frames.length];
      const right=a.frameMetadata[frame].bounds[2]-1;
      x+=face*(BODY.w/2-(right-a.anchor[0]));
    }
    const charge=g.chargeTime>0?g.chargeTime/CHARGE_CUE:0;
    if(charge){c.save();c.shadowColor='#79ffb2';c.shadowBlur=12*charge;}
    // One fading green silhouette pulse, not the invulnerability alpha blink.
    this.actor('player','kagebot',p.pose,x,p.y,g.time,face,!charge&&!g.actionTime&&p.inv&&Math.floor(g.time*18)%2?.4:1,false,progress);
    if(charge)c.restore();
  }
  hud(g) {
    const p=g.p,c=this.ctx;
    this.image('ui','hud',10,10);
    for(let n=0;n<p.hp;n++)this.image('ui','health',56+n*18,15);
    for(let n=0;n<p.ammo;n++){
      this.image('ui','ammo',56+n*18,30);
      if(g.chargeTime>0&&n===g.chargePip){
        c.save();c.globalAlpha=g.chargeTime/CHARGE_CUE;c.strokeStyle='#79ffb2';c.lineWidth=2;
        c.strokeRect(55+n*18,29,18,11);c.restore();
      }
    }
    c.fillStyle=p.dashCD?'#ffbf65':'#52ebe3';
    c.fillRect(56,43,Math.round(67*(1-(p.dashCD||0)/FEEL.dashCooldown)),3);
    const number=g.level.id?.match(/^stage([123])$/);
    if(number){
      this.image('ui','stage-flag',527,10);
      this.text('0'+number[1],614,25,10);
      this.text(g.level.title,570-3*g.level.title.length,25);
    }else this.text(g.level.title,155,25);
    if(g.retries)this.text(`RETRIES ${g.retries}`,553,48,10);
    if(g.bossActive&&g.boss.alive){
      c.fillStyle='#0b0c21df';c.fillRect(234,11,172,20);
      const enraged=g.boss.hp<=g.boss.maxHp/2;
      this.text(enraged?'MASKED SHADOW / ENRAGED':'MASKED SHADOW',enraged?251:281,24,12,enraged?3:2);
    }
  }
}
