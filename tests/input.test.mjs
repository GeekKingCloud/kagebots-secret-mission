import assert from 'node:assert/strict';
import {BrowserInput,runSteps} from '../input.mjs';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {LevelSimulation} from '../simulation.mjs';
import {bearSequence,combatFixture} from './fixtures/labs.mjs';
import {Pad} from '../gamepad.mjs';
let pending=new Set(['jump']), seen=[], acc=0;
for(let frame=0;frame<3;frame++)acc=runSteps(acc+1/240,pending,edges=>seen.push([...edges]));
assert.deepEqual(seen,[['jump']],'edge survives a no-step 240Hz frame');
assert.equal(pending.size,0);
pending.add('attack');acc=runSteps(acc+3/120,pending,edges=>seen.push([...edges]));
assert.deepEqual(seen.slice(1),[['attack'],[],[]],'one edge only on first catch-up step');
const pad=new Pad(),buttons=Array.from({length:16},()=>({pressed:false})),poll=()=>pad.poll([{mapping:'standard',buttons,axes:[0,0]}]);
poll();buttons[0].pressed=true;for(const key of poll().pressed)pending.add(key);
acc=runSteps(1/240,pending,()=>assert.fail('no physics step yet'));
assert(pending.has('jump'),'pad edge retained between physics steps');
acc=runSteps(acc+1/240,pending,edges=>assert(edges.has('jump')));
assert(!pending.has('jump'));
pending.add('laser');pending.clear();assert.equal(pending.size,0,'pause/blur discards pending actions');
console.log('high-refresh keyboard and simulated pad queue: PASS');
buttons[13].pressed=true;
assert(poll().held.has('slide'));
buttons[13].pressed=false;
assert(pad.poll([{mapping:'standard',buttons,axes:[.7,.8]}]).held.has('slide'));
assert(!pad.poll([{mapping:'standard',buttons,axes:[.7,.3]}]).held.has('slide'));


test('keyboard and standard pad both deliver the full sword, dash and execution sequence',()=>{
 const base=JSON.parse(readFileSync(new URL('./fixtures/controller.json',import.meta.url)));
 const bindings={laserPressed:['KeyL',3],right:['KeyD',15],left:['KeyA',14],
   attackPressed:['KeyJ',2],dashPressed:['KeyK',1],finishPressed:['KeyF',5]};
 const schedule=new Map(bearSequence);
 for(const usePad of [false,true]){
   const target=new EventTarget(),input=new BrowserInput(target,{querySelectorAll:()=>[]});
   const controller={mapping:'standard',buttons:[],axes:[0,0]};
   const pads=usePad?[controller]:[];
   const g=new LevelSimulation(combatFixture(base));
   input.poll(pads);
   for(let frame=0;frame<165;frame++){
     for(const [action,[code,n]] of Object.entries(bindings)){
       const active=!!schedule.get(frame)?.[action];
       if(usePad)controller.buttons[n]={pressed:active};
       else target.dispatchEvent(Object.assign(new Event(active?'keydown':'keyup'),{code}));
     }
     const held=input.poll(pads);
     runSteps(1/120,input.pending,edges=>g.update(input.snapshot(held,edges)));
   }
   assert(!g.enemies[0].alive);
   assert.equal(g.swing,3);assert.equal(g.p.ammo,4);assert.equal(g.p.hp,4);
   input.destroy();
 }
});
