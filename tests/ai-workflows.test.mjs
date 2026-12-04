import {test} from 'node:test';
import assert from 'node:assert/strict';
import {splitSource,readRecognized,readKnowledge,readGenerated,paperSettings} from '../public/ai-workflows.mjs';
import {buildAiRequest} from '../public/ai-request.mjs';
const config={model:'test',key:'test',baseUrl:'https://example.com/v1'};
test('long question sources split without losing or duplicating characters',()=>{
 const raw=Array.from({length:200},(_,i)=>`${i+1}、测试题干${'很长'.repeat(50)}\nA.甲\nB.乙\n答案A\n\n`).join('');
 const chunks=splitSource(raw);assert.ok(chunks.length>1);assert.equal(chunks.join(''),raw);assert.ok(chunks.every(c=>c.length<=12000));
});
test('AI recognition preserves missing and uncertain answers as review-only',()=>{
 const data={questions:[{stem:'缺少答案的判断题',options:['正确','错误'],answer:[],type:'judge'},{stem:'已有参考答案的题目',options:['甲','乙'],answer:['B'],issues:['原文答案不清楚'],sourceText:'已有参考答案的题目：甲 / 乙 答案乙'}],warnings:['片段不完整']};
 const r=readRecognized('```json\n'+JSON.stringify(data)+'\n```','bank');assert.equal(r.questions[0].type,'judge');assert.deepEqual(r.questions[0].answer,[]);assert.ok(r.questions.every(q=>q.issues.length));assert.equal(r.warnings[0],'片段不完整');
 const prompt=buildAiRequest({config,action:'recognize',material:'原文题库'});assert.ok(prompt.messages[0].content.includes('不要补写或推断'));assert.throws(()=>readRecognized('{','b'),/JSON/);
});
test('knowledge parsing and paper generation honor source, count, types and explanations',()=>{
 const analysis=readKnowledge(JSON.stringify({summary:'整体概括',points:[{title:'实践',explanation:'认识的基础',example:'实验',pitfalls:'不能只背答案',sourceQuote:'实践是认识的来源'}]}));assert.equal(analysis.points[0].title,'实践');
 const options=paperSettings({count:2,types:['single','judge'],difficulty:'advanced'});
 const content=JSON.stringify({questions:[{stem:'示例单选',type:'single',options:['甲','乙'],answer:['A'],explanation:'依据原文甲正确'},{stem:'示例判断',type:'judge',options:['正确','错误'],answer:['B'],explanation:'依据原文错误'}]});
 assert.equal(readGenerated(content,'b',options).length,2);assert.throws(()=>readGenerated(content,'b',{...options,count:5}),/要求 5/);
 const request=buildAiRequest({config,action:'generate',material:'原始知识点',knowledge:'已经解析的知识点',settings:options,avoid:['之前的题']});assert.ok(request.messages[0].content.includes('恰好 2'));assert.ok(request.messages[0].content.includes('综合分析'));assert.ok(request.messages.some(m=>m.content.includes('原始知识点')));assert.ok(request.messages.some(m=>m.content.includes('之前的题')));
 assert.throws(()=>paperSettings({count:50}),/1–30/);assert.throws(()=>paperSettings({types:[]}),/至少/);
});
