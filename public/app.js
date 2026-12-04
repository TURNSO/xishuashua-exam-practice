// Copyright (C) 2026 TURNSO. SPDX-License-Identifier: GPL-3.0-only
import {parseQuestions, CHAPTERS, chapterFor} from './parser.mjs';
import {normalizeJsonQuestions as normalizeBankQuestions, installBuiltinBank} from './json-import.mjs';
import {normalizeStudyScope,studyBankIds,questionsInScope} from './study-scope.mjs';
import {buildAiRequest} from './ai-request.mjs';
import {createLearningTools} from './learning-tools.mjs';

const $ = s=>document.querySelector(s);
const esc = s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons = {
 home:'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z',
 book:'M4 3h7a4 4 0 0 1 4 4v14a4 4 0 0 0-4-3H4z M20 3h-5 M20 3v15h-5',
 layers:'m12 3 10 5-10 5L2 8z M2 12l10 5 10-5 M2 16l10 5 10-5',
 pen:'m16 3 5 5-12 12-6 1 1-6z M14 5l5 5',
 wrong:'M9 3H5v18h14V7l-4-4z M9 12l6 6 M15 12l-6 6',
 star:'m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z',
 chart:'M4 3v18h17 M8 16v-4 M13 16V8 M18 16V5',
 settings:'M9 3h6l1 3 3 1 2 5-2 5-3 1-1 3H9l-1-3-3-1-2-5 2-5 3-1z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 chevron:'m9 5 7 7-7 7', arrow:'M4 12h16 M14 6l6 6-6 6', plus:'M12 5v14 M5 12h14',
 search:'M21 21l-5-5 M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0',
 bell:'M5 8a7 7 0 0 1 14 0v7l2 3H3l2-3z M9 21h6',
 flame:'M12 2c2 6 7 7 7 13a7 7 0 0 1-14 0c0-3 2-5 4-7 0 4 2 4 2 6 3-4 2-8 1-12z',
 target:'M21 12a9 9 0 1 1-9-9 M17 12a5 5 0 1 1-5-5 M12 12l9-9 M16 3h5v5',
 clock:'M12 7v5l3 2 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
 check:'m5 12 4 4L19 6', cross:'m6 6 12 12 M18 6 6 18',
 upload:'M12 16V3 M7 8l5-5 5 5 M4 15v6h16v-6', download:'M12 3v13 M7 11l5 5 5-5 M4 19v3h16v-3',
 file:'M14 2H4v20h16V8z M14 2v6h6 M8 13h8 M8 17h6',
 spark:'m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3z M20 2v4 M18 4h4',
 shuffle:'M3 5h3l12 14h3 M17 15l4 4-4 4 M3 19h3l4-5 M14 9l4-4h3 M17 1l4 4-4 4',
 trophy:'M8 3h8v8a4 4 0 0 1-8 0z M8 5H3v4a4 4 0 0 0 5 4 M16 5h5v4a4 4 0 0 1-5 4 M12 15v6 M8 21h8',
 calendar:'M4 5h16v16H4z M8 2v6 M16 2v6 M4 11h16',
 folder:'M3 5h7l2 3h9v13H3z', logout:'M9 3H3v18h6 M10 12h11 M16 7l5 5-5 5',
 eye:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12 M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 trash:'M3 6h18 M9 6V3h6v3 M5 6l1 15h12l1-15 M10 10v7 M14 10v7',
 moon:'M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10', help:'M9 8a3 3 0 1 1 4 3c-1 1-1 1-1 3 M12 18h.01 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
 menu:'M4 6h16 M4 12h16 M4 18h16', leaf:'M20 3C5 2 2 8 5 15s15 3 15-12z M4 21l11-12',
 refresh:'M20 7A9 9 0 1 0 21 15 M20 2v6h-6', save:'M4 3h13l4 4v14H3V3z M7 3v7h10V3 M7 21v-7h10v7',
 volume:'M3 9h4l5-5v16l-5-5H3z M16 8a6 6 0 0 1 0 8 M19 5a10 10 0 0 1 0 14'
};
const icon=(name,size=20)=>`<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[name]||icons.book}"/></svg>`;
const btn=(action,label,cls='btn',attrs='')=>`<button class="${cls}" data-action="${action}" ${attrs}>${label}</button>`;
const tag=(text,cls='')=>`<span class="tag ${cls}">${esc(text)}</span>`;
const dateKey=(date=new Date())=>`${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
const labelType=t=>({single:'单选题',multiple:'多选题',judge:'判断题'}[t]||'单选题');
const id=()=>crypto.randomUUID?.()||'xss-'+Date.now().toString(36)+'-'+[...crypto.getRandomValues(new Uint8Array(10))].map(n=>n.toString(16).padStart(2,'0')).join('');
let state, db, page='home', bankFilter='all', typeFilter='all', statusFilter='all', search='', listLimit=30, selected=[], sessionResult=false, modalData=null, toastTimer, saveTimer, pendingAi=new Set(), practiceTab='explain';
const chatDrafts=new Map();
let config={baseUrl:'https://api.openai.com/v1',model:'gpt-4o-mini',key:'',remember:false,...JSON.parse(localStorage.getItem('xss-config')||'{}')};
config.key=sessionStorage.getItem('xss-key')||config.key||'';
const defaults=()=>({version:1,theme:'blue',studyBankId:null,studyMixEnabled:false,studyMixIds:[],banks:[],records:{},history:[],materials:[],sessions:[],activeSession:null,goal:20,name:'同学',examSize:20,examMinutes:30});
const allQuestions=()=>state.banks.flatMap(b=>b.questions.map(q=>({...q,bankId:b.id,bankName:b.name})));
const readyQuestions=()=>allQuestions().filter(q=>!q.issues?.length&&!q.duplicateOf);
const record=qid=>state.records[qid]||{};
const todayHistory=()=>state.history.filter(h=>h.date===dateKey());
const scopedReady=()=>questionsInScope(readyQuestions(),state);
const scopedHistory=()=>{const ids=new Set(questionsInScope(allQuestions(),state).map(q=>q.id));return state.history.filter(h=>ids.has(h.qid));};
const dueQuestions=()=>scopedReady().filter(q=>record(q.id).due && record(q.id).due<=Date.now());
const wrongQuestions=()=>scopedReady().filter(q=>record(q.id).wrong);
const favoriteQuestions=()=>questionsInScope(allQuestions(),state).filter(q=>record(q.id).favorite);
const correctRate=h=>h.length?Math.round(h.filter(x=>x.correct).length/h.length*100):0;
function streak(){const h=scopedHistory();let n=0,d=new Date();if(!h.some(h=>h.date===dateKey(d)))d.setDate(d.getDate()-1);while(h.some(h=>h.date===dateKey(d))){n++;d.setDate(d.getDate()-1);}return n;}
function showToast(message){$('#toast').textContent=message;$('#toast').classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('visible'),3400);}
function openDb(){return new Promise((resolve,reject)=>{const req=indexedDB.open('xishuashua',1);req.onupgradeneeded=()=>req.result.createObjectStore('data');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
function readData(){return new Promise((resolve,reject)=>{const req=db.transaction('data').objectStore('data').get('state');req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
async function persist(){clearTimeout(saveTimer);return new Promise((resolve,reject)=>{try {const tx=db.transaction('data','readwrite');tx.objectStore('data').put(state,'state');tx.oncomplete=resolve;tx.onerror=()=>{showToast('保存失败：存储空间不足，请导出学习数据备份。');reject(tx.error);};}catch(e){reject(e);}});}
function save(){clearTimeout(saveTimer);saveTimer=setTimeout(()=>persist().catch(()=>{}),120);}
const getQuestion=qid=>allQuestions().find(q=>q.id===qid);
const getBank=bid=>state.banks.find(b=>b.id===bid);
function setRecord(qid,patch){state.records[qid]={...record(qid),...patch};save();}
function headerTitles(){return {home:['学习概览','今天，也离目标近一点'],library:['我的题库','把知识，装进你的口袋'],practice:['开始刷题','专注此刻的每一道题'],mistakes:['错题本','每个错题，都是进步的线索'],favorites:['我的收藏','值得反复琢磨的好题'],stats:['学习统计','看见努力留下的足迹'],materials:['知识点与资料','让每一份资料都学有所用'],settings:['设置','打造你的专属学习空间']}[page]||['习刷刷',''];}
function render(){
  normalizeStudyScope(state);
  applyTheme();
  bankFilter=state.studyMixEnabled?'all':state.studyBankId;
  if(page==='practice')history.replaceState(null,'','#practice');
  const [title]=headerTitles();
  document.title=title+' · 习刷刷';
  const nav=[['home','home','学习概览'],['library','layers','我的题库'],['practice','pen','开始刷题'],['mistakes','wrong','错题本'],['favorites','star','我的收藏'],['materials','folder','知识点与资料'],['stats','chart','学习统计']];
  $('#app').innerHTML=`<aside class="sidebar"><a href="#home" class="brand"><img src="./icon.svg" alt=""><span>习刷刷<span class="brand-en">XISHUASHUA</span></span></a><span class="nav-caption">我的学习空间</span><nav>${nav.map(([key,i,label])=>`<button class="nav-item ${page===key?'active':''}" data-action="nav" data-page="${key}">${icon(i)}<span>${label}</span>${key==='mistakes'&&wrongQuestions().length?`<span class="nav-count">${wrongQuestions().length}</span>`:''}${key==='practice'?'<span class="nav-dot"></span>':''}</button>`).join('')}</nav><div class="sidebar-bottom"><div class="growth-card"><span class="growth-icon">${icon('leaf',23)}</span><strong>小小积累，大大进步</strong><p>每天 ${state.goal} 题，让知识生根发芽。</p>${btn('plan','调整学习计划 '+icon('arrow',15),'text-btn')}</div>${btn('nav',icon('settings')+'<span>设置</span>','nav-item '+(page==='settings'?'active':''),'data-page="settings"')}<div class="sidebar-foot">习刷刷 v1.2.0 <span>by TURNSO</span></div></div></aside><div class="workspace"><header class="topbar"><div class="top-left">${btn('menu',icon('menu'),'icon-btn mobile-menu','aria-label="展开菜单"')}<span class="crumb">我的学习空间</span>${icon('chevron',13)}<strong>${title}</strong></div><div class="top-actions"><button class="search-trigger" data-action="search">${icon('search',17)}<span>搜索题目、资料</span><kbd>⌘ K</kbd></button><button class="icon-btn notification" data-action="reviews" aria-label="复习提醒">${icon('bell')}${dueQuestions().length?'<i></i>':''}</button><button class="avatar" data-action="nav" data-page="settings" aria-label="个人设置">${esc(state.name.slice(0,1))}</button></div></header><main id="main">${page==='home'?homeView():page==='library'?libraryView():page==='practice'?practiceView():page==='mistakes'||page==='favorites'?collectionView():page==='stats'?statsView():page==='materials'?materialsView():settingsView()}</main><footer class="page-footer"><span>一步一步，学有所成。</span><span>© 2026 TURNSO · GPL-3.0</span></footer></div><nav class="bottom-nav">${nav.slice(0,5).map(([key,i,label])=>`<button data-action="nav" data-page="${key}" class="${page===key?'active':''}">${icon(i,20)}<span>${key==='home'?'首页':key==='library'?'题库':key==='practice'?'刷题':label}</span></button>`).join('')}</nav>`;
  if(page==='practice'&&state.activeSession){const s=state.activeSession;selected=[...(s.answers[s.qids[s.index]]?.selected||[])];updateTimer();}
}
function pageHeading(title,subtitle,actions=''){return `<div class="page-heading"><div><h1>${title}</h1><p>${subtitle}</p></div><div class="heading-actions">${actions}</div></div>`;}
function homeView(){
  const history=scopedHistory(),today=history.filter(h=>h.date===dateKey()),qs=scopedReady(),done=qs.filter(q=>record(q.id).attempts).length;
  return `${pageHeading('今天学什么？','选好题库，专注完成一组练习。',btn('nav',icon('settings',17),'icon-btn','data-page="settings" aria-label="设置"'))}${scopeBar()}
  <section class="hero focus-hero"><div><span class="eyebrow">今日目标</span><h2>${today.length}<small> / ${state.goal} 题</small></h2><p>${today.length>=state.goal?'目标已完成，可以继续巩固。':'还差 '+Math.max(0,state.goal-today.length)+' 题完成今日目标'}</p></div><div class="focus-start">${btn('daily','开始学习 '+icon('arrow',18),'btn primary')}<span>${esc(scopeName())}</span></div><div class="progress-track"><i style="width:${Math.min(100,today.length/state.goal*100)}%"></i></div></section>
  <section class="metrics"><div class="metric"><span class="metric-icon blue">${icon('book')}</span><div><span>已学题目</span><strong>${done}<small>/ ${qs.length}</small></strong></div></div><div class="metric"><span class="metric-icon lilac">${icon('target')}</span><div><span>当前题库正确率</span><strong>${history.length?correctRate(history):'—'}<small>${history.length?'%':''}</small></strong></div></div><div class="metric"><span class="metric-icon amber">${icon('refresh')}</span><div><span>到期复习</span><strong>${dueQuestions().length}<small>题</small></strong></div></div></section>
  <section class="section-block"><div class="section-head"><h2>练习方式</h2></div><div class="mode-grid">${modeCard('sequence','book','顺序练习','逐题掌握','blue')}${modeCard('random','shuffle','随机练习','查漏补缺','lilac')}${modeCard('review','refresh','到期复习',dueQuestions().length+' 题待复习','amber')}${modeCard('exam','clock','模拟考试','限时检验','blue')}</div></section>
  <section class="section-block"><div class="section-head"><h2>我的题库</h2>${btn('import',icon('plus',15)+' 导入题库','text-btn')}</div><div class="bank-grid">${state.banks.map(b=>bankCard(b)).join('')}</div></section>`;
}
function modeCard(mode,i,title,sub,color,badge=''){return `<button class="mode-card" data-action="start" data-mode="${mode}"><span class="mode-icon ${color}">${icon(i,23)}</span>${badge?`<span class="mode-badge">${badge}</span>`:''}<strong>${title}</strong><p>${sub}</p><span class="mode-arrow">${icon('arrow',17)}</span></button>`;}
function bankCard(b){const qs=b.questions.filter(q=>!q.issues?.length&&!q.duplicateOf),done=qs.filter(q=>record(q.id).attempts).length;return `<article class="bank-card"><div class="book-cover"><small>学习题库</small><strong>${b.name.includes('马克思')?'马克思主义<br>基本原理':esc(b.name.slice(0,12))}</strong><span>${esc(b.name.includes('马克思')?'MARXISM':'STUDY NOTES')}</span><div class="cover-orbit"></div></div><div class="bank-info">${tag(b.id==='mayuan'?'期末备考':'我的题库','sage-tag')}<h3>${esc(b.name)}</h3><p>${qs.length} 道可练习 · ${[...new Set(qs.map(q=>labelType(q.type)))].join(' / ')}</p><div class="progress-track"><i style="width:${qs.length?done/qs.length*100:0}%"></i></div><div class="bank-bottom"><span>已学习 ${done} / ${qs.length} 题</span>${btn('bank-study','继续学习 '+icon('chevron',13),'text-btn',`data-id="${esc(b.id)}"`)}</div></div></article>`;}
function bankOptions(){return `${state.studyMixEnabled?'<option value="all" selected>已选混搭题库</option>':''}${state.banks.map(b=>`<option value="${esc(b.id)}" ${!state.studyMixEnabled&&state.studyBankId===b.id?'selected':''}>${esc(b.name)}</option>`).join('')}`;}
function questionList(qs,emptyText='这里还没有题目'){return qs.length?`<div class="question-list">${qs.slice(0,listLimit).map(q=>`<article class="question-row"><div class="question-row-top">${tag(labelType(q.type),q.type==='multiple'?'blue-tag':'sage-tag')}<span>${esc(q.chapter)}</span>${q.issues?.length?tag('待核对','amber-tag'):q.duplicateOf?tag('重复题',''):''}<button class="icon-btn favorite ${record(q.id).favorite?'is-favorite':''}" data-action="favorite" data-id="${esc(q.id)}" aria-label="${record(q.id).favorite?'取消收藏':'收藏题目'}">${icon('star',18)}</button></div><button class="question-stem-link" data-action="inspect" data-id="${esc(q.id)}">${esc(q.stem)}</button><div class="question-row-bottom"><span>${esc(q.bankName||'')} · ${record(q.id).attempts?'已练 '+record(q.id).attempts+' 次':'未练习'}</span><div>${btn('edit','编辑','text-btn muted',`data-id="${esc(q.id)}"`)}${btn('single-study','去练习 '+icon('arrow',14),'text-btn',`data-id="${esc(q.id)}" ${q.issues?.length||q.duplicateOf?'disabled':''}`)}</div></div></article>`).join('')}</div>${qs.length>listLimit?btn('load-more','加载更多（剩余 '+(qs.length-listLimit)+' 题）','btn load-more'):''}`:empty(icon('book',34),emptyText,'先从一次新的练习开始。',btn('start','开始刷题','btn primary','data-mode="random"'));}
function empty(image,title,sub,action=''){return `<div class="empty-state"><span>${image}</span><h3>${title}</h3><p>${sub}</p>${action}</div>`;}
function filters(extra=''){return `<div class="filters"><label class="input-search">${icon('search',17)}<input id="list-search" placeholder="搜索题干、考点…" value="${esc(search)}"></label><select id="bank-filter" aria-label="筛选题库">${bankOptions()}</select><select id="type-filter" aria-label="筛选题型"><option value="all">全部题型</option>${['single','multiple','judge'].map(t=>`<option value="${t}" ${typeFilter===t?'selected':''}>${labelType(t)}</option>`).join('')}</select>${extra}</div>`;}
function filterQuestions(qs){return qs.filter(q=>studyBankIds(state).includes(q.bankId)&&(typeFilter==='all'||q.type===typeFilter)&&(!search||[q.stem,q.chapter,...q.options].join('').toLowerCase().includes(search.toLowerCase())));}
function libraryView(){const qs=filterQuestions(allQuestions()).filter(q=>statusFilter==='all'||statusFilter==='review'&&q.issues?.length||statusFilter==='ready'&&!q.issues?.length&&!q.duplicateOf||statusFilter==='duplicate'&&q.duplicateOf);return `${pageHeading('我的题库','选择题库后练习，也可以导入自己的题目。',btn('import',icon('plus',17)+' 导入题库','btn primary'))}${scopeBar()}<div class="library-banks">${state.banks.map(b=>`<div class="card library-bank"><div class="mini-book">${icon('book',25)}</div><div><h3>${esc(b.name)}</h3><p>${b.questions.length} 道已识别 · ${b.questions.filter(q=>q.issues?.length).length} 道待核对</p></div><div class="library-bank-actions">${btn('bank-study','选用并练习','text-btn',`data-id="${esc(b.id)}"`)}${btn('bank-report','导入报告','text-btn muted',`data-id="${esc(b.id)}"`)}${btn('bank-export',icon('download',16),'icon-btn',`data-id="${esc(b.id)}" aria-label="导出题库"`)}${btn('bank-delete',icon('trash',16),'icon-btn',`data-id="${esc(b.id)}" aria-label="删除题库"`)}</div></div>`).join('')}</div><section class="card"><div class="tabbar">${[['all','全部题目'],['ready','可练习'],['review','待核对'],['duplicate','重复题']].map(([key,l])=>btn('status-tab',l,'tab '+(statusFilter===key?'active':''),`data-status="${key}"`)).join('')}<span>${qs.length} 题</span>${btn('new-question',icon('plus',15)+' 手动添加','text-btn')}</div>${filters()}${questionList(qs,'没有找到匹配的题目')}</section>`;}
function collectionView(){const wrong=page==='mistakes',qs=filterQuestions(wrong?wrongQuestions():favoriteQuestions());return `${pageHeading(wrong?'错题本':'收藏题目',wrong?'答错的题会自动收录，连续答对两次后移出错题本。':'收藏重点与易混淆的题目，随时回来练习。',btn('start',icon(wrong?'refresh':'star',17)+' '+(wrong?'巩固全部错题':'练习收藏题'),'btn primary',`data-mode="${wrong?'wrong':'favorite'}"`))}${scopeBar()}<div class="collection-overview"><span class="metric-icon ${wrong?'peach':'amber'}">${icon(wrong?'wrong':'star',27)}</span><div><strong>${qs.length}<small> 道${wrong?'待巩固':'已收藏'}</small></strong><p>${wrong?'每一次纠错，都在拉近你和目标的距离。':'认真收藏，也记得常常回顾。'}</p></div></div><section class="card">${filters()}${questionList(qs,wrong?'还没有待巩固的错题':'还没有收藏题目')}</section>`;}
function practiceView(){
  if(state.activeSession&&!sessionResult&&state.activeSession.qids.every(qid=>studyBankIds(state).includes(getQuestion(qid)?.bankId)))return activePracticeView();
  if(sessionResult)return resultView();
  return `${pageHeading('开始练习','以下练习仅使用当前选择的题库。')}${scopeBar()}<div class="practice-modes">${modeCard('sequence','book','顺序练习','按照原文顺序，逐题学习','sage')}${modeCard('random','shuffle','随机刷题','随机抽取 20 题，查漏补缺','blue')}${modeCard('review','refresh','智能复习',dueQuestions().length+' 题已到复习时间','amber')}${modeCard('exam','trophy','模拟考试','计时作答，交卷后统一判分','lilac')}</div><section class="card chapters-card"><div class="section-head"><h2>按章节练习</h2><select id="bank-filter" aria-label="选择题库">${bankOptions()}</select></div><p class="muted small">章节根据题干关键词自动归类，可在题目编辑中调整。</p>${CHAPTERS.map((c,i)=>{const qs=scopedReady().filter(q=>q.chapter===c),done=qs.filter(q=>record(q.id).attempts).length;return `<button class="chapter-row" data-action="chapter-study" data-chapter="${esc(c)}" ${!qs.length?'disabled':''}><span class="chapter-num">${String(i+1).padStart(2,'0')}</span><div><h3>${c}</h3><span>${qs.length} 题 · 已学习 ${done} 题</span></div><div class="chapter-progress"><div class="progress-track"><i style="width:${qs.length?done/qs.length*100:0}%"></i></div><small>${qs.length?Math.round(done/qs.length*100):0}%</small></div>${icon('chevron',18)}</button>`;}).join('')}</section>`;
}
function sessionQuestions(){return state.activeSession.qids.map(getQuestion).filter(Boolean);}
function activePracticeView(){const s=state.activeSession,q=getQuestion(s.qids[s.index]);if(!q){state.activeSession=null;save();return practiceView();}const ans=s.answers[q.id],submitted=!!ans?.submitted,showAnswer=submitted&&s.mode!=='exam',r=record(q.id);const chosen=ans?.selected||[],answerCorrect=chosen.join('')===q.answer.join('');return `<div class="practice-top"><div>${btn('leave-practice',icon('chevron',16)+' 返回','text-btn back-btn')}<span class="divider"></span><strong>${esc(s.title)}</strong>${tag(s.mode==='exam'?'模拟考试':'专注练习','sage-tag')}</div><div class="practice-top-right"><span id="session-timer">${icon('clock',16)} <b>00:00</b></span>${s.mode==='exam'?btn('finish-exam','交卷','btn primary small-btn'):btn('finish-practice','结束练习','btn small-btn')}</div></div><div class="practice-progress"><i style="width:${Object.keys(s.answers).filter(k=>s.answers[k].submitted).length/s.qids.length*100}%"></i></div><div class="practice-layout"><section class="card question-card"><div class="question-meta">${tag(labelType(q.type),'sage-tag')}<span title="${esc(q.bankName)}">${esc(q.bankName)} · ${esc(q.chapter)}</span><span class="question-number"><strong>${String(s.index+1).padStart(2,'0')}</strong> / ${s.qids.length}</span></div><h1 class="practice-stem">${esc(q.stem)}</h1><p class="answer-hint">${q.type==='multiple'?'请选择所有正确选项，完成后提交答案。':q.type==='judge'?'请判断下列说法是否正确。':'请选择一个最符合题意的选项。'}</p><div class="options">${q.options.map((o,i)=>{const letter=String.fromCharCode(65+i),correct=q.answer.includes(letter),isChosen=chosen.includes(letter);return `<button data-action="choose" data-letter="${letter}" class="option ${isChosen?'selected':''} ${showAnswer&&correct?'correct':''} ${showAnswer&&isChosen&&!correct?'incorrect':''}" ${submitted&&s.mode!=='exam'?'disabled':''}><span class="option-letter">${q.type==='judge'?icon(i===0?'check':'cross',18):letter}</span><span>${esc(o)}</span>${showAnswer&&correct?icon('check',20):showAnswer&&isChosen?icon('cross',20):isChosen?'<span class="selection-dot"></span>':''}</button>`;}).join('')}</div><div class="question-tools"><div>${btn('favorite',icon('star',18)+' '+(r.favorite?'已收藏':'收藏'),'text-btn '+(r.favorite?'is-favorite':'muted'),`data-id="${esc(q.id)}"`)}${s.mode==='exam'?'':btn('question-note',icon('pen',17)+' 笔记','text-btn muted',`data-id="${esc(q.id)}"`)+btn('raw-question',icon('file',17)+' 原题','text-btn muted',`data-id="${esc(q.id)}"`)}</div><span class="keyboard-hint">1–${q.options.length} 选择 · Enter 提交 / 下一题</span></div>${showAnswer?`<div class="answer-feedback ${answerCorrect?'success':'error'}"><span>${icon(answerCorrect?'check':'cross',19)}</span><div><strong>${answerCorrect?'回答正确，继续保持！':'没关系，记住这个知识点。'}</strong><p>参考答案 <b>${q.type==='judge'?q.options[q.answer[0].charCodeAt(0)-65]:q.answer.join('、')}</b><span>你的答案 ${q.type==='judge'?(q.options[chosen[0]?.charCodeAt(0)-65]||'未作答'):chosen.join('、')||'未作答'}</span></p></div></div>`:''}<div class="practice-bottom">${btn('previous',icon('chevron',16)+' 上一题','btn previous-btn',s.index===0?'disabled':'')}<span>${submitted?'已保存本题作答':'每一次思考都值得'}</span>${submitted?btn('next',s.index===s.qids.length-1?'查看练习结果':'下一题 '+icon('arrow',17),'btn primary'):btn('submit-answer',s.mode==='exam'?'保存答案并继续':'提交答案 '+icon('arrow',17),'btn primary',!chosen.length?'disabled':'')}</div></section><aside class="practice-aside"><section class="card answer-sheet"><div class="section-head"><h2>答题卡</h2><span>${Object.values(s.answers).filter(a=>a.submitted).length} / ${s.qids.length}</span></div><div class="answer-grid">${s.qids.map((qid,i)=>{const a=s.answers[qid],status=a?.submitted?(s.mode==='exam'?'answered':a.correct?'right':'wrong'):'';return btn('jump',String(i+1),'answer-cell '+status+(s.index===i?' current':''),`data-index="${i}"`);}).join('')}</div><div class="sheet-legend"><span><i class="dot green"></i>已${s.mode==='exam'?'答':'答对'}</span>${s.mode!=='exam'?'<span><i class="dot red"></i>答错</span>':''}<span><i class="dot gray"></i>未答</span></div></section><section class="card ai-card"><div class="ai-title"><span class="mini-icon sage">${icon('spark',20)}</span><div><h2>AI 解析</h2><span>解析与连续追问</span></div><i class="${config.key?'connected':'offline'}"></i></div>${s.mode==='exam'?`<div class="ai-placeholder">${icon('trophy',28)}<p>考试进行中<br>交卷后可逐题查看解析</p></div>`:`<div class="ai-tabs">${btn('ai-tab','题目解析','tab '+(practiceTab==='explain'?'active':''),'data-tab="explain"')}${btn('ai-tab','我的笔记','tab '+(practiceTab==='note'?'active':''),'data-tab="note"')}</div>${practiceTab==='note'?`<textarea class="note-input" id="inline-note" data-id="${esc(q.id)}" placeholder="记录你的理解，或容易混淆的知识点…">${esc(r.note||'')}</textarea><span class="autosave-label">笔记自动保存</span>`:r.ai?`<div class="ai-response">${formatAi(r.ai)}</div><small class="ai-disclaimer">AI 生成内容，请结合教材核对。</small>${btn('ai-explain','重新解析','text-btn',`data-id="${esc(q.id)}"`)}${aiDiscussion(q)}`:`<div class="ai-placeholder">${icon('spark',31)}<strong>理解这道题</strong><p>梳理核心考点，逐项拆解选项<br>再配一个好记的口诀。</p>${btn('ai-explain',pendingAi.has(q.id)?'正在思考…':'生成 AI 解析 '+icon('spark',15),'btn primary',`data-id="${esc(q.id)}" ${pendingAi.has(q.id)?'disabled':''}`)}${!config.key?'<small>首次使用，请先配置 API</small>':''}</div>`}`}</section></aside></div>`;}
function formatAi(text){return esc(text).replace(/^###?\s+(.+)$/gm,'<h4>$1</h4>').replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>').replace(/\n/g,'<br>');}
function resultView(){const s=state.sessions.at(-1);if(!s){sessionResult=false;return practiceView();}const good=Object.values(s.answers).filter(a=>a.correct).length;return `${pageHeading('每一次认真，都有收获。','练习结果已保存，错题已自动加入错题本。')}<section class="card result-card"><span class="result-trophy">${icon('trophy',44)}</span><h2>${s.mode==='exam'?'模拟考试已完成':'本次练习已完成'}</h2><p>${esc(s.title)}</p><strong class="result-score">${Math.round(good/s.qids.length*100)}<small>分</small></strong><div class="result-metrics"><div><strong>${good}<small> / ${s.qids.length}</small></strong><span>答对题目</span></div><div><strong>${Object.values(s.answers).filter(a=>a.submitted&&!a.correct).length}</strong><span>答错题目</span></div><div><strong>${s.qids.length-Object.values(s.answers).filter(a=>a.submitted).length}</strong><span>未答题目</span></div><div><strong>${Math.max(1,Math.round((s.endedAt-s.startedAt)/60000))}<small>分钟</small></strong><span>本次用时</span></div></div><div class="result-actions">${btn('nav','返回学习概览','btn','data-page="home"')}${btn('result-wrong','再练本次错题','btn primary')}${btn('result-review','查看全部题目解析','btn')}</div></section><div class="result-detail"><h2>本次答题详情</h2>${s.qids.map((qid,i)=>{const q=getQuestion(qid),a=s.answers[qid];return q?`<button class="result-row" data-action="inspect" data-id="${esc(qid)}"><span class="result-index ${a?.correct?'good':'bad'}">${icon(a?.correct?'check':'cross',17)}</span><span>${i+1}. ${esc(q.stem)}</span>${tag(a?.submitted?(a.correct?'答对':'答错'):'未答',a?.correct?'sage-tag':'amber-tag')}${icon('chevron',17)}</button>`:'';}).join('')}</div>`;}
function statsView(){const h=scopedHistory(),ids=new Set(questionsInScope(allQuestions(),state).map(q=>q.id)),sessions=state.sessions.filter(s=>s.qids.every(qid=>ids.has(qid)));const days=Array.from({length:14},(_,i)=>{const d=new Date();d.setDate(d.getDate()-13+i);return {key:dateKey(d),day:d.getDate(),count:h.filter(x=>x.date===dateKey(d)).length};});const max=Math.max(state.goal,...days.map(d=>d.count));return `${pageHeading('学习统计','不必和别人比较，比昨天的自己多懂一点就好。',btn('backup',icon('download',16)+' 导出学习备份','btn'))}${scopeBar()}<section class="stats-metrics">${[['累计练习',h.length,'题','pen','sage'],['答题正确率',h.length?correctRate(h):'—',h.length?'%':'','target','blue'],['连续学习',streak(),'天','flame','amber'],['已掌握题目',scopedReady().filter(q=>record(q.id).streak>=2).length,'题','check','lilac']].map(([l,n,u,i,c])=>`<div class="card stat-tile"><span class="metric-icon ${c}">${icon(i,23)}</span><span>${l}</span><strong>${n}<small>${u}</small></strong></div>`).join('')}</section><div class="stats-layout"><section class="card chart-card"><div class="section-head"><h2>学习节奏</h2><span>最近 14 天</span></div><div class="bar-chart">${days.map(d=>`<div class="bar-column"><span>${d.count||''}</span><div class="bar-space"><i style="height:${Math.max(2,d.count/max*100)}%" title="${d.key}：${d.count} 题" class="${d.key===dateKey()?'today':''}"></i></div><small>${d.day}日</small></div>`).join('')}</div><p class="chart-note">${h.length?'每一根柱子，都是你认真学习的证明。':'还没有学习记录。完成第一道题，让进步开始被看见。'}</p></section><section class="card accuracy-card"><h2>题型掌握情况</h2>${['single','multiple','judge'].map(t=>{const hs=h.filter(x=>x.type===t);return `<div class="type-stat"><div><span>${labelType(t)}</span><strong>${hs.length?correctRate(hs)+'%':'暂无记录'}</strong></div><div class="progress-track"><i style="width:${correctRate(hs)}%"></i></div><small>累计作答 ${hs.length} 次</small></div>`;}).join('')}</section></div><section class="card history-card"><div class="section-head"><h2>最近练习</h2><span>共 ${sessions.length} 次完整练习</span></div>${sessions.length?sessions.slice(-10).reverse().map(s=>`<div class="history-row"><span class="mini-icon sage">${icon(s.mode==='exam'?'trophy':'pen',20)}</span><div><strong>${esc(s.title)}</strong><small>${new Date(s.endedAt).toLocaleString('zh-CN')} · ${s.qids.length} 题</small></div><strong>${Math.round(Object.values(s.answers).filter(a=>a.correct).length/s.qids.length*100)}<small> 分</small></strong></div>`).join(''):empty(icon('chart',30),'学习故事，正要开始','完成一次练习，就会在这里留下记录。')}</section>`;}
function materialsView(){return `${pageHeading('知识点与资料','导入知识点 → AI 解析 → 生成试卷 → 核对入库。',btn('import-material',icon('upload',17)+' 导入知识点','btn primary'))}<div class="material-intro"><span class="metric-icon sage">${icon('folder',26)}</span><div><h3>从理解知识，到独立做题</h3><p>支持 Word、TXT、Markdown 或直接粘贴。AI 解析提供概念、例子和易错点，出题可选择题量、题型与难度。</p></div></div>${state.materials.length?`<div class="materials-grid">${state.materials.map(m=>`<article class="card material-card"><div class="section-head"><span class="material-file">${icon('file',27)}</span>${btn('delete-material',icon('trash',17),'icon-btn',`data-id="${m.id}" aria-label="删除资料"`)}</div><h3>${esc(m.name)}</h3><p>${esc(m.analysis?.summary||m.text.slice(0,150))}</p><div class="material-meta">${m.text.length.toLocaleString()} 字 · ${m.analysis?'已解析 '+m.analysis.points.length+' 个知识点':'待解析'}</div><div class="material-actions">${btn('read-material','查看知识点','btn',`data-id="${m.id}"`)}${btn('learning-analyze','AI 解析','btn',`data-id="${m.id}"`)}${btn('generate-material','生成试卷','btn primary',`data-id="${m.id}"`)}</div></article>`).join('')}</div>`:`<section class="card">${empty(icon('folder',42),'先放进一份知识点','解析要点，再用一道道题检验理解。',btn('import-material','导入知识点 / 资料','btn primary'))}</section>`}`;}
function settingsView(){return `${pageHeading('设置','个人计划、AI 解析与数据管理，都在这里。')}${themePicker()}<section class="card about-card"><div><strong>习刷刷 · TURNSO</strong><p>GPL-3.0 开源 · v1.2.0</p></div>${btn('about-app','关于与开源协议','btn')}</section><div class="settings-layout"><section class="card settings-card"><div class="setting-title"><span class="mini-icon sage">${icon('spark',21)}</span><div><h2>AI 解析配置</h2><p>连接支持 OpenAI Chat Completions 格式的服务</p></div>${tag(config.key?'已填写配置':'未配置',config.key?'sage-tag':'')}</div><form id="config-form"><label>服务商<select id="provider"><option value="custom">自定义 / 当前配置</option><option value="openai">OpenAI</option><option value="deepseek">DeepSeek</option><option value="qwen">通义千问</option></select></label><label>API 地址<span class="field-hint">填写基础地址，包含 /v1（若服务商要求）</span><input id="api-base" type="url" required value="${esc(config.baseUrl)}" placeholder="https://api.openai.com/v1"></label><label>模型名称<input id="api-model" required value="${esc(config.model)}" placeholder="例如 deepseek-chat"></label><label>API Key<div class="password-field"><input id="api-key" type="password" required autocomplete="off" value="${esc(config.key)}" placeholder="输入你的 API Key">${btn('toggle-key',icon('eye',18),'icon-btn','type="button" aria-label="显示或隐藏 Key"')}</div></label><label class="check-label"><input id="remember-key" type="checkbox" ${config.remember?'checked':''}><span>在此浏览器记住 API Key</span></label><p class="field-note">默认仅保存在当前浏览器会话。勾选后将保存在本机浏览器存储中；解析题目时，题干与选项会发送至你配置的服务商。Android 版会直接请求该公网 HTTPS 地址，服务商需允许 WebView 跨域。API 调用可能产生费用。</p><div class="form-actions">${btn('test-api','测试连接','btn','type="button"')}<button type="submit" class="btn primary">${icon('save',16)} 保存配置</button></div><div id="connection-result" role="status"></div></form></section><div><section class="card settings-card"><div class="setting-title"><span class="mini-icon amber">${icon('target',21)}</span><div><h2>我的学习计划</h2><p>一点点，刚刚好</p></div></div><form id="profile-form"><label>怎么称呼你<input id="profile-name" maxlength="12" value="${esc(state.name)}" required></label><label>每日目标题数<input id="profile-goal" type="number" min="1" max="300" value="${state.goal}" required></label><button class="btn primary" type="submit">保存学习计划</button></form></section><section class="card settings-card data-card"><h2>学习数据</h2><p>数据保存在当前浏览器，换设备前记得备份。</p>${btn('backup',icon('download',17)+' 导出完整备份','btn full')}${btn('restore',icon('upload',17)+' 恢复学习备份','btn full')}<input id="restore-file" type="file" accept=".json" hidden><small>备份包含题库、作答记录、笔记和资料，不包含 API Key。</small></section></div></div>`;}

function navigate(next){page=next;sessionResult=false;search='';listLimit=30;render();window.scrollTo({top:0});history.replaceState(null,'','#'+next);$('.sidebar')?.classList.remove('opened');}
function randomize(qs){const a=[...qs];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function createSession(qs,mode,title){if(!qs.length){showToast(mode==='review'?'暂时没有到期题目，完成练习后会自动安排复习。':'当前没有符合条件的可练习题目。');return;}const begin=()=>{const bankIds=[...new Set(qs.map(q=>q.bankId))];const bankLabel=bankIds.length>1?'混搭练习':getBank(bankIds[0])?.name||'题目练习';state.activeSession={id:id(),mode,title:bankLabel+' · '+title,bankIds,qids:qs.map(q=>q.id),index:0,answers:{},startedAt:Date.now(),questionStartedAt:Date.now(),deadline:mode==='exam'?Date.now()+state.examMinutes*60000:null};sessionResult=false;page='practice';selected=[];practiceTab='explain';save();closeModal();render();window.scrollTo({top:0});};if(state.activeSession){showModal('有一份练习还在等你',`<p class="modal-description">「${esc(state.activeSession.title)}」尚未完成，可以继续练习，也可以保存结束后开始新的练习。</p><div class="modal-actions">${btn('resume','继续上次练习','btn primary')}${btn('replace-session','结束并开始新练习','btn')}</div>`);modalData={begin};}else begin();}
function start(mode,opts={}){
  if(opts.bankId)selectStudyBank(opts.bankId);
  let qs=scopedReady();
  if(mode==='review')qs=dueQuestions();
  if(mode==='wrong')qs=wrongQuestions();
  if(mode==='favorite')qs=favoriteQuestions().filter(q=>!q.issues?.length&&!q.duplicateOf);
  if(mode==='chapter')qs=qs.filter(q=>q.chapter===opts.chapter);
  if(mode==='daily'){
    const due=dueQuestions(),dueIds=new Set(due.map(q=>q.id));
    qs=[...due,...randomize(qs.filter(q=>!record(q.id).attempts)),...randomize(qs.filter(q=>record(q.id).attempts&&!dueIds.has(q.id)))];
    const today=scopedHistory().filter(h=>h.date===dateKey()).length;
    qs=[...new Map(qs.map(q=>[q.id,q])).values()].slice(0,Math.max(1,state.goal-today));
  }else if(mode==='random')qs=randomize(qs).slice(0,20);
  else if(mode==='exam'){if(!qs.length)return showToast('当前题库没有可练习题目。');showExamSetup(qs);return;}
  else qs=qs.slice(0,mode==='sequence'?50:100);
  const titles={sequence:'顺序练习',random:'随机练习',review:'到期复习',wrong:'错题巩固',favorite:'收藏练习',chapter:opts.chapter,daily:'今日学习'};
  createSession(qs,mode,titles[mode]);
}
function grade(q,selectedValues,s,elapsedSeconds){const old=record(q.id),correct=selectedValues.join('')===q.answer.join(''),streakCount=correct?(old.streak||0)+1:0;const due=Date.now()+(correct?[1,3,7,14,30][Math.min(4,streakCount-1)]*86400000:10*60000);const seconds=elapsedSeconds??Math.min(3600,Math.max(1,Math.round((Date.now()-(s.questionStartedAt||Date.now()))/1000)));state.records[q.id]={...old,attempts:(old.attempts||0)+1,correctCount:(old.correctCount||0)+(correct?1:0),streak:streakCount,wrong:correct?(streakCount>=2?false:!!old.wrong):true,due,lastAnswered:Date.now()};state.history.push({id:id(),qid:q.id,type:q.type,correct,selected:[...selectedValues],date:dateKey(),time:Date.now(),seconds,isNew:!old.attempts,sessionId:s.id});return correct;}
function submitAnswer(){const s=state.activeSession;if(!s)return;const q=getQuestion(s.qids[s.index]),a=s.answers[q.id];if(a?.submitted||!selected.length)return;s.answers[q.id]={selected:[...selected].sort(),submitted:true,seconds:Math.min(3600,Math.max(1,Math.round((Date.now()-s.questionStartedAt)/1000))),correct:s.mode==='exam'?null:grade(q,[...selected].sort(),s)};save();if(s.mode==='exam'){if(s.index<s.qids.length-1){s.index++;s.questionStartedAt=Date.now();selected=[];}else showToast('已保存全部答案，确认后可交卷。');}render();}
function finishSession(){const s=state.activeSession;if(!s)return;if(s.mode==='exam')for(const qid of s.qids){const a=s.answers[qid];if(a?.submitted){a.correct=grade(getQuestion(qid),a.selected,s,a.seconds);}}s.endedAt=Date.now();state.sessions.push({...s,answers:structuredClone(s.answers)});state.activeSession=null;sessionResult=true;page='practice';persist().catch(()=>{});closeModal();render();}
function updateTimer(){const s=state.activeSession;if(!s||page!=='practice'||sessionResult)return;const el=$('#session-timer b');if(!el)return;let seconds=Math.max(0,Math.floor((s.mode==='exam'?s.deadline-Date.now():Date.now()-s.startedAt)/1000));el.textContent=String(Math.floor(seconds/60)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');if(s.mode==='exam'&&seconds===0){finishSession();showToast('考试时间到，已自动交卷。');}}
setInterval(updateTimer,1000);

function showModal(title,content,wide=false){$('#modal-root').innerHTML=`<div class="modal-overlay"><section class="modal ${wide?'wide':''}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="modal-head"><h2>${title}</h2>${btn('close-modal',icon('cross',22),'icon-btn','aria-label="关闭弹窗"')}</div><div class="modal-body">${content}</div></section></div>`;document.body.classList.add('modal-open');setTimeout(()=>$('.modal input:not([type=file]),.modal textarea')?.focus(),50);}
function closeModal(){ learning.cancel(); $('#modal-root').innerHTML='';document.body.classList.remove('modal-open');modalData=null; }
function showExamSetup(qs){modalData={qs};showModal('来一次模拟考试',`<p class="modal-description">随机抽题，限时作答。交卷后统一判分，并将答错的题加入错题本。</p><form id="exam-form"><label>题目数量<input id="exam-count" type="number" min="1" max="${Math.min(100,qs.length)}" value="${Math.min(state.examSize,qs.length)}" required></label><label>考试时长（分钟）<input id="exam-time" type="number" min="1" max="180" value="${state.examMinutes}" required></label><p class="field-note">可抽取 ${qs.length} 道题。单选、多选、判断均等分计分，多选题须全部选对。</p><div class="modal-actions"><button type="submit" class="btn primary">${icon('trophy',17)} 开始考试</button></div></form>`);modalData={qs};}
function showPlan(){showModal('设置你的每日小目标',`<p class="modal-description">可持续的节奏，比短暂的冲刺更有力量。</p><form id="plan-form"><label>每日练习题数<input id="plan-goal" type="number" min="1" max="300" value="${state.goal}" required></label><div class="goal-presets">${[10,20,30,50].map(v=>btn('goal-preset',v+' 题','btn',`type="button" data-value="${v}"`)).join('')}</div><div class="modal-actions"><button type="submit" class="btn primary">保存计划</button></div></form>`);}
function reportView(b){const ready=b.questions.filter(q=>!q.issues?.length&&!q.duplicateOf).length,review=b.questions.filter(q=>q.issues?.length).length,dupes=b.questions.filter(q=>q.duplicateOf).length;showModal('题库导入报告',`<div class="report-name">${icon('file',25)}<div><strong>${esc(b.filename||b.name)}</strong><p>保留原题和原文参考答案，未用 AI 补写答案。</p></div></div><div class="report-grid"><div><strong>${b.questions.length}</strong><span>已识别</span></div><div><strong>${ready}</strong><span>去重后可练习</span></div><div><strong>${review}</strong><span>待核对</span></div><div><strong>${dupes}</strong><span>重复题</span></div></div><p class="field-note">待核对与重复题默认不加入练习。章节为关键词自动归类，可手动修改；自动归类与原文答案均可能有误。</p>${b.rejected?.length?`<details class="raw-details"><summary>${b.rejected.length} 个未能完整解析的题段（保留原文）</summary>${b.rejected.map(r=>`<pre>${esc(r.raw)}</pre>`).join('')}</details>`:''}<div class="modal-actions">${btn('close-modal','知道了','btn primary')}</div>`,true);}
function inspectQuestion(q){const r=record(q.id);showModal('题目详情',`<div class="detail-meta">${tag(labelType(q.type),'sage-tag')}<span>${esc(q.chapter)}</span>${q.issues?.length?tag('待核对','amber-tag'):''}</div><h3 class="detail-stem">${esc(q.stem)}</h3><div class="detail-options">${q.options.map((o,i)=>`<div class="${q.answer.includes(String.fromCharCode(65+i))?'is-correct':''}"><b>${String.fromCharCode(65+i)}</b><span>${esc(o)}</span></div>`).join('')}</div><p class="detail-answer">原文参考答案：<strong>${q.answer.join('、')||'未识别，请核对'}</strong></p>${q.issues?.length?`<p class="warning-note">${q.issues.map(esc).join('；')}</p>`:''}${r.note?`<div class="detail-note"><h4>我的笔记</h4><p>${esc(r.note)}</p></div>`:''}<div class="detail-ai" id="detail-ai">${r.ai?formatAi(r.ai):'<p>还没有 AI 解析，配置 API 后可生成。</p>'}</div>${aiDiscussion(q)}<div class="modal-actions">${btn('edit','编辑题目','btn',`data-id="${q.id}"`)}${btn('favorite',icon('star',16)+(r.favorite?'取消收藏':'收藏'),'btn',`data-id="${q.id}"`)}${btn('ai-explain',pendingAi.has(q.id)?'解析中…':icon('spark',16)+' AI 解析','btn primary',`data-id="${q.id}" ${pendingAi.has(q.id)?'disabled':''}`)}</div>`,true);modalData={inspectId:q.id};}
function showEditor(q){const isNew=!q;q=q||{stem:'',type:'single',chapter:CHAPTERS[0],options:['','','',''],answer:[]};showModal(isNew?'添加一道题目':'编辑题目',`<form id="question-form"><label>题干<textarea id="edit-stem" rows="3" required>${esc(q.stem)}</textarea></label><div class="form-two"><label>题型<select id="edit-type">${['single','multiple','judge'].map(t=>`<option value="${t}" ${q.type===t?'selected':''}>${labelType(t)}</option>`).join('')}</select></label><label>所属章节<select id="edit-chapter">${CHAPTERS.map(c=>`<option ${q.chapter===c?'selected':''}>${c}</option>`).join('')}</select></label></div>${isNew?`<label>加入题库<select id="edit-bank">${state.banks.map(b=>`<option value="${esc(b.id)}">${esc(b.name)}</option>`).join('')}</select></label>`:''}<label>选项<span class="field-hint">每行一个，2–5 个；判断题请填写「正确」「错误」</span><textarea id="edit-options" rows="5" required>${esc(q.options.join('\n'))}</textarea></label><label>参考答案<span class="field-hint">单选填 A，多选填 AC；判断题 A 为正确，B 为错误</span><input id="edit-answer" value="${esc(q.answer.join(''))}" pattern="[A-Ea-e]{1,5}" required></label><label class="check-label"><input type="checkbox" id="edit-confirm" required><span>我已核对题干、选项与答案</span></label><div class="modal-actions"><button class="btn primary" type="submit">保存题目</button></div></form>`,true);modalData={editId:isNew?null:q.id};}

