import assert from 'node:assert/strict'
import {test} from 'node:test'
import {battleExperience,addBattleQuizBonus} from './postBattleQuiz.ts'

const mock=(...members)=>({roster:members.map(([id,xp])=>({id,xp})),coins:42,study:2})
test('ordinary victories and captures boost only this battle XP when all three answers are correct',()=>{
 const base=mock(['ember',76]),outcome=mock(['ember',86],['silk',0])
 const earned=battleExperience(base,outcome)
 assert.equal(addBattleQuizBonus(outcome,earned,2),0)
 assert.deepEqual(outcome.roster.map(p=>p.xp),[86,0])
 assert.equal(addBattleQuizBonus(outcome,earned,3),2)
 assert.equal(addBattleQuizBonus(outcome,earned,3),0)
 assert.deepEqual(outcome.roster.map(p=>p.xp),[88,0])
 assert.equal(outcome.coins,42);assert.equal(outcome.study,2)
})
test('school, tournament, and reporting rewards retain their original XP and add only the proportional bonus',()=>{
 for(const amount of [10,15,20]){
  const before=mock(['ember',90],['leaf',120]),after=mock(['ember',90],['leaf',120+amount])
  const earned=battleExperience(before,after)
  assert.equal(addBattleQuizBonus(after,earned,0),0)
  assert.equal(addBattleQuizBonus(after,earned,3),amount/5)
  assert.deepEqual(after.roster.map(p=>p.xp),[90,120+amount*6/5])
 }
})
test('no experience, mismatched recipients, or repeated recipient entries cannot grant a bonus',()=>{
 const before=mock(['ember',90]),after=mock(['ember',90])
 assert.deepEqual(battleExperience(before,after),[])
 assert.equal(addBattleQuizBonus(after,[{index:0,id:'leaf',settledXP:90,xp:20}],3),0)
 const duplicate={index:0,id:'ember',settledXP:90,xp:20}
 assert.equal(addBattleQuizBonus(after,[duplicate,duplicate],3),0)
 assert.equal(after.roster[0].xp,90)
})
