// Copyright (C) 2026 TURNSO. SPDX-License-Identifier: GPL-3.0-only
import {CHAPTERS, chapterFor} from './parser.mjs';

// Support both native exports and the reviewed bank's {items, title,
// options:[{label,text}], correctAnswer:[option text]} format.
export function normalizeJsonQuestions(data, bankId) {
  const reviewed=Array.isArray(data?.items);
  const rows=Array.isArray(data)?data:reviewed?data.items:data?.questions;
  if(!Array.isArray(rows)||!rows.length||rows.length>10000)throw new Error('JSON 需要包含非空 questions 或 items 数组（不超过 10000 题）。');
  return rows.map((row,index)=>{
    let stem=reviewed?row.title:row.stem;
    let options=row.options;
    let answer=row.answer;
    let sourceType=row.type;
    if(reviewed){
      if(typeof stem!=='string'||!Array.isArray(options)||!options.every(o=>o&&typeof o.text==='string'))throw new Error('第 '+(index+1)+' 题的题干或选项不完整。');
      stem=stem.replace(/^\s*\d+\s*[、．.]\s*/,'');
      const sourceOptions=options;
      options=sourceOptions.map(o=>o.text);
      if(!Array.isArray(row.correctAnswer))throw new Error('第 '+(index+1)+' 题缺少 correctAnswer 数组。');
      answer=row.correctAnswer.map(value=>{
        // Text takes precedence over labels, including true/false judgments.
        const matches=sourceOptions.map((o,i)=>o.text===value?i:-1).filter(i=>i>=0);
        if(matches.length>1)throw new Error('第 '+(index+1)+' 题的答案对应多个同文选项，请先核对。');
        const position=matches.length?matches[0]:sourceOptions.findIndex(o=>o.label===value);
        if(position<0)throw new Error('第 '+(index+1)+' 题的答案无法对应选项。');
        return String.fromCharCode(65+position);
      });
      sourceType=({'单选':'single','多选':'multiple','判断':'judge'})[sourceType]||sourceType;
    }
    if(typeof stem!=='string'||!stem.trim()||!Array.isArray(options)||options.length<2||options.length>5||!options.every(o=>typeof o==='string'&&o.trim()))throw new Error('第 '+(index+1)+' 题的题干或选项不完整。');
    answer=Array.isArray(answer)?answer:typeof answer==='string'?answer.toUpperCase().match(/[A-E]/g)||[]:[];
    if(!answer.every(x=>typeof x==='string'&&/^[A-E]$/.test(x)&&x.charCodeAt(0)-65<options.length))throw new Error('第 '+(index+1)+' 题的答案超出选项。');
    answer=[...new Set(answer)].sort();
    const type=sourceType==='judge'?'judge':answer.length>1?'multiple':sourceType==='multiple'?'multiple':'single';
    if(type==='judge'&&(options.length!==2||answer.length>1))throw new Error('判断题必须包含两个选项，且至多一个答案。');
    return {id:bankId+'-'+(index+1),stem:stem.trim(),options,answer,type,chapter:CHAPTERS.includes(row.chapter)?row.chapter:chapterFor(stem),raw:reviewed?JSON.stringify(row,null,2):row.raw||'',issues:answer.length?[]:['未提供参考答案'],sourceIndex:index+1,...(reviewed?{sourceId:row.id}:{}),...(row.duplicateOf?{duplicateOf:String(row.duplicateOf)}:{}),...(row.explanation?{explanation:String(row.explanation)}:{})};
  });
}

// Remember installation separately so intentional deletion stays deleted, while
// opening an existing installation adds the new bank without changing progress.
export function installBuiltinBank(state,bank){
  const installed=state.installedBuiltinBanks||[];
  if(installed.includes(bank.id))return false;
  const existing=state.banks.find(b=>b.id===bank.id);
  if(!existing)state.banks.unshift(structuredClone(bank));
  state.installedBuiltinBanks=[...installed,bank.id];
  return true;
}
