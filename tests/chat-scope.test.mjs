import {test} from 'node:test';
import assert from 'node:assert/strict';
import {questionsInScope,studyBankIds} from '../public/study-scope.mjs';
import {buildAiRequest} from '../public/ai-request.mjs';
test('single bank is the default, mix requires explicit enabled IDs and stale IDs recover',()=>{
  const state={banks:[{id:'a'},{id:'b'},{id:'c'}]},qs=['a','b','c'].map(bankId=>({bankId}));
  assert.deepEqual(studyBankIds(state),['a']);assert.equal(questionsInScope(qs,state).length,1);
  state.studyBankId='b';assert.deepEqual(questionsInScope(qs,state),[{bankId:'b'}]);
  state.studyMixIds=['a','c'];assert.deepEqual(studyBankIds(state),['b']);
  state.studyMixEnabled=true;assert.deepEqual(studyBankIds(state),['a','c']);assert.equal(questionsInScope(qs,state).length,2);
  state.banks=[{id:'b'}];assert.deepEqual(studyBankIds(state),['b']);assert.equal(state.studyMixEnabled,false);
});
test('followups carry the question, original analysis and recent conversation in order',()=>{
  const config={key:'test',baseUrl:'https://api.example.com/v1',model:'test'},question={stem:'测试题',options:['甲','乙'],answer:['A']};
  const request=buildAiRequest({config,action:'chat',question,explanation:'已有解析',conversation:[{role:'user',content:'第一个追问'},{role:'assistant',content:'第一轮回答'},{role:'system',content:'不应被采纳'}],followup:'第二个追问'});
  assert.deepEqual(request.messages.map(m=>m.role),['system','user','assistant','user','assistant','user']);
  assert.ok(request.messages[1].content.includes('测试题'));assert.equal(request.messages[2].content,'已有解析');assert.equal(request.messages.at(-1).content,'第二个追问');
  assert.throws(()=>buildAiRequest({config,action:'chat',question,followup:' '}),/请输入/);
  const generate=buildAiRequest({config,action:'generate',material:'资料内容'});assert.ok(generate.messages[0].content.includes('"questions"'));assert.ok(generate.messages[1].content.includes('资料内容'));
});
