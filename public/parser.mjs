// Copyright (C) 2026 TURNSO. SPDX-License-Identifier: GPL-3.0-only
// This parser treats all imported text as data, never as application instructions.
export const CHAPTERS = ['马克思主义导论', '世界的物质性及发展规律', '实践与认识及其发展规律', '人类社会及其发展规律', '资本主义的本质及规律', '资本主义的发展及其趋势', '社会主义与共产主义'];
const answerPattern = /(?:【\s*(?:正确|标准|参考)?答案\s*】|(?:正确|标准|参考)答案\s*[:：])\s*(true|false|[A-EＡ-Ｅa-e]{1,5}|正确|错误|对|错|√|×)/i;
const noise = /^(?:首页\s*\/|考试名称[:：]|提交时间[:：]|考试题型[:：]|考试成绩[:：]|排名[:：]|试卷分值|考生得分|(?:单选题|多选题|判断题)\s*\d|%\d|\d+[．.、]\s*%|[一二三四五六七八九十]+[、．]\s*(?:选择题|单选题|多选题|判断题)|第[一二三四五六七八九十]+章|马原期末考试题库|[A-E]+\d+\.[A-E])/;
const stripNumber = s => s.replace(/^\s*\d{1,4}\s*[．、.]\s*/, '').trim();
const isOption = s => /^[A-EＡ-Ｅ](?:[.．、，\s:：]|[\u4e00-\u9fff“‘])/.test(s);
const hasMarker = s => /[（(]\s*(?:[A-Ea-eＡ-Ｅ]{0,5}|\d+(?:\.\d+)?\s*分)\s*[)）]|[（(]\s*$|[\u4e00-\u9fff][A-E]{1,5}$/.test(s);
const optionChunks = s => s.split(/(?=[A-EＡ-Ｅ](?:[.．、，:：\s]|[\u4e00-\u9fff“‘]))/).filter(Boolean).map(x=>x.replace(/^(?:[A-EＡ-Ｅ][.．、，:：\s]*)+/,'').trim()).filter(Boolean);
const normalizeAnswer = s => /^(true|正确|对|√)$/i.test(s) ? ['A'] : /^(false|错误|错|×)$/i.test(s) ? ['B'] : [...new Set(s.toUpperCase().replace(/[Ａ-Ｅ]/g, x => String.fromCharCode(x.charCodeAt(0)-65248)).match(/[A-E]/g) || [])].sort();
export function chapterFor(text) {
  if (/共产主义|社会主义|无产阶级专政|空想社会主义/.test(text)) return CHAPTERS[6];
  if (/垄断|全球化|资本输出|金融资本|当代资本主义/.test(text)) return CHAPTERS[5];
  if (/商品|资本|劳动|价值规律|剩余价值|工资|货币|经济危机|再生产/.test(text)) return CHAPTERS[4];
  if (/社会存在|社会意识|生产力|生产关系|经济基础|上层建筑|群众|历史|社会形态|阶级|社会革命/.test(text)) return CHAPTERS[3];
  if (/认识|真理|实践|感性|理性|谬误|可知|经验论/.test(text)) return CHAPTERS[2];
  if (/物质|意识|辩证|矛盾|哲学|唯物|唯心|运动|规律|量变|质变|联系|发展观|必然|偶然|事物/.test(text)) return CHAPTERS[1];
  return CHAPTERS[0];
}
export function parseQuestions(input, bankId = 'import') {
  let lines = (Array.isArray(input) ? input : input.split(/\r?\n/)).map(x => String(x).replace(/\u00a0/g,' ').trim()).filter(x => x && !noise.test(x));
  lines = lines.reduce((out,line)=>{
    if (/^[（(]\s*[)）]$|^[)）]$/.test(line) && out.length) out[out.length-1] += line;
    else out.push(line);
    return out;
  },[]);
  const segments = [];
  let current = [];
  for (const line of lines) {
    const prefixIndex = current.findIndex(x=>answerPattern.test(x));
    const inlinePrefix = current[0]?.match(/[（(]\s*([A-Ea-e]{1,5})\s*[)）]/);
    if (current.length && (prefixIndex>=0||inlinePrefix)) {
      const begin = prefixIndex>=0?prefixIndex+1:1;
      const count=current.slice(begin).flatMap(optionChunks).length;
      const value=current[prefixIndex]?.match(answerPattern)?.[1]||inlinePrefix?.[1]||'A';
      const expected=Math.max(4,...normalizeAnswer(value).map(x=>x.charCodeAt(0)-64));
      if(count>=expected&&!isOption(line)&&!line.startsWith('.')) {segments.push(current);current=[];}
    }
    const clean = stripNumber(line);
    const numbered = /^\d{1,4}[．、.]\s*[^\d%]/.test(line);
    const marker = hasMarker(clean);
    const standaloneAnswer = answerPattern.test(clean) && clean.replace(answerPattern,'').replace(/[，,。\s]/g,'') === '';
    const inlineJudgment = /(?:正确|标准|参考)答案\s*[:：]\s*(?:true|false|对|错|正确|错误)/i.test(clean) && !isOption(clean) && !standaloneAnswer;
    const start = numbered || inlineJudgment || (!isOption(clean) && !standaloneAnswer && clean.length > 3 && marker && !/^[(（)）\s]+$/.test(clean));
    if (start && current.length && (numbered || inlineJudgment || current.some(x=>hasMarker(x)||answerPattern.test(x)||isOption(x))) && !(current.length === 1 && /[（(]\s*$/.test(current[0]))) {
      segments.push(current); current = [];
    }
    current.push(line);
    // A trailing answer terminates a question. Prefix answers (before the
    // options) do not. This also recovers questions without blank parentheses.
    if (answerPattern.test(line) && (inlineJudgment || (current.length >= 4 && !standaloneAnswer) || (standaloneAnswer && current.length >= 5))) {
      segments.push(current); current = [];
    }
  }
  if (current.length) segments.push(current);
  const questions = [], rejected = [];
  for (const segment of segments) {
    const raw = segment.join('\n');
    const matches = [...raw.matchAll(new RegExp(answerPattern.source, 'gi'))];
    let answerValue = matches.at(-1)?.[1] || '';
    let rows = segment.map(x => stripNumber(x.replace(new RegExp(answerPattern.source,'gi'),''))).filter(x=>x && !/^[，,。\s]+$/.test(x));
    if (!rows.length) continue;
    const judgment = /^(true|false|正确|错误|对|错|√|×)$/i.test(answerValue);
    let stem = rows.shift();
    // Wrapped stems often end in a parenthesis or carry a separate score marker.
    while (rows.length && (!/[（(].*[)）]|[A-E]{1,5}$/.test(stem) || /[（(]\s*$/.test(stem)) && !isOption(rows[0]) && !judgment) {
      if (/^[)）]/.test(rows[0]) || /^[（(]\s*[)）]/.test(rows[0]) || /[（(].*[)）]/.test(rows[0])) stem += rows.shift();
      else break;
    }
    if (judgment) {
      stem = [stem, ...rows].join(''); rows = ['正确', '错误'];
    }
    if (!answerValue) {
      const inline = stem.match(/[（(]\s*([A-Ea-eＡ-Ｅ]{1,5})\s*[)）]/) || stem.match(/([A-E]{1,5})$/);
      answerValue = inline?.[1] || '';
    }
    stem = stem.replace(/[（(]\s*[A-Ea-eＡ-Ｅ]{1,5}\s*[)）]/g,'（ ）').replace(/([\u4e00-\u9fff])[A-E]{1,5}$/, '$1（ ）').replace(/[（(]\s*\d+(?:\.\d+)?\s*分\s*[)）]/g,'（ ）').replace(/[（(]\s*[)）]/g,'（ ）').trim();
    if(judgment)stem=stem.replace(/[，,]+$/,'');
    // Without explicit option letters, the document uses four paragraphs for
    // options. Earlier paragraphs are wrapped portions of the question stem.
    if (!judgment && matches.length && rows.length > 4 && !rows.some(isOption)) {
      stem += rows.slice(0,-4).join(''); rows=rows.slice(-4);
    }
    let options = [];
    for (let row of rows) {
      row = row.replace(/^[，,]+|[，,]+$/g,'').trim();
      if (!row || /^\d+[．.、]?$/.test(row)) continue;
      if (/^[.．]/.test(row) && options.length) {options[options.length-1]+=row;continue;}
      const chunks = optionChunks(row);
      for (let chunk of chunks) {
        chunk = chunk.replace(/^(?:[A-EＡ-Ｅ][.．、，:：\s]+)+/,'').trim();
        if (chunk) options.push(chunk);
      }
    }
    let answer = normalizeAnswer(answerValue);
    const issues = [];
    if (stem.replace(/[（）()\d.．\s]/g,'').length < 3 || options.length < 2 || options.length > 5 || /%40|成绩查询|考试名称/.test(raw)) {
      rejected.push({raw,reason:'题干或选项结构不完整'}); continue;
    }
    if (!answer.length) issues.push('原文未提供可对应的答案');
    if (answer.some(a=>a.charCodeAt(0)-65>=options.length)) issues.push('答案超出选项范围');
    if (matches.length > 1) issues.push('题段包含多处答案，需核对');
    const type = judgment ? 'judge' : answer.length > 1 ? 'multiple' : 'single';
    questions.push({id: `${bankId}-${questions.length+1}`,stem,options,answer,type,chapter:chapterFor(stem),raw,issues,sourceIndex:questions.length+1});
  }
  const seen = new Map(); let duplicateCount = 0;
  for (const q of questions) {
    const key = q.stem.replace(/[\s,.，。:：（）()]/g,'')+'|'+q.options.join('|').replace(/\s/g,'');
    if (seen.has(key)) { q.duplicateOf = seen.get(key); duplicateCount++; }
    else seen.set(key,q.id);
  }
  return {questions,report:{parsed:questions.length,ready:questions.filter(q=>!q.issues.length&&!q.duplicateOf).length,review:questions.filter(q=>q.issues.length).length,duplicates:duplicateCount,rejected:rejected.length},rejected};
}
