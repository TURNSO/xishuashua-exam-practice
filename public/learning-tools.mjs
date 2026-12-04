// Copyright (C) 2026 TURNSO. SPDX-License-Identifier: GPL-3.0-only
import {splitSource,readRecognized,readKnowledge,readGenerated,paperSettings,bankReport} from './ai-workflows.mjs';

// Integrates with the existing store; imported files and in-progress drafts remain
// local until the user explicitly chooses an AI operation.
export function createLearningTools(ctx){
  const {$,esc,icon,btn,showModal,toast}=ctx;
  let active=null;
  const state=()=>ctx.state();
  function requireAi(){if(ctx.hasKey())return true;toast('请先在设置中配置 AI 地址、模型和 API Key。');return false;}
  const material=id=>state().materials.find(m=>m.id===id);
  const isActive=job=>active===job&&!job.controller.signal.aborted;
  function cancel(){if(active){active.controller.abort();active=null;}}
  function progress(job,label,details){if(!isActive(job))return;showModal(label,`<div class="generating"><span class="loading-spinner"></span><h3>${esc(details)}</h3><p>使用你配置的服务商。完成后先核对，再入库。</p><small>取消会停止后续请求；已发送的请求可能已计费。</small></div><div class="modal-actions">${btn('learning-cancel','取消任务','btn')}</div>`);}
  function begin(kind){cancel();const job={kind,controller:new AbortController()};active=job;return job;}
  function showImport(isMaterial=false){
    cancel();
    showModal(isMaterial?'导入知识点 / 学习资料':'导入题库',`<p class="modal-description">${isMaterial?'支持知识点、讲义、笔记和复习提纲。导入后可用 AI 解释知识点，再按要求出一套题。':'保留自动规则识别，也可让 AI 处理不规则排版；两种结果都先预览，再入库。'}</p><div class="drop-zone" id="drop-zone"><span class="upload-icon">${icon('upload',30)}</span><strong>拖入文件，或点击选择</strong><span>DOCX / TXT / MD${isMaterial?'':' / JSON'} · 最大 15 MB</span><input id="import-file" type="file" accept="${isMaterial?'.docx,.txt,.md':'.docx,.txt,.md,.json'}" aria-label="选择导入文件"></div><div class="or-line"><span>也可以直接粘贴</span></div><label>${isMaterial?'知识点 / 资料名称':'题库名称'}<input id="import-name" maxlength="100" placeholder="${isMaterial?'例如：实践与认识知识点':'例如：期末复习题库'}"></label><label>内容<textarea id="import-text" rows="6" placeholder="${isMaterial?'粘贴要学习的知识点…':'题干（B）\nA. 选项一\nB. 选项二\nC. 选项三\nD. 选项四'}"></textarea></label>${isMaterial?'':`<fieldset class="import-method"><legend>识别方式</legend><label><input type="radio" name="recognition" value="auto" checked><span><strong>自动识别</strong><small>本地规则识别，免费、无需 API</small></span></label><label><input type="radio" name="recognition" value="ai"><span><strong>AI 识别</strong><small>处理不规则题库；会将正文发送到配置的服务商</small></span></label></fieldset>`}<div id="import-error" role="alert"></div><p class="field-note">${isMaterial?'导入文件本身不会调用 AI，只有选择解析或出题时才发送资料。':'AI 识别不会自动补写缺失答案。缺答案或有疑点的题目会标为待核对。'}不支持扫描图片 OCR 或 PDF。</p><div class="modal-actions">${btn('preview-import',isMaterial?'保存知识点 / 资料':'识别并预览','btn primary')}</div>`,true);
    ctx.setModalData({material:isMaterial});
  }
  async function processImport(){
    const session=ctx.modalData(),isMaterial=session?.material;
    const file=$('#import-file')?.files[0]||session?.file;
    const source=$('#import-text')?.value||'';
    const name=$('#import-name')?.value.trim()||file?.name.replace(/\.[^.]+$/,'')||(isMaterial?'未命名知识点':'未命名题库');
    const ai=$('input[name="recognition"]:checked')?.value==='ai';
    if(ai&&!requireAi())return;
    const button=$('[data-action="preview-import"]');if(button){button.disabled=true;button.textContent='正在读取…';}
    let text;
    try{
      text=file?await ctx.fileText(file):source.trim();
      if(!text.trim())throw new Error('请选择文件或粘贴内容。');
      if(isMaterial){state().materials.push({id:ctx.id(),name,text,createdAt:ctx.date(),kind:'knowledge'});await ctx.persist();ctx.closeModal();ctx.navigate('materials');toast('知识点 / 资料已保存。');return;}
      if(ai)return await recognize(name,text,file?.name);
      const bankId=ctx.id();let result;
      if(/\.json$/i.test(file?.name||'')||/^[\s\uFEFF]*[\[{]/.test(text)){
        let data;try{data=JSON.parse(text.replace(/^\uFEFF/,''));}catch{throw new Error('JSON 格式不正确；也可选择 AI 识别尝试整理。');}
        const questions=ctx.normalize(data,bankId);result={questions,report:bankReport(questions),rejected:[]};
      }else result=ctx.parse(text,bankId);
      if(!result.questions.length)throw new Error('自动识别未找到完整题目。请调整格式，或切换 AI 识别。');
      previewBank({id:bankId,name,filename:file?.name||'粘贴导入',createdAt:ctx.date(),recognition:'auto',...result});
    }catch(error){
      if($('#import-error'))$('#import-error').innerHTML=`<p class="warning-note">${esc(error.message)}</p>`;else toast(error.message);
    }finally{if(button?.isConnected){button.disabled=false;button.textContent=isMaterial?'保存知识点 / 资料':'识别并预览';}}
  }
  async function recognize(name,text,filename){
    const chunks=splitSource(text),job=begin('recognize'),questions=[],warnings=[];
    const bankId=ctx.id();
    try{
      for(let i=0;i<chunks.length;i++){
        progress(job,'AI 识别题库',`正在识别第 ${i+1} / ${chunks.length} 段，已识别 ${questions.length} 题`);
        const content=await ctx.callAi({action:'recognize',material:chunks[i]},{signal:job.controller.signal});
        if(!isActive(job))return;
        const result=readRecognized(content,bankId+'-part'+i);
        for(const q of result.questions){q.id=bankId+'-'+(questions.length+1);q.sourceIndex=questions.length+1;questions.push(q);}
        warnings.push(...result.warnings.map(w=>`第 ${i+1} 段：${w}`));
      }
      if(!questions.length)throw new Error('AI 未识别到完整题目。请检查原文内容，或分小段重试。');
      if(!isActive(job))return;
      active=null;previewBank({id:bankId,name,filename:filename||'AI 识别导入',createdAt:ctx.date(),questions,report:bankReport(questions),recognition:'ai',warnings,rejected:[],sourceText:text});
    }catch(error){
      if(!isActive(job))return;
      active=null;
      if(questions.length){warnings.push('任务未完整完成：'+error.message);previewBank({id:bankId,name:name+' · 部分识别',filename:filename||'AI 识别',createdAt:ctx.date(),questions,report:bankReport(questions),recognition:'ai',warnings,rejected:[],sourceText:text});}
      else{showImport();$('#import-name').value=name;$('#import-text').value=text;$('input[value="ai"][name="recognition"]').checked=true;$('#import-error').innerHTML=`<p class="warning-note">${esc(error.message)} 原文已保留，可重试或切回自动识别。</p>`;}
    }
  }
  function previewBank(bank){
    const ai=['ai','generated'].includes(bank.recognition);
    bank.report=bankReport(bank.questions);
    showModal('预览导入结果',`<div class="report-name"><span class="mini-icon sage">${icon('check',22)}</span><div><strong>${esc(bank.name)}</strong><p>${ai?'AI 结果可能有误，请逐题核对；确认之前不会加入题库。':'确认后保存到本机，并切换到此题库。'}</p></div></div><div class="report-grid"><div><strong>${bank.questions.length}</strong><span>已识别</span></div><div><strong>${bank.report.ready}</strong><span>可练习</span></div><div><strong>${bank.report.review}</strong><span>待核对</span></div><div><strong>${bank.report.duplicates}</strong><span>重复题</span></div></div>${bank.warnings?.length?`<details class="recognition-warnings" open><summary>${bank.warnings.length} 条识别提示</summary><ul>${bank.warnings.map(w=>`<li>${esc(w)}</li>`).join('')}</ul></details>`:''}<p class="field-note">缺答案或有疑点的题目不会进入练习。可在下方编辑题干、选项、答案与解析，再更新预览。</p><div class="preview-questions all-preview">${bank.questions.map((q,i)=>`<details><summary>${i+1}. ${esc(q.stem)} ${q.issues.length?'【待核对】':''}</summary><ol type="A">${q.options.map(o=>`<li>${esc(o)}</li>`).join('')}</ol><p>参考答案：${esc(q.answer.join('、')||'缺失')}</p>${q.explanation?`<p>解析：${esc(q.explanation)}</p>`:''}${q.issues.length?`<p class="warning-note">${q.issues.map(esc).join('；')}</p>`:''}</details>`).join('')}</div><details class="preview-editor"><summary>编辑识别结果（JSON）</summary><p class="field-note">手动核对后可将该题 issues 改为 []；只修改原有答案或明确核实后的答案。</p><textarea id="preview-json" rows="12" spellcheck="false">${esc(JSON.stringify({questions:bank.questions},null,2))}</textarea>${btn('learning-apply-preview','应用修改并更新预览','btn')}</details>${bank.sourceText?`<details class="preview-source"><summary>查看原始内容</summary><pre>${esc(bank.sourceText)}</pre></details>`:''}<div id="preview-error" role="alert"></div><div class="modal-actions">${btn('import','重新导入','btn')}${btn('confirm-import','确认导入 '+bank.questions.length+' 题','btn primary')}</div>`,true);
    ctx.setModalData({bank});
  }
  function applyPreview(){
    const bank=ctx.modalData()?.bank;if(!bank)return;
    try{
      const data=JSON.parse($('#preview-json').value);
      const questions=ctx.normalize(data,bank.id);
      questions.forEach((q,i)=>{const raw=data.questions[i];q.issues=[...new Set([...q.issues,...(Array.isArray(raw.issues)?raw.issues.filter(w=>typeof w==='string'):[])])];});
      previewBank({...bank,questions,report:bankReport(questions)});toast('预览已更新，尚未入库。');
    }catch(error){$('#preview-error').innerHTML=`<p class="warning-note">${esc(error.message)}</p>`;}
  }
  function knowledgeView(m){
    if(!m.analysis)return '<p class="field-note">还没有知识点解析。点击「AI 解析知识点」提炼概念、例子与易错点。</p>';
    return `<section class="knowledge-analysis"><h3>知识点解析</h3><p class="knowledge-summary">${esc(m.analysis.summary)}</p>${m.analysis.points.map((p,i)=>`<article><h4>${i+1}. ${esc(p.title)}</h4><p>${esc(p.explanation)}</p>${p.example?`<p><strong>例子：</strong>${esc(p.example)}</p>`:''}${p.pitfalls?`<p><strong>易错点：</strong>${esc(p.pitfalls)}</p>`:''}${p.sourceQuote?`<blockquote>${esc(p.sourceQuote)}</blockquote>`:''}</article>`).join('')}<small>AI 生成，请对照原资料核对。</small></section>`;
  }
  function readMaterial(mid){const m=material(mid);if(!m)return;showModal(esc(m.name),`<div class="reading-meta">${m.text.length.toLocaleString()} 字 · ${m.createdAt}${m.analysis?' · 已解析':''}</div>${knowledgeView(m)}<details class="knowledge-source" ${m.analysis?'':'open'}><summary>原始知识点 / 资料</summary><article class="reading-content">${esc(m.text)}</article></details><div class="modal-actions">${btn('learning-analyze',icon('spark',17)+(m.analysis?'重新解析知识点':'AI 解析知识点'),'btn',`data-id="${m.id}"`)}${btn('generate-material','生成一套题','btn primary',`data-id="${m.id}"`)}</div>`,true);ctx.setModalData({materialId:mid});}
  function excerpt(m){
    const saved=m.analysisSource||m.text;
    return `<label>用于 AI 的资料内容<textarea id="learning-excerpt" rows="7" maxlength="24000">${esc(saved.slice(0,24000))}</textarea></label><p class="field-note">${saved.length>24000?'资料超过单次上限，当前为前 24000 字，可自行替换为要学习的片段。':'可按需删减，原始资料会保留。'} 此处内容将发送到你配置的 AI 服务商。</p>`;
  }
  function analyzeSetup(mid){const m=material(mid);if(!m||!requireAi())return;showModal('AI 解析知识点',`<p class="modal-description">整理主要概念、通俗解释、应用示例和易错点。解析后可继续生成试卷。</p><form id="knowledge-form" data-id="${m.id}">${excerpt(m)}<div class="modal-actions"><button class="btn primary" type="submit">开始解析</button></div></form>`,true);}
  async function analyze(mid,text){
    if(!text.trim())return toast('请保留至少一段知识点。');
    const job=begin('knowledge');progress(job,'AI 解析知识点','正在提炼概念、例子与易错点…');
    try{
      const content=await ctx.callAi({action:'knowledge',material:text},{signal:job.controller.signal});if(!isActive(job))return;
      const result=readKnowledge(content),m=material(mid);if(!m)return;
      m.analysis=result;m.analysisSource=text;m.analysisAt=Date.now();await ctx.persist();active=null;readMaterial(mid);toast('知识点已解析并保存，可以生成试卷。');
    }catch(error){if(!isActive(job))return;active=null;analyzeSetup(mid);if($('#learning-excerpt'))$('#learning-excerpt').value=text;toast(error.message);}
  }
  function generateSetup(mid){
    const m=material(mid);if(!m||!requireAi())return;
    showModal('从知识点生成一套题',`<p class="modal-description">${m.analysis?'已解析知识点将与原资料一起作为出题参考。':'尚未解析知识点，也可直接根据原资料出题。'}</p><form id="paper-form" data-id="${m.id}"><div class="form-two"><label>题量<select id="paper-count">${[5,10,20,30].map(n=>`<option value="${n}" ${n===10?'selected':''}>${n} 道</option>`).join('')}</select></label><label>难度<select id="paper-difficulty"><option value="basic">基础概念</option><option value="standard" selected>理解应用</option><option value="advanced">综合分析</option></select></label></div><fieldset class="paper-types"><legend>题型</legend>${[['single','单选'],['multiple','多选'],['judge','判断']].map(([t,l])=>`<label><input type="checkbox" name="paper-type" value="${t}" checked>${l}</label>`).join('')}</fieldset>${excerpt(m)}<div class="modal-actions"><button class="btn primary" type="submit">生成试卷并预览</button></div></form>`,true);
  }
  async function generate(mid,text,options){
    let settings;try{settings=paperSettings(options);}catch(error){return toast(error.message);}
    if(!text.trim())return toast('请保留至少一段知识点。');
    const m=material(mid);if(!m)return;
    const job=begin('generate'),questions=[],bankId=ctx.id();
    try{
      while(questions.length<settings.count){
        const n=Math.min(5,settings.count-questions.length);progress(job,'AI 生成试卷',`已生成 ${questions.length} / ${settings.count} 题，正在生成下一批…`);
        const content=await ctx.callAi({action:'generate',material:text,knowledge:m.analysis?JSON.stringify(m.analysis):'',settings:{...settings,count:n},avoid:questions.map(q=>q.stem)},{signal:job.controller.signal});
        if(!isActive(job))return;
        const batch=readGenerated(content,bankId+'-batch'+questions.length,{...settings,count:n});
        const seen=new Set(questions.map(q=>q.stem.replace(/\s/g,'')));
        for(const q of batch){const key=q.stem.replace(/\s/g,'');if(seen.has(key))throw new Error('AI 返回重复题，本批未导入，请重试。');seen.add(key);}
        for(const q of batch){q.id=bankId+'-'+(questions.length+1);q.sourceIndex=questions.length+1;questions.push(q);}
      }
      if(!isActive(job))return;
      active=null;previewBank({id:bankId,name:m.name+' · AI 试卷（'+questions.length+'题）',filename:'根据知识点由 AI 生成',createdAt:ctx.date(),recognition:'generated',materialId:mid,questions,report:bankReport(questions),rejected:[],sourceText:text,paperSettings:settings});
    }catch(error){
      if(!isActive(job))return;active=null;
      if(questions.length)previewBank({id:bankId,name:m.name+' · 部分生成（'+questions.length+'题）',createdAt:ctx.date(),recognition:'generated',questions,report:bankReport(questions),rejected:[],warnings:['未完成原定 '+settings.count+' 题：'+error.message],sourceText:text,materialId:mid});
      else{generateSetup(mid);if($('#learning-excerpt'))$('#learning-excerpt').value=text;toast(error.message);}
    }
  }
  document.addEventListener('click',e=>{
    const el=e.target.closest('[data-action]');if(!el||el.disabled)return;
    if(el.dataset.action==='learning-analyze')analyzeSetup(el.dataset.id);
    if(el.dataset.action==='learning-apply-preview')applyPreview();
    if(el.dataset.action==='learning-cancel'){cancel();ctx.closeModal();toast('任务已取消，未加入题库。');}
  });
  document.addEventListener('submit',e=>{
    if(e.target.id==='knowledge-form'){e.preventDefault();analyze(e.target.dataset.id,$('#learning-excerpt').value.trim());}
    if(e.target.id==='paper-form'){e.preventDefault();generate(e.target.dataset.id,$('#learning-excerpt').value.trim(),{count:$('#paper-count').value,difficulty:$('#paper-difficulty').value,types:[...e.target.querySelectorAll('input[name="paper-type"]:checked')].map(x=>x.value)});}
  });
  return {showImport,processImport,previewBank,readMaterial,generateSetup,cancel};
}
