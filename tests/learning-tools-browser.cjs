const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
(async()=>{
 const executablePath=['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(fs.existsSync);
 const browser=await chromium.launch({headless:true,executablePath});
 try{
 const context=await browser.newContext({viewport:{width:1200,height:1000},serviceWorkers:'block'}),page=await context.newPage(),errors=[],requests=[];page.on('pageerror',e=>errors.push(e.message));
 const action=a=>page.locator(`[data-action="${a}"]`).first(),nav=p=>page.locator(`.sidebar [data-page="${p}"]`).click();
 await page.goto(process.env.XSS_TEST_URL||'http://localhost:5173');await page.locator('.hero').waitFor();
 await nav('library');await action('import').click();assert.equal(await page.locator('input[name="recognition"]:checked').inputValue(),'auto');
 await page.locator('#import-name').fill('规则识别题库');await page.locator('#import-text').fill('测试规则识别题目（B）\nA.甲选项\nB.乙选项\nC.丙选项\nD.丁选项');await action('preview-import').click();await action('confirm-import').waitFor();assert.equal(await page.locator('.report-grid strong').first().innerText(),'1');await action('confirm-import').click();
 assert.equal(requests.length,0);
 await nav('settings');await page.locator('#api-key').fill('fake-key');await page.locator('#config-form button[type=submit]').click();
 let generation=0,failRecognize=true;
 await page.route('**/api/ai',route=>{const body=route.request().postDataJSON();requests.push(body);let result;
 if(body.action==='recognize'){
  if(failRecognize){failRecognize=false;return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({content:'格式损坏'})});}
  result={questions:[{stem:'不规则文字中提取的题干',options:['甲','乙'],answer:['A'],type:'single',sourceText:body.material},{stem:'原文没给答案的题目',options:['正确','错误'],answer:[],type:'judge'}],warnings:['第二题缺少答案，已保留待核对']};
 }else if(body.action==='knowledge')result={summary:'认识来源于实践。',points:[{title:'实践与认识',explanation:'实践提供认识材料。',example:'通过实验理解规律。',pitfalls:'不能把背诵当作实践。',sourceQuote:'实践是认识的来源'}]};
 else if(body.action==='generate'){generation++;result={questions:Array.from({length:body.settings.count},(_,i)=>({stem:`第${generation}批第${i+1}道知识点题目`,options:['正确','错误'],answer:['A'],type:body.settings.types.includes('judge')?'judge':'single',explanation:'依据知识点，实践是认识的来源。'}))};}
 return route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({content:JSON.stringify(result)})});});
 await nav('library');await action('import').click();await page.locator('#import-name').fill('AI识别题库');await page.locator('#import-text').fill('格式随意的题目：甲选项/乙选项，答案甲。下一道判断题没写答案。');await page.locator('input[value="ai"][name="recognition"]').check();await action('preview-import').click();await page.locator('#import-error').filter({hasText:'JSON'}).waitFor();assert.ok((await page.locator('#import-text').inputValue()).includes('格式随意'));
 await action('preview-import').click();await action('confirm-import').waitFor();assert.equal(await page.locator('.report-grid strong').nth(0).innerText(),'2');assert.equal(await page.locator('.report-grid strong').nth(2).innerText(),'1');
 await page.locator('.preview-editor summary').click();const editable=JSON.parse(await page.locator('#preview-json').inputValue());editable.questions[0].stem='我核对修改后的题干';await page.locator('#preview-json').fill(JSON.stringify(editable));await action('learning-apply-preview').click();await action('confirm-import').click();await page.locator('.question-list').filter({hasText:'我核对修改后的题干'}).waitFor();
 await nav('materials');await action('import-material').click();await page.locator('#import-name').fill('实践与认识知识点');await page.locator('#import-text').fill('实践是认识的来源。实践是检验真理的唯一标准。');await action('preview-import').click();await page.locator('.material-card').waitFor();
 await action('learning-analyze').click();await page.locator('#knowledge-form button[type=submit]').click();await page.locator('.knowledge-analysis').waitFor();assert.ok((await page.locator('.knowledge-analysis').innerText()).includes('易错点'));await action('close-modal').click();await page.reload();await page.locator('.material-card').waitFor();await action('read-material').click();await page.locator('.knowledge-analysis').waitFor();
 await page.locator('.modal [data-action="generate-material"]').click();await page.locator('#paper-count').selectOption('10');await page.locator('#paper-difficulty').selectOption('advanced');await page.locator('input[name="paper-type"][value="single"]').uncheck();await page.locator('input[name="paper-type"][value="multiple"]').uncheck();await page.locator('#paper-form button[type=submit]').click();await action('confirm-import').waitFor();assert.equal(await page.locator('.report-grid strong').first().innerText(),'10');assert.equal(await page.locator('.all-preview details').count(),10);
 assert.equal(requests.filter(r=>r.action==='generate').length,2);assert.ok(requests.filter(r=>r.action==='generate').every(r=>r.settings.difficulty==='advanced'&&r.knowledge.includes('实践与认识')));assert.equal(requests.filter(r=>r.action==='generate')[1].avoid.length,5);
 await action('confirm-import').click();await page.locator('[data-action="single-study"]').first().click();await page.locator('.practice-stem').waitFor();assert.ok((await page.locator('.practice-stem').innerText()).includes('知识点题目'));
 // Closing a long AI operation must not import late results or reopen a dialog.
 await nav('library');await action('import').click();await page.locator('#import-name').fill('取消的任务');await page.locator('#import-text').fill('等待处理的题目');await page.locator('input[value="ai"][name="recognition"]').check();
 let release;await page.route('**/api/ai',async route=>{await new Promise(resolve=>{release=resolve;});try{await route.fulfill({status:200,contentType:'application/json',body:JSON.stringify({content:JSON.stringify({questions:[{stem:'不应导入的迟到结果',options:['甲','乙'],answer:['A']}],warnings:[]})})});}catch{}});
 await action('preview-import').click();await action('learning-cancel').waitFor();await action('learning-cancel').click();if(release)release();assert.equal(await page.locator('.modal').count(),0);assert.equal(await page.locator('.library-bank').filter({hasText:'取消的任务'}).count(),0);
 await nav('materials');await page.setViewportSize({width:390,height:844});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 assert.deepEqual(errors,[]);console.log('PASS: free rule importer preserved, AI recognition retry and review-only missing answers, edit-before-import, persisted knowledge analysis, configured 10-question paper batches with source context, independent bank practice and mobile layout.');
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exit(1);});
