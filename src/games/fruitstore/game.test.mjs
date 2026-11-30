import test from 'node:test';
import assert from 'node:assert/strict';
import { gameReducer as reduce, initialState, STOCK_SIZE, availablePack, SHELL_PACKS, orderFor, ORDERS, countItems, orderItems, ITEM_KINDS } from './game.ts';
import { BASKET, FLOOR, floorSlotAt, containsPoint } from './interaction.ts';
const advance = s => reduce(s, { type: 'advance', fromScreen: s.screen });
const start = () => Array.from({ length: 7 }).reduce(advance, initialState);
const stage = (s, pack, slot = 0) => reduce(s, { type: 'stage-pack', pack, slot });
const basket = (s, slot = 0) => reduce(s, { type: 'basket-floor', slot });
const handOver = s => advance(advance(advance(reduce(s, { type: 'counter' }))));
const exact = s => ITEM_KINDS.reduce((s, kind, i) => basket(stage(s, i * 3 + orderFor(s)[kind] - 1)), s);
const conserve = s => {
 const ids = [...s.selected, ...s.floor.flat(), ...SHELL_PACKS.flatMap((_, i) => availablePack(s, i))];
 assert.equal(ids.length, STOCK_SIZE); assert.equal(new Set(ids).size, STOCK_SIZE);
 assert.deepEqual(countItems(ids), {shell:6,coral:6,pearl:6});
};
test('three kinds have independent inventory and must go through the floor', () => {
 let s = stage(start(), 1); assert.deepEqual(countItems(s.floor[0]), {shell:2,coral:0,pearl:0});
 assert.equal(reduce(s,{type:'counter'}),s); assert.equal(stage(s,1,1),s); conserve(s);
});
test('mixed groups preserve identity through merge, split, basket, unbasket and return', () => {
 let s = stage(stage(start(),1,0),5,1);
 s=reduce(s,{type:'move-floor',from:0,to:1});
 assert.deepEqual(countItems(s.floor[1]),{shell:2,coral:3,pearl:0});
 s=reduce(s,{type:'split-floor',slot:1}); assert.equal(s.floor[0].length,1); conserve(s);
 s=basket(s,1); s=reduce(s,{type:'unbasket',slot:0});
 assert.deepEqual(countItems(s.floor[0]),{shell:2,coral:3,pearl:0});
 s=reduce(s,{type:'return-floor',slot:0}); assert.equal(availablePack(s,1).length,2); assert.equal(availablePack(s,5).length,3); conserve(s);
});
test('equal total with wrong kinds is never a success, even if one kind is missing', () => {
 for(const order of ORDERS){
  const completed=ORDERS.indexOf(order); const selected=orderItems({...order,shell:order.shell+1,coral:order.coral-1});
  const s=handOver({...start(),completed,selected}); assert.equal(s.screen,15); assert.equal(s.coins,0);
 }
});
test('excess and missing kinds preserve inventory until the child corrects it', () => {
 let s=basket(stage(stage(stage(start(),2),4),6)); // 3 shells, 2 coral, 1 pearl
 s=stage(s,7,2); // unfinished floor work
 s=handOver(s); assert.equal(s.screen,15); assert.equal(s.floor[2].length,2);
 s=reduce(s,{type:'shelf'}); s=reduce(s,{type:'unbasket',slot:0}); s=reduce(s,{type:'return-floor',slot:0});
 s=exact(s); assert.equal(handOver(s).screen,18); conserve(s);
 let short=basket(stage(start(),1)); short=handOver(short); assert.equal(short.screen,19);
 short=reduce(short,{type:'shelf'}); short=basket(stage(stage(short,5),6)); assert.equal(handOver(short).screen,22);
});
test('each mixed order is solvable and rewards once; next customer clears floor and basket', () => {
 let s=start();
 for(let i=0;i<ORDERS.length;i++){
  assert.deepEqual(orderFor(s),ORDERS[i]);s=exact(s);assert.deepEqual(countItems(s.selected),ORDERS[i]);conserve(s);
  s=advance(handOver(s));assert.equal(s.coins,(i+1)*3);assert.deepEqual(orderFor(s),ORDERS[i]);
  assert.equal(reduce(s,{type:'advance',fromScreen:14}),s);s=advance(s);
  if(i<3){assert.equal(s.selected.length,0);assert.equal(s.floor.flat().length,0);for(let j=0;j<7;j++)s=advance(s);}
 }
 assert.equal(s.screen,24); assert.equal(advance(s).screen,25);assert.deepEqual(reduce(s,{type:'restart'}),initialState);
});
test('all orders distinguish short, exact and excess per kind',()=>{
 for(let completed=0;completed<ORDERS.length;completed++)for(const kind of ITEM_KINDS)for(const delta of [-1,0,1]){
  const selected=orderItems({...ORDERS[completed],[kind]:ORDERS[completed][kind]+delta});
  assert.equal(handOver({...start(),completed,selected}).screen,delta<0?19:delta>0?15:14);
 }
});
test('full floor prevents splitting and permits merge without losing stock',()=>{
 let s=start();for(let i=0;i<6;i++)s=stage(s,i,i);
 assert.equal(reduce(s,{type:'split-floor',slot:2}),s);s=reduce(s,{type:'move-floor',from:0,to:1});conserve(s);
});
test('invalid actions and slots do not mutate stock',()=>{
 const s=start();for(const slot of [-1,6,1.5,NaN]){assert.equal(stage(s,0,slot),s);assert.equal(basket(s,slot),s);}
 for(const pack of [-1,9,1.5,NaN])assert.equal(stage(s,pack),s);
 assert.equal(stage(initialState,0),initialState);
});
test('portrait floor and basket targets remain separate',()=>{
 assert.equal(floorSlotAt(BASKET.x+30,BASKET.y+30),null);assert.equal(floorSlotAt(FLOOR.x-1,FLOOR.y),null);
 assert.equal(floorSlotAt(50,450),0);assert.equal(floorSlotAt(320,530),5);assert.equal(containsPoint(BASKET,130,660),true);
});
