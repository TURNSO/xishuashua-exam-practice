// Copyright (C) 2026 TURNSO. SPDX-License-Identifier: GPL-3.0-only
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {isIP} from 'node:net';
import dns from 'node:dns/promises';
import {buildAiRequest} from './public/ai-request.mjs';

const root = path.dirname(fileURLToPath(import.meta.url));
const port = Number(process.env.PORT || 5173);
const types = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
const json = (res,status,data) => { res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(data)); };
const privateIp = ip => /^(127\.|10\.|192\.168\.|169\.254\.|0\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip) || ip === '::1' || /^(fc|fd|fe80|::ffff:)/i.test(ip);
async function readBody(req) {
  let body = ''; for await (const chunk of req) { body += chunk; if (Buffer.byteLength(body)>600_000) throw new Error('请求内容过大，请缩短资料后重试。'); }
  try { return JSON.parse(body); } catch { throw new Error('请求不是有效的 JSON。'); }
}
async function aiRequest(body) {
  const {config,action,question,material,followup} = body;
  if (!config?.baseUrl || !config?.model || !config?.key) throw new Error('请先填写 API 地址、模型和 API Key。');
  const base = new URL(config.baseUrl);
  if (base.protocol !== 'https:' || base.username || base.password) throw new Error('API 地址需要使用 HTTPS，且不能包含用户名或密码。');
  const ips = isIP(base.hostname) ? [{address:base.hostname}] : await dns.lookup(base.hostname,{all:true});
  if (!ips.length || ips.some(x=>privateIp(x.address))) throw new Error('此版本仅连接公网 HTTPS API 地址。');
  base.pathname = base.pathname.replace(/\/+$/,'').replace(/\/chat\/completions$/,'')+'/chat/completions';
  base.search = ''; base.hash = '';
  const request=buildAiRequest(body);
  const upstream = await fetch(base,{method:'POST',headers:{'Content-Type':'application/json','Authorization':'Bearer '+config.key},body:JSON.stringify(request),signal:AbortSignal.timeout(90_000),redirect:'error'});
  let data; try { data = await upstream.json(); } catch { throw new Error('服务商返回了无法识别的响应，请检查 API 地址。'); }
  if (!upstream.ok) {
    const reasons = {401:'API Key 无效或已过期。',403:'该 API Key 没有访问权限。',404:'API 地址或模型不存在。',429:'请求过于频繁或额度不足，请稍后重试。'};
    throw new Error(reasons[upstream.status] || '服务商请求失败（HTTP '+upstream.status+'），请检查配置或稍后重试。');
  }
  const content = data.choices?.[0]?.message?.content;
  if (typeof content !== 'string' || !content.trim()) throw new Error('模型没有返回文本，请检查模型是否支持 Chat Completions。');
  return content;
}
const server = http.createServer(async (req,res)=>{
  res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');
  const localOrigin = 'http://'+req.headers.host;
  if (req.url?.startsWith('/api/')) {
    if (req.headers.origin && req.headers.origin !== localOrigin) return json(res,403,{error:'仅接受当前应用发起的请求。'});
    if (req.method !== 'POST' || !req.headers['content-type']?.startsWith('application/json')) return json(res,405,{error:'请使用 JSON POST 请求。'});
    try { const body=await readBody(req); const content=await aiRequest(body); return json(res,200,{content}); }
    catch (e) { return json(res,400,{error:e.name==='TimeoutError'?'请求超时，请重试或更换模型。':e.message}); }
  }
  if (req.method!=='GET' && req.method!=='HEAD') {res.writeHead(405);return res.end();}
  try {
    const url = new URL(req.url,localOrigin);
    const pathname=decodeURIComponent(url.pathname);
    const file = pathname === '/parser.mjs' ? path.join(root,'parser.mjs') : path.resolve(root,'public','.'+(pathname==='/'?'/index.html':pathname));
    if (file !== path.join(root,'parser.mjs') && !file.startsWith(path.join(root,'public')+path.sep)) {res.writeHead(403);return res.end();}
    const content = await fs.readFile(file);
    res.writeHead(200,{'Content-Type':types[path.extname(file)] || 'application/octet-stream','Cache-Control':pathname==='/seed.json'?'public, max-age=300':'no-cache'});
    res.end(req.method==='HEAD'?undefined:content);
  } catch {res.writeHead(404);res.end('Not found');}
});
server.on('error',error=>{console.error(error.code==='EADDRINUSE'?'端口被占用，请设置 PORT 环境变量后重试。':error.code==='EACCES'?'此端口被系统保留，请设置 PORT 环境变量后重试。':error.message);process.exit(1);});
server.listen(port,'0.0.0.0',()=>console.log('习刷刷已启动：http://localhost:'+port));
