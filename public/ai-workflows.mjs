// Copyright (C) 2026 TURNSO. SPDX-License-Identifier: GPL-3.0-only
import {normalizeJsonQuestions} from './json-import.mjs';

// Split without dropping any source characters. Keep question/paragraph boundaries
// where possible; a single oversized paragraph is split as a last resort.
export function splitSource(text,limit=12000){
  if(typeof text!=='string'||!text.trim())throw new Error('请先导入或粘贴内容。');
  const chunks=[];let cursor=0;
  while(cursor<text.length){
    let end=Math.min(cursor+limit,text.length);
    if(end<text.length){
      const part=text.slice(cursor,end);
      const boundaries=[...part.matchAll(/\n(?=\s*(?:\d+[.．、]|第.{1,6}题))/g)].map(m=>m.index+1);
      const boundary=boundaries.filter(n=>n>=limit*.5).at(-1)||part.lastIndexOf('\n\n');
      if(boundary>=limit*.5)end=cursor+boundary;
    }
    chunks.push(text.slice(cursor,end));cursor=end;
  }
  return chunks;
}
export function parseModelJson(content){
  if(typeof content!=='string')throw new Error('AI 未返回可读取的文本。');
  const raw=content.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'');
  try{return JSON.parse(raw);}catch{throw new Error('AI 返回的 JSON 不完整或格式不正确，请重试或更换模型。');}
}
export function readRecognized(content,bankId){
  const data=parseModelJson(content);
  if(!Array.isArray(data.questions))throw new Error('AI 识别结果缺少 questions 数组。');
  if(!data.questions.length)return {questions:[],warnings:['此段未识别到完整题目。',...(Array.isArray(data.warnings)?data.warnings.filter(w=>typeof w==='string'):[])]};
  const questions=normalizeJsonQuestions(data,bankId);
  questions.forEach((q,i)=>{
    const issues=Array.isArray(data.questions[i].issues)?data.questions[i].issues.filter(x=>typeof x==='string'):[];
    q.issues=[...new Set([...q.issues,...issues])];
    q.raw=data.questions[i].sourceText||q.raw||'AI 从导入原文中识别，请与原文核对。';
    q.origin='ai-recognized';
  });
  return {questions,warnings:Array.isArray(data.warnings)?data.warnings.filter(w=>typeof w==='string'):[]};
}
export function readKnowledge(content){
  const data=parseModelJson(content);
  if(typeof data.summary!=='string'||!Array.isArray(data.points)||!data.points.length||data.points.length>40)throw new Error('AI 未返回完整的知识点解析，请重试。');
  const points=data.points.map((p,i)=>{
    if(typeof p.title!=='string'||!p.title.trim()||typeof p.explanation!=='string')throw new Error('第 '+(i+1)+' 个知识点格式不完整。');
    return {title:p.title,explanation:p.explanation,example:typeof p.example==='string'?p.example:'',pitfalls:typeof p.pitfalls==='string'?p.pitfalls:'',sourceQuote:typeof p.sourceQuote==='string'?p.sourceQuote:''};
  });
  return {summary:data.summary,points};
}
export function paperSettings(value={}){
  const count=Number(value.count??10),difficulty=value.difficulty||'standard';
  const types=[...new Set(Array.isArray(value.types)?value.types:['single','multiple','judge'])];
  if(!Number.isInteger(count)||count<1||count>30)throw new Error('试卷题量需为 1–30 道。');
  if(!['basic','standard','advanced'].includes(difficulty))throw new Error('请选择有效难度。');
  if(!types.length||types.some(t=>!['single','multiple','judge'].includes(t)))throw new Error('请至少选择一种题型。');
  return {count,difficulty,types};
}
export function readGenerated(content,bankId,settings){
  const data=parseModelJson(content),qs=normalizeJsonQuestions(data,bankId);
  if(qs.length!==settings.count)throw new Error('AI 返回 '+qs.length+' 题，要求 '+settings.count+' 题；本批尚未入库，可重试。');
  for(const q of qs){
    if(q.issues.length||!settings.types.includes(q.type)||q.type==='multiple'&&q.answer.length<2)throw new Error('AI 生成的题型或答案不符合要求，请重试。');
    if(typeof q.explanation!=='string'||!q.explanation.trim())throw new Error('AI 生成的题目缺少解析，请重试。');
    q.origin='ai-generated';q.raw='根据学习资料由 AI 生成，请核对答案和来源。';
  }
  return qs;
}
export function bankReport(questions){
  return {parsed:questions.length,ready:questions.filter(q=>!q.issues.length&&!q.duplicateOf).length,review:questions.filter(q=>q.issues.length).length,duplicates:questions.filter(q=>q.duplicateOf).length,rejected:0};
}
