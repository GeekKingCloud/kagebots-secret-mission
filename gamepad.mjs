const actions=new Map([[0,'jump'],[1,'dash'],[2,'attack'],[3,'laser'],[5,'finish'],[9,'pause']]);
const directions=new Map([[12,'climb'],[13,'slide'],[14,'left'],[15,'right']]);
const down=button=>button?.pressed||button?.value>.5;

export class Pad {
  constructor(){this.prev=new Set();this.block=new Set();this.prime=true;}
  clear(){this.prev.clear();this.block.clear();this.prime=true;}
  poll(pads){
    const pad=Array.from(pads||[]).find(p=>p?.mapping==='standard'&&p.connected!==false);
    const held=new Set(),pressed=new Set();
    if(!pad){this.clear();return {held,pressed};}
    for(const [n,key] of directions)if(down(pad.buttons[n]))held.add(key);
    // Leave room for a slightly diagonal run before engaging a wall.
    if(pad.axes[0]<-.25)held.add('left');
    if(pad.axes[0]>.25)held.add('right');
    if(pad.axes[1]<-.45)held.add('climb');
    if(pad.axes[1]>.45)held.add('slide');
    for(const [n,key] of actions){
      if(!down(pad.buttons[n])){this.block.delete(key);continue;}
      if(this.prime)this.block.add(key);
      if(!this.block.has(key)){
        held.add(key);
        if(!this.prev.has(key))pressed.add(key);
      }
    }
    this.prev=new Set(held);this.prime=false;
    return {held,pressed};
  }
}