function directAiUrl(baseUrl){const base=new URL(baseUrl);if(base.protocol!=='https:')throw new Error('AI 地址需要使用 HTTPS。');base.pathname=base.pathname.replace(/\/+$/,'').replace(/\/chat\/completions$/,'')+'/chat/completions';base.search='';base.hash='';return base.toString();}
const nativeAiPending=new Map();
async function nativeAi(payload,signal){
  if(signal?.aborted)throw new DOMException('已取消','AbortError');
  if(!window.XssAi)return null;
  if(!window.XssAi.onmessage)window.XssAi.onmessage=event=>{
    let data;try{data=JSON.parse(event.data);}catch{return;}
    const pending=nativeAiPending.get(data.id);if(!pending)return;
    clearTimeout(pending.timer);nativeAiPending.delete(data.id);
    if(data.error)pending.reject(new Error(data.error));else pending.resolve(data);
  };
  return new Promise((resolve,reject)=>{
    const requestId=id();
    const timer=setTimeout(()=>{nativeAiPending.delete(requestId);reject(new Error('AI 请求超时，请稍后重试。'));},110000);
    nativeAiPending.set(requestId,{resolve,reject,timer});
    signal?.addEventListener('abort',()=>{clearTimeout(timer);nativeAiPending.delete(requestId);reject(new DOMException('已取消','AbortError'));},{once:true});
    try{window.XssAi.postMessage(JSON.stringify({id:requestId,url:directAiUrl(config.baseUrl),key:config.key,request:buildAiRequest({...payload,config})}));}
    catch(error){clearTimeout(timer);nativeAiPending.delete(requestId);reject(error);}
  });
}
async function directAi(payload,signal){
  const native=await nativeAi(payload,signal);
  let status,result;
  if(native){status=native.status;try{result=JSON.parse(native.body);}catch{throw new Error('服务商返回了无法识别的响应。');}}
  else{
    const response=await fetch(directAiUrl(config.baseUrl),{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+config.key},body:JSON.stringify(buildAiRequest({...payload,config})),signal:signal||AbortSignal.timeout(100000),redirect:'error'});
    status=response.status;try{result=await response.json();}catch{throw new Error('服务商返回了无法识别的响应。');}
  }
  if(status<200||status>=300)throw new Error(({401:'API Key 无效或已过期。',403:'该 API Key 没有访问权限。',404:'API 地址或模型不存在。',429:'请求过于频繁或额度不足。'})[status]||'服务商请求失败（HTTP '+status+'）。');
  const content=result.choices?.[0]?.message?.content;if(typeof content!=='string'||!content.trim())throw new Error('模型没有返回文本。');return content;
}
async function callAi(payload,options={}){
  if(location.hostname==='appassets.androidplatform.net')return directAi(payload,options.signal);
  const response=await fetch('./api/ai',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...payload,config}),signal:options.signal||AbortSignal.timeout(100000)});
  let result;try{result=await response.json();}catch{throw new Error('无法连接 AI 服务，请检查应用服务是否运行。');}
  if(!response.ok)throw new Error(result.error||'AI 请求失败，请稍后重试。');
  if(typeof result.content!=='string'||!result.content.trim())throw new Error('模型没有返回文本。');
  return result.content;
}
async function explain(qid){if(!config.key){closeModal();navigate('settings');showToast('请先配置 API 地址、模型和 Key。');return;}if(pendingAi.has(qid))return;const q=getQuestion(qid);if(!q)return;pendingAi.add(qid);const modalId=modalData?.inspectId;if(modalId)inspectQuestion(q);else if(page==='practice')render();try{const ai=await callAi({action:'explain',question:q,selected:state.activeSession?.answers[qid]?.selected||[]});setRecord(qid,{ai,aiAt:Date.now()});showToast('AI 解析已生成并保存。');}catch(e){showToast(e.message);}finally{pendingAi.delete(qid);if(modalData?.inspectId===qid)inspectQuestion(getQuestion(qid));else if(page==='practice')render();}}
function readConfigForm(){return {baseUrl:$('#api-base').value.trim().replace(/\/$/,''),model:$('#api-model').value.trim(),key:$('#api-key').value.trim(),remember:$('#remember-key').checked};}
function saveConfig(value){config=value;localStorage.setItem('xss-config',JSON.stringify({...config,key:config.remember?config.key:''}));sessionStorage.setItem('xss-key',config.key);}

