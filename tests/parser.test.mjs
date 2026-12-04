import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {parseQuestions} from '../parser.mjs';

test('inline single and multiple answers and combined option paragraphs',()=>{
  const {questions}=parseQuestions('资本的性质是（B）\nA.选项一B.选项二\nC.选项三D.选项四\n关于真理的正确说法是（AC）\nA正确之一B错误之一C正确之二D错误之二');
  assert.equal(questions.length,2);assert.deepEqual(questions[0].answer,['B']);assert.equal(questions[0].options.length,4);assert.equal(questions[1].type,'multiple');assert.deepEqual(questions[1].answer,['A','C']);
});
test('prefix answers do not leak into subsequent questions',()=>{
  const {questions}=parseQuestions('哲学是（） 标准答案：B\n理论一\n理论二\n理论三\n理论四\n真理的来源是\n来源一\n来源二\n来源三\n来源四 正确答案：D，');
  assert.equal(questions.length,2);assert.equal(questions[1].stem,'真理的来源是');assert.deepEqual(questions[1].answer,['D']);
});
test('wrapped question and judgment answers preserve actual content',()=>{
  const {questions}=parseQuestions('以下是一段较长的题干，\n需要在第二段继续说明，它表明\n选项一\n选项二\n选项三\n选项四 正确答案：C，\n1088．认识是主体的内心体验。正确答案：false，');
  assert.equal(questions.length,2);assert.equal(questions[0].stem,'以下是一段较长的题干，需要在第二段继续说明，它表明');assert.equal(questions[0].options.length,4);assert.equal(questions[1].type,'judge');assert.deepEqual(questions[1].answer,['B']);
});
test('missing answers, duplicates and exam artifacts are isolated',()=>{
  const text='考试成绩：0.0/100.0\n试卷分值构成比例图\n资本是什么（）\n一种物品\n一种关系\n一种知识\n一种感觉\n资本是什么（）\n一种物品\n一种关系\n一种知识\n一种感觉';
  const {questions,report}=parseQuestions(text);
  assert.equal(questions.length,2);assert.equal(report.ready,0);assert.equal(report.duplicates,1);assert.equal(questions[0].answer.length,0);assert.equal(questions[0].issues.length,1);
});
test('source bank has safe answer indices and no grading of unresolved questions',async()=>{
  const bank=JSON.parse(await fs.readFile(new URL('../public/seed.json',import.meta.url),'utf8'));
  assert.ok(bank.questions.length>0);assert.equal(new Set(bank.questions.map(q=>q.id)).size,bank.questions.length);
  for(const q of bank.questions){assert.ok(q.options.length>=2&&q.options.length<=5);if(!q.issues.length){assert.ok(q.answer.length);for(const answer of q.answer)assert.ok(answer.charCodeAt(0)-65<q.options.length);}}
});
