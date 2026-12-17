import assert from 'node:assert/strict'
import {test} from 'node:test'
import {advanceFieldMotion,fieldMotionPose} from './continuousFieldMovement.ts'

const p=fieldMotionPose({x:4,y:5}),open=(x,y)=>x>=0&&x<15&&y>=0&&y<10
const step=(pose,axis,ms=16,dash=false,free=open)=>advanceFieldMotion(pose,axis,ms,dash,free)
const travel=(axis,frames,ms,dash=false)=>Array.from({length:frames}).reduce(acc=>step(acc,axis,ms,dash),p)
test('short presses cover a fractional distance; release preserves the exact spot',()=>{
 const short=step(p,{x:1,y:0}),long=travel({x:1,y:0},5,16)
 assert(short.x>4&&short.x<4.5);assert(long.x>4.5)
 const idle=step(short,{x:0,y:0})
 assert.equal(idle.x,short.x);assert.equal(idle.y,short.y);assert(!idle.moving)
})
test('joystick magnitude controls speed while diagonals do not get a speed boost',()=>{
 const right=travel({x:1,y:0},5,16), half=travel({x:.5,y:0},5,16),diag=travel({x:1,y:1},5,16)
 assert(Math.abs((right.x-4)-(half.x-4)*2)<1e-9)
 assert(Math.abs(Math.hypot(diag.x-4,diag.y-5)-(right.x-4))<1e-9)
})
test('equal elapsed times agree across frame rates, dash is faster, long frames are capped',()=>{
 assert(Math.abs(travel({x:1,y:0},4,20).x-travel({x:1,y:0},8,10).x)<1e-9)
 assert(travel({x:1,y:0},5,16,true).x>travel({x:1,y:0},5,16).x)
 assert(step(p,{x:1,y:0},2000,true).x<4.6)
})
test('stays on the shore and slides along a blocked corner without tunneling',()=>{
 const shore=(x,y)=>open(x,y)&&x!==5
 const a=step(p,{x:1,y:.7},48,true,shore)
 const b=step(a,{x:1,y:.7},48,true,shore)
 assert(b.y>5.25);assert(b.x<4.36)
 assert(!step(fieldMotionPose({x:14.349,y:5}),{x:1,y:0},48,true).moving)
})
test('zero or stale timestamps do not interrupt a stride',()=>{
 const walking=step(p,{x:1,y:0})
 assert(walking.moving)
 assert.equal(step(walking,{x:1,y:0},0),walking)
 assert.equal(step(walking,{x:1,y:0},-4),walking)
})
test('wall sliding keeps the torso facing the requested travel direction',()=>{
 const alongWall=(x,y)=>open(x,y)&&x<5
 let at=fieldMotionPose({x:4.349,y:5})
 const direction={x:.7,y:.7}
 for(let i=0;i<12;i++){
  at=step(at,direction,16,false,alongWall)
  assert(at.moving)
  assert(Math.abs(Math.atan2(at.dx,at.dy)-Math.PI/4)<1e-8)
  assert(at.x<=4.35)
 }
 assert(at.y>5.8)
})
test('crossing the half-turn line smoothly takes the short direction',()=>{
 const at=step(p,{x:.05,y:-1})
 const beyond=step(at,{x:-.05,y:-1},16)
 assert(beyond.dx<at.dx&&beyond.dx>0)
 assert(beyond.dy<-.99)
})