function showImport(material=false){return learning.showImport(material);}
async function fileText(file){if(file.size>15*1024*1024)throw new Error('文件超过 15 MB，请拆分后导入。');if(/\.docx$/i.test(file.name)){const zip=await window.JSZip.loadAsync(await file.arrayBuffer());const entry=zip.file('word/document.xml');if(!entry)throw new Error('不是有效的 Word 文档。');const raw=await entry.async('string');if(raw.length>12_000_000)throw new Error('文档正文过大，请拆分导入。');const doc=new DOMParser().parseFromString(raw,'application/xml');if(doc.querySelector('parsererror'))throw new Error('Word 正文 XML 损坏，请重新另存为 DOCX。');return [...doc.getElementsByTagNameNS('*','p')].map(p=>[...p.getElementsByTagNameNS('*','t')].map(t=>t.textContent).join('')).join('\n');}if(!/\.(txt|md|json)$/i.test(file.name))throw new Error('暂不支持此文件格式，请转换为 DOCX、TXT 或 JSON。');return file.text();}
function normalizeJsonQuestions(data,bankId){return normalizeBankQuestions(data,bankId);}
async function processImport(){return learning.processImport();}
function previewBank(bank){return learning.previewBank(bank);}
function download(filename,data){const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
function readMaterial(mid){return learning.readMaterial(mid);}
async function generateMaterial(mid){return learning.generateSetup(mid);}

document.addEventListener('click',async event=>{
  const el=event.target.closest('[data-action]');if(!el||el.disabled)return;const action=el.dataset.action,qid=el.dataset.id;
  if(action==='theme'){state.theme=el.dataset.theme;save();render();return;}
  if(action==='mix-setup')return showMixSetup();
  if(action==='select-bank'){selectStudyBank(qid);render();return;}
  if(action==='quick-ask'){chatDrafts.set(qid,el.dataset.prompt);const input=$(`.ai-chat-form[data-qid="${qid}"] textarea`);if(input){input.value=el.dataset.prompt;input.focus();}return;}
  if(action==='about-app'){showModal('关于习刷刷',`<p class="modal-description">习刷刷 1.2.0<br>Copyright © 2026 TURNSO<br>GPL-3.0-only</p><p>本软件按 GPL 第 3 版发布，不提供任何担保。导入资料的版权由其各自权利人保留。</p><div class="modal-actions"><a class="btn" href="./LICENSE.txt" target="_blank" rel="noopener">查看完整 GPL 协议</a></div>`);return;}
  if(action==='nav')return navigate(el.dataset.page);
  if(action==='close-modal')return closeModal();
  if(action==='menu')return $('.sidebar').classList.toggle('opened');
  if(action==='daily')return start('daily');
  if(action==='start')return start(el.dataset.mode);
  if(action==='bank-study')return start('sequence',{bankId:qid});
  if(action==='chapter-study')return start('chapter',{chapter:el.dataset.chapter});
  if(action==='plan')return showPlan();
  if(action==='goal-preset')return $('#plan-goal').value=el.dataset.value;
  if(action==='import')return showImport();
  if(action==='import-material')return showImport(true);
  if(action==='preview-import')return processImport();
  if(action==='confirm-import'){const bank=modalData.bank;state.banks.push(bank);selectStudyBank(bank.id);for(const q of bank.questions)if(q.explanation)state.records[q.id]={ai:q.explanation,aiAt:Date.now()};await persist();closeModal();navigate('library');showToast('已导入 '+bank.questions.length+' 道题。');return;}
  if(action==='bank-report')return reportView(getBank(qid));
  if(action==='bank-export')return download(getBank(qid).name+'.json',getBank(qid));
  if(action==='bank-delete'){const bank=getBank(qid);showModal('删除题库',`<p class="modal-description">确定删除「${esc(bank.name)}」吗？此操作会移除该题库的题目、错题、收藏和笔记。建议先导出备份。</p><div class="modal-actions">${btn('close-modal','取消','btn')}${btn('confirm-delete-bank','确认删除','btn danger',`data-id="${qid}"`)}</div>`);return;}
  if(action==='confirm-delete-bank'){const qids=new Set(getBank(qid).questions.map(q=>q.id));state.banks=state.banks.filter(b=>b.id!==qid);for(const q of qids)delete state.records[q];state.history=state.history.filter(h=>!qids.has(h.qid));state.sessions=state.sessions.filter(s=>!s.qids.some(q=>qids.has(q)));if(state.activeSession?.qids.some(q=>qids.has(q)))state.activeSession=null;save();closeModal();render();showToast('题库已删除。');return;}
  if(action==='status-tab'){statusFilter=el.dataset.status;listLimit=30;render();return;}
  if(action==='load-more'){listLimit+=30;render();return;}
  if(action==='favorite'){const q=getQuestion(qid);setRecord(qid,{favorite:!record(qid).favorite});if(modalData?.inspectId)inspectQuestion(q);else render();return;}
  if(action==='inspect')return inspectQuestion(getQuestion(qid));
  if(action==='edit')return showEditor(getQuestion(qid));
  if(action==='new-question'){if(!state.banks.length)return showToast('请先导入一个题库。');return showEditor();}
  if(action==='single-study'){const q=getQuestion(qid);selectStudyBank(q.bankId);return createSession([q],'single','单题练习');}
  if(action==='choose'){const s=state.activeSession,q=getQuestion(s.qids[s.index]);if(s.answers[q.id]?.submitted&&s.mode!=='exam')return;if(q.type==='multiple')selected=selected.includes(el.dataset.letter)?selected.filter(v=>v!==el.dataset.letter):[...selected,el.dataset.letter].sort();else selected=[el.dataset.letter];s.answers[q.id]={selected:[...selected],submitted:false};save();render();return;}
  if(action==='submit-answer')return submitAnswer();
  if(action==='next'){const s=state.activeSession;if(s.index===s.qids.length-1){if(s.mode==='exam')return confirmFinish(true);finishSession();}else{s.index++;s.questionStartedAt=Date.now();save();render();}return;}
  if(action==='previous'||action==='jump'){const s=state.activeSession;s.index=action==='previous'?Math.max(0,s.index-1):Number(el.dataset.index);s.questionStartedAt=Date.now();save();render();return;}
  if(action==='finish-exam'||action==='finish-practice')return confirmFinish(action==='finish-exam');
  if(action==='confirm-finish')return finishSession();
  if(action==='leave-practice'){navigate('home');showToast('已保留练习进度，点击「开始刷题」继续。');return;}
  if(action==='resume'){const ids=[...new Set(state.activeSession.qids.map(qid=>getQuestion(qid)?.bankId).filter(Boolean))];if(ids.length===1)selectStudyBank(ids[0]);else{state.studyMixEnabled=true;state.studyMixIds=ids;save();}closeModal();page='practice';render();return;}
  if(action==='replace-session'){const begin=modalData.begin;finishSession();begin();return;}
  if(action==='ai-tab'){practiceTab=el.dataset.tab;render();return;}
  if(action==='ai-explain')return explain(qid);
  if(action==='question-note'){showModal('我的题目笔记',`<p class="modal-description">${esc(getQuestion(qid).stem)}</p><textarea id="modal-note" rows="8" placeholder="用自己的话，再理解一次…">${esc(record(qid).note||'')}</textarea><div class="modal-actions">${btn('save-note','保存笔记','btn primary',`data-id="${qid}"`)}</div>`);return;}
  if(action==='save-note'){setRecord(qid,{note:$('#modal-note').value});closeModal();render();showToast('笔记已保存。');return;}
  if(action==='raw-question'){showModal('原文题目',`<pre class="raw-text">${esc(getQuestion(qid).raw||'此题为手动添加题目，无导入原文。')}</pre>`);return;}
  if(action==='result-wrong'){const s=state.sessions.at(-1);return createSession(s.qids.filter(q=>s.answers[q]?.submitted&&!s.answers[q].correct).map(getQuestion).filter(Boolean),'wrong','本次错题巩固');}
  if(action==='result-review'){const s=state.sessions.at(-1);showModal('本次练习的题目',`<div class="result-question-links">${s.qids.map((q,i)=>getQuestion(q)?btn('inspect',(i+1)+'. '+esc(getQuestion(q).stem),'result-link',`data-id="${q}"`):'').join('')}</div>`,true);return;}
  if(action==='reviews'){showModal('你的复习提醒',`<div class="review-reminder"><span class="metric-icon sage">${icon('refresh',30)}</span><h3>${dueQuestions().length?'有 '+dueQuestions().length+' 道题到了复习时间':'暂时没有到期复习'}</h3><p>答对后按 1、3、7、14、30 天间隔安排复习；答错后 10 分钟再次提醒。</p><div class="modal-actions">${btn('close-modal','稍后再看','btn')}${btn('modal-review','开始复习','btn primary')}</div></div>`);return;}
  if(action==='modal-review'){closeModal();return start('review');}
  if(action==='toggle-key'){$('#api-key').type=$('#api-key').type==='password'?'text':'password';return;}
  if(action==='test-api'){if(!$('#config-form').reportValidity())return;const old=config;config=readConfigForm();el.disabled=true;el.textContent='连接中…';try{await callAi({action:'test'});$('#connection-result').innerHTML='<p class="connection-success">✓ 连接成功，模型可以正常回复。记得保存配置。</p>';}catch(e){$('#connection-result').innerHTML=`<p class="warning-note">${esc(e.message)}</p>`;}finally{config=old;el.disabled=false;el.textContent='测试连接';}return;}
  if(action==='backup')return download('习刷刷学习备份-'+dateKey()+'.json',{format:'xishuashua-backup',version:1,exportedAt:new Date().toISOString(),state});
  if(action==='restore')return $('#restore-file').click();
  if(action==='confirm-restore'){state=modalData.restored;await persist();closeModal();navigate('home');showToast('学习备份已恢复。');return;}
  if(action==='search'){showModal('搜索题目与资料',`<label class="input-search modal-search">${icon('search',20)}<input id="global-search" placeholder="输入题目、知识点或资料关键词…"></label><div id="search-results"><p class="search-empty">从 ${allQuestions().length} 道题与 ${state.materials.length} 份资料中搜索</p></div>`,true);return;}
  if(action==='delete-material'){showModal('删除学习资料',`<p class="modal-description">确认删除这份资料吗？由它生成并已导入的题库会保留。</p><div class="modal-actions">${btn('close-modal','取消','btn')}${btn('confirm-delete-material','删除资料','btn danger',`data-id="${qid}"`)}</div>`);return;}
  if(action==='confirm-delete-material'){state.materials=state.materials.filter(m=>m.id!==qid);save();closeModal();render();return;}
  if(action==='read-material')return readMaterial(qid);
  if(action==='generate-material')return generateMaterial(qid);
});
function confirmFinish(exam){const s=state.activeSession,answered=Object.values(s.answers).filter(a=>a.submitted).length;showModal(exam?'确认交卷？':'结束本次练习？',`<p class="modal-description">已完成 ${answered} / ${s.qids.length} 题。${exam?'未作答题目按 0 分计入总分，提交后不能修改。':'已答题目和学习进度都会保留，未答题目会标为未作答。'}</p><div class="modal-actions">${btn('close-modal','继续作答','btn')}${btn('confirm-finish',exam?'确认交卷':'保存并结束','btn primary')}</div>`);}

document.addEventListener('submit',async e=>{
  e.preventDefault();
  if(e.target.matches('.ai-chat-form'))return sendFollowup(e.target);
  if(e.target.id==='mix-form'){
    const ids=[...e.target.querySelectorAll('input:checked')].map(el=>el.value);
    if(ids.length<2)return showToast('混搭练习请至少选择两个题库。');
    state.studyMixEnabled=true;state.studyMixIds=ids;save();closeModal();render();return;
  }
  if(e.target.id==='config-form'){saveConfig(readConfigForm());showToast('AI 配置已保存。');render();}
  if(e.target.id==='profile-form'){state.name=$('#profile-name').value.trim()||'同学';state.goal=Number($('#profile-goal').value);save();render();showToast('学习计划已更新。');}
  if(e.target.id==='plan-form'){state.goal=Number($('#plan-goal').value);save();closeModal();render();showToast('每日目标已更新。');}
  if(e.target.id==='exam-form'){const qs=modalData.qs;state.examSize=Number($('#exam-count').value);state.examMinutes=Number($('#exam-time').value);closeModal();createSession(randomize(qs).slice(0,state.examSize),'exam','模拟考试 · '+state.examSize+' 题');}
  if(e.target.id==='question-form'){const options=$('#edit-options').value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean),type=$('#edit-type').value,answer=[...new Set($('#edit-answer').value.toUpperCase().match(/[A-E]/g)||[])].sort();if(options.length<2||options.length>5||answer.some(a=>a.charCodeAt(0)-65>=options.length))return showToast('请检查选项数量（2–5 个）和答案范围。');if(type!=='multiple'&&answer.length!==1)return showToast('单选和判断题只能设置一个正确答案。');if(type==='multiple'&&answer.length<2)return showToast('多选题需要至少两个正确答案。');if(type==='judge'&&options.length!==2)return showToast('判断题需要两个选项，按正确、错误排列。');const q=modalData.editId?getQuestion(modalData.editId):null;const patch={stem:$('#edit-stem').value.trim(),options,type,answer,chapter:$('#edit-chapter').value,issues:[]};if(q){const bank=getBank(q.bankId),original=bank.questions.find(v=>v.id===q.id);Object.assign(original,patch);delete original.duplicateOf;delete state.records[q.id]?.ai;delete state.records[q.id]?.aiChat;}else{const bank=getBank($('#edit-bank').value);bank.questions.push({id:id(),...patch,raw:'手动添加',sourceIndex:bank.questions.length+1});}save();closeModal();render();showToast('题目已保存。');}
});
document.addEventListener('input',e=>{
  if(e.target.matches('.ai-chat-input'))chatDrafts.set(e.target.dataset.id,e.target.value);
  if(e.target.id==='list-search'){const start=e.target.selectionStart;search=e.target.value;listLimit=30;render();$('#list-search')?.focus();$('#list-search')?.setSelectionRange(start,start);}
  if(e.target.id==='inline-note')setRecord(e.target.dataset.id,{note:e.target.value});
  if(e.target.id==='global-search'){const term=e.target.value.trim().toLowerCase();if(!term){$('#search-results').innerHTML='<p class="search-empty">输入关键词，找找你想学的内容。</p>';return;}const qs=questionsInScope(allQuestions(),state).filter(q=>[q.stem,q.chapter,...q.options].join('').toLowerCase().includes(term)),ms=state.materials.filter(m=>(m.name+m.text).toLowerCase().includes(term));$('#search-results').innerHTML=`<p class="search-result-count">找到 ${qs.length} 道题、${ms.length} 份资料</p>${qs.slice(0,25).map(q=>`<button class="search-result" data-action="inspect" data-id="${q.id}">${tag(labelType(q.type),'sage-tag')}<span>${esc(q.stem)}</span>${icon('chevron',16)}</button>`).join('')}${ms.slice(0,5).map(m=>`<button class="search-result" data-action="read-material" data-id="${m.id}">${icon('file',18)}<span>${esc(m.name)}</span>${icon('chevron',16)}</button>`).join('')}${!qs.length&&!ms.length?'<p class="search-empty">没有找到结果，试试更简短的关键词。</p>':''}`;}
});
document.addEventListener('change',async e=>{
  if(e.target.id==='study-bank'){selectStudyBank(e.target.value);render();}
  if(e.target.id==='bank-filter'){if(e.target.value!=='all')selectStudyBank(e.target.value);listLimit=30;render();}
  if(e.target.id==='type-filter'){typeFilter=e.target.value;listLimit=30;render();}
  if(e.target.id==='provider'){const presets={openai:['https://api.openai.com/v1','gpt-4o-mini'],deepseek:['https://api.deepseek.com','deepseek-chat'],qwen:['https://dashscope.aliyuncs.com/compatible-mode/v1','qwen-plus']};if(presets[e.target.value])[$('#api-base').value,$('#api-model').value]=presets[e.target.value];}
  if(e.target.id==='import-file'){const file=e.target.files[0];if(file){$('.drop-zone strong').textContent=file.name;$('#import-name').value=file.name.replace(/\.[^.]+$/,'');}}
  if(e.target.id==='restore-file'){const file=e.target.files[0];if(!file)return;try{if(file.size>30*1024*1024)throw new Error('备份文件超过 30 MB。');const data=JSON.parse(await file.text());validateBackup(data);showModal('恢复学习备份',`<p class="modal-description">这份备份包含 ${data.state.banks.length} 个题库、${data.state.history.length} 条练习记录。恢复会替换当前浏览器内的学习数据，建议先导出当前备份。</p><div class="modal-actions">${btn('close-modal','取消','btn')}${btn('confirm-restore','确认恢复','btn primary')}</div>`);modalData={restored:data.state};}catch(error){showToast(error.message);}}
});
function validateBackup(data){
  const validId=value=>typeof value==='string'&&/^[A-Za-z0-9_-]{1,120}$/.test(value);
  if(data.format!=='xishuashua-backup'||data.version!==1||!data.state||!Array.isArray(data.state.banks)||!Array.isArray(data.state.history)||!Array.isArray(data.state.sessions)||!Array.isArray(data.state.materials)||!data.state.records||typeof data.state.records!=='object')throw new Error('不是有效的习刷刷学习备份。');
  const restored=data.state;
  if(!Number.isInteger(restored.goal)||restored.goal<1||restored.goal>300||typeof restored.name!=='string')throw new Error('学习计划数据不完整。');
  const ids=new Set(),bankIds=new Set();
  for(const b of restored.banks){
    if(!validId(b.id)||bankIds.has(b.id)||typeof b.name!=='string'||!Array.isArray(b.questions))throw new Error('题库数据不完整或编号重复。');
    bankIds.add(b.id);
    for(const q of b.questions){
      if(ids.has(q.id)||!validId(q.id))throw new Error('题目编号重复或缺失。');
      ids.add(q.id);
      if(typeof q.stem!=='string'||!q.stem.trim()||!Array.isArray(q.options)||q.options.length<2||q.options.length>5||!q.options.every(x=>typeof x==='string'&&x.trim())||!Array.isArray(q.answer)||!q.answer.every(x=>typeof x==='string'&&/^[A-E]$/.test(x)))throw new Error('题目格式不完整。');
      if(!['single','multiple','judge'].includes(q.type))throw new Error('题型不正确。');
      if(!CHAPTERS.includes(q.chapter))q.chapter=chapterFor(q.stem);
      q.issues=Array.isArray(q.issues)?q.issues.filter(x=>typeof x==='string'):[];
      if(!q.answer.length&&!q.issues.length)q.issues.push('未提供参考答案');
      if(q.answer.some(a=>a.charCodeAt(0)-65>=q.options.length)&&!q.issues.includes('答案超出选项范围'))q.issues.push('答案超出选项范围');
      if(q.type==='judge'&&q.options.length!==2)q.issues.push('判断题选项数量不正确');
      if(q.duplicateOf&&!validId(q.duplicateOf))throw new Error('重复题编号不正确。');
    }
    if(b.rejected&&!Array.isArray(b.rejected))throw new Error('导入报告格式不正确。');
  }
  if(restored.history.some(h=>!ids.has(h.qid)||typeof h.date!=='string'||typeof h.correct!=='boolean'||!Number.isFinite(h.seconds)))throw new Error('作答记录与题库不匹配。');
  if(restored.materials.some(m=>!validId(m.id)||typeof m.name!=='string'||typeof m.text!=='string'))throw new Error('学习资料格式不完整。');
  for(const [qid,r] of Object.entries(restored.records)){
    if(r?.aiChat&&(!Array.isArray(r.aiChat)||r.aiChat.some(m=>!['user','assistant'].includes(m?.role)||typeof m.content!=='string')))throw new Error('AI 追问记录格式不完整。');
    if(!ids.has(qid)||!r||typeof r!=='object'||r.ai!=null&&typeof r.ai!=='string'||r.note!=null&&typeof r.note!=='string')throw new Error('题目学习记录不完整。');
  }
  for(const s of [...restored.sessions,...(restored.activeSession?[restored.activeSession]:[])]){
    if(!Array.isArray(s.qids)||!s.qids.length||!s.answers||s.qids.some(qid=>!ids.has(qid))||!Number.isInteger(s.index)||s.index<0||s.index>=s.qids.length||!Number.isFinite(s.startedAt))throw new Error('练习进度与题库不匹配。');
    for(const [qid,a] of Object.entries(s.answers))if(!s.qids.includes(qid)||!Array.isArray(a.selected)||!a.selected.every(v=>typeof v==='string'&&/^[A-E]$/.test(v))||typeof a.submitted!=='boolean')throw new Error('练习答案格式不完整。');
  }
}
document.addEventListener('dragover',e=>{if(e.target.closest('#drop-zone')){e.preventDefault();$('#drop-zone').classList.add('dragging');}});
document.addEventListener('dragleave',e=>{if(e.target.closest('#drop-zone'))$('#drop-zone').classList.remove('dragging');});
document.addEventListener('drop',e=>{if(e.target.closest('#drop-zone')){e.preventDefault();const file=e.dataTransfer.files[0];if(file){modalData.file=file;$('.drop-zone strong').textContent=file.name;$('#import-name').value=file.name.replace(/\.[^.]+$/,'');$('#drop-zone').classList.remove('dragging');}}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){closeModal();$('.sidebar')?.classList.remove('opened');return;}if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();$('.search-trigger')?.click();return;}if(/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)||$('#modal-root').children.length)return;if(page==='practice'&&state.activeSession&&!sessionResult){if(/^[1-5]$/.test(e.key))$(`[data-action="choose"][data-letter="${String.fromCharCode(64+Number(e.key))}"]`)?.click();if(e.key==='Enter'){e.preventDefault();$('[data-action="submit-answer"]:not(:disabled),[data-action="next"]')?.click();}}});
window.addEventListener('beforeunload',()=>{if(db)persist().catch(()=>{});});
window.addEventListener('hashchange',()=>{const p=location.hash.slice(1);if(['home','library','practice','mistakes','favorites','stats','materials','settings'].includes(p))navigate(p);});
function selectStudyBank(bankId){
  if(!state.banks.some(b=>b.id===bankId))return;
  state.studyBankId=bankId;state.studyMixEnabled=false;bankFilter=bankId;save();
}
function scopeName(){
  const ids=studyBankIds(state);
  return state.studyMixEnabled?'混搭 · '+ids.length+' 个题库':getBank(ids[0])?.name||'请先导入题库';
}
function scopeBar(){return `<section class="study-scope card"><div class="scope-label">${icon(state.studyMixEnabled?'shuffle':'book',20)}<span>${state.studyMixEnabled?'混搭练习':'当前题库'}</span></div><select id="study-bank" aria-label="当前练习题库">${state.studyMixEnabled?'<option value="" selected disabled>已开启混搭 · '+state.studyMixIds.length+' 个题库</option>':''}${state.banks.map(b=>`<option value="${esc(b.id)}" ${!state.studyMixEnabled&&b.id===state.studyBankId?'selected':''}>${esc(b.name)}</option>`).join('')}</select>${btn('mix-setup',icon('shuffle',16)+(state.studyMixEnabled?'调整混搭':'混搭练习'),'btn scope-mix')}<p>${state.studyMixEnabled?'仅使用你勾选的题库。选择上方任一题库可退出混搭。':'顺序、随机、复习和考试均只使用此题库。'}</p></section>`;}
function showMixSetup(){
  showModal('混搭练习',`<p class="modal-description">主动勾选两个或更多题库后，才会合并题目。各题库的题目和学习记录仍独立保存。</p><form id="mix-form"><div class="mix-options">${state.banks.map(b=>`<label><input type="checkbox" value="${esc(b.id)}" ${(state.studyMixEnabled?state.studyMixIds:[state.studyBankId]).includes(b.id)?'checked':''}><div><strong>${esc(b.name)}</strong><small>${b.questions.filter(q=>!q.issues?.length&&!q.duplicateOf).length} 题可练习</small></div></label>`).join('')}</div><div class="modal-actions">${btn('close-modal','取消','btn','type="button"')}<button type="submit" class="btn primary">开启混搭</button></div></form>`);
}
const THEMES={blue:{label:'晴空蓝',color:'#4569dc'},violet:{label:'暮光紫',color:'#8057c6'},coral:{label:'珊瑚橙',color:'#bf5b40'},slate:{label:'石墨灰',color:'#4d5d74'}};
function applyTheme(){
  const theme=THEMES[state.theme]?state.theme:'blue';
  document.documentElement.dataset.theme=theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content',THEMES[theme].color);
}
function themePicker(){return `<section class="card theme-card"><div><h2>外观配色</h2><p>选择喜欢的颜色，立即生效。</p></div><div class="theme-options">${Object.entries(THEMES).map(([key,t])=>btn('theme',`<i style="background:${t.color}"></i><span>${t.label}</span>${(state.theme||'blue')===key?icon('check',16):''}`,'theme-option '+((state.theme||'blue')===key?'active':''),`data-theme="${key}" aria-pressed="${(state.theme||'blue')===key}"`)).join('')}</div></section>`;}
function aiDiscussion(q){
  const r=record(q.id),busy=pendingAi.has(q.id),draft=chatDrafts.get(q.id)||'';
  const conversation=Array.isArray(r.aiChat)?r.aiChat:[];
  return `<section class="ai-discussion" data-chat-qid="${esc(q.id)}"><div class="discussion-title"><h3>继续提问</h3><small>结合本题与已有解析回答</small></div><div class="chat-messages" aria-live="polite">${conversation.map(m=>`<div class="chat-message ${m.role==='user'?'from-user':'from-ai'}"><span>${m.role==='user'?'你':'AI'}</span><div>${formatAi(m.content)}</div></div>`).join('')}${busy?'<div class="chat-thinking">正在思考，请稍候…</div>':''}</div>${!conversation.length?`<div class="quick-questions">${['为什么其他选项不对？','用生活中的例子解释','帮我总结容易混淆的点'].map(prompt=>btn('quick-ask',esc(prompt),'quick-question',`data-id="${esc(q.id)}" data-prompt="${esc(prompt)}" ${busy?'disabled':''}`)).join('')}</div>`:''}<form class="ai-chat-form" data-qid="${esc(q.id)}"><label class="sr-only" for="ask-${esc(q.id)}">向 AI 提问</label><textarea id="ask-${esc(q.id)}" class="ai-chat-input" data-id="${esc(q.id)}" rows="2" maxlength="1500" placeholder="哪里还没懂？继续问问…" ${busy?'disabled':''}>${esc(draft)}</textarea><div><small>对话保存在此题下</small><button type="submit" class="btn primary" ${busy?'disabled':''}>${busy?'回答中…':'发送问题 '+icon('arrow',15)}</button></div></form><small class="ai-disclaimer">AI 回答仅作学习参考，请结合教材核对。</small></section>`;
}
function refreshAiQuestion(qid){
  if(modalData?.inspectId===qid){const scroll=$('.modal-body')?.scrollTop||0;inspectQuestion(getQuestion(qid));if($('.modal-body'))$('.modal-body').scrollTop=scroll;}
  else if(page==='practice'&&state.activeSession?.qids[state.activeSession.index]===qid)render();
}
async function sendFollowup(form){
  const qid=form.dataset.qid,q=getQuestion(qid),input=form.querySelector('textarea'),followup=input.value.trim();
  if(!q||pendingAi.has(qid))return;
  chatDrafts.set(qid,input.value);
  if(!followup)return showToast('请先输入想问的问题。');
  if(!config.key)return showToast('请先在设置中配置 AI API。');
  const prior=record(qid),conversation=structuredClone(prior.aiChat||[]);
  pendingAi.add(qid);refreshAiQuestion(qid);
  try{
    const content=await callAi({action:'chat',question:q,explanation:prior.ai||'',conversation,followup,selected:state.activeSession?.answers[qid]?.selected||[]});
    setRecord(qid,{aiChat:[...conversation,{role:'user',content:followup},{role:'assistant',content}],aiChatAt:Date.now()});
    chatDrafts.delete(qid);await persist();
  }catch(error){showToast(error.message||'提问失败，内容已保留，可重新发送。');}
  finally{
    pendingAi.delete(qid);refreshAiQuestion(qid);
    const messages=$(`[data-chat-qid="${qid}"] .chat-messages`);if(messages)messages.scrollTop=messages.scrollHeight;
  }
}

async function syncReviewedBank(){
  try{
    const manifest=await fetch('./builtin-banks.json',{cache:'no-store'});
    if(!manifest.ok)return;
    const data=await manifest.json();
    if(!Array.isArray(data.banks))return;
    for(const entry of data.banks){
      if(typeof entry.id!=='string'||!/^\.\/[a-z0-9-]+\.json$/.test(entry.path)||state.installedBuiltinBanks?.includes(entry.id))continue;
      const response=await fetch(entry.path,{cache:'no-store'});if(!response.ok)continue;
      const bank=await response.json();if(bank.id!==entry.id||!Array.isArray(bank.questions))continue;
      if(installBuiltinBank(state,bank))await persist();
    }
  }catch(error){console.warn('内置题库暂未同步，联网后会自动重试。');}
}
async function boot(){try{db=await openDb();state=await readData();if(!state){state=defaults();const response=await fetch('./seed.json');if(!response.ok)throw new Error('内置题库加载失败');state.banks=[await response.json()];await persist();}await syncReviewedBank();normalizeStudyScope(state);page=location.hash.slice(1)||'home';if(!['home','library','practice','mistakes','favorites','stats','materials','settings'].includes(page))page='home';render();if('serviceWorker'in navigator&&!location.hostname.includes('appassets.androidplatform.net'))navigator.serviceWorker.register('./sw.js').catch(()=>{});}catch(e){$('#app').innerHTML=`<div class="boot"><div class="brand-mark">习</div><h2>学习空间暂时没有打开</h2><p>${esc(e.message)}</p><p>请使用普通浏览模式，并允许此站点使用浏览器存储。</p><button class="btn primary" onclick="location.reload()">重新加载</button></div>`;}}
const learning=createLearningTools({$ ,esc,icon,btn,showModal,toast:showToast,state:()=>state,modalData:()=>modalData,setModalData:value=>{modalData=value;},hasKey:()=>!!config.key,id,date:dateKey,callAi,fileText,normalize:normalizeJsonQuestions,parse:parseQuestions,persist,closeModal,navigate});
boot();
