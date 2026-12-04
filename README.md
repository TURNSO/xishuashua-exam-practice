# 习刷刷 · Xishuashua — 期末复习刷题与 AI 题库工具

**TURNSO 开发 · GPL-3.0 开源 · 本地优先的刷题与 AI 学习工具**

导入题库，整理知识点，再用一套题检验理解。提供 Android APK 与本地 Web 版本，支持自己配置 OpenAI Chat Completions 兼容接口。

## 功能

- **两种题库识别**：自动识别使用本地规则，不调用 API；AI 识别处理排版不规则的文字，结果先预览再入库。
- **知识点学习**：导入讲义、笔记或知识点，AI 整理概念、解释、例子、易错点与原文引用。
- **生成试卷**：从知识点生成 5 / 10 / 20 / 30 道题，自选单选、多选、判断以及基础、应用、综合难度；分批生成，带答案解析。
- **按题库练习**：默认只练所选题库。顺序、随机、章节、错题、复习、收藏和考试都保持题库隔离；用户主动选择后才混搭。
- **AI 解析与追问**：逐题解析，并围绕原题、解析和最近对话继续提问；对话保存在对应题目下。
- **复习与考试**：错题本、间隔复习、计时模拟考试、自动交卷、答题卡、收藏、笔记和统计。
- **本机数据**：自动保存练习进度、备份与恢复；四套非绿色配色。

### 自动识别和 AI 识别的区别

自动识别是规则算法：从 Word 正文或文本中匹配题干、A–E 选项、答案标记、单选、多选和判断题。JSON 支持标准 `questions` 和 `items` 格式。这不是任意排版都能准确恢复的通用识别器。

AI 识别把正文分段发送给用户配置的模型，提取成同一套题目结构。**不要求先手动整理成标准 JSON**，但原文仍应有可读的题目和选项。原文缺答案或有疑点时保留为待核对，不能直接自动判分。AI 也可能遗漏或误识别，入库前可查看全部题目、原文和编辑 JSON。

目前支持 **DOCX、TXT、Markdown、JSON 和粘贴文本**。不支持扫描图片 OCR、PDF、音视频识别。长题库分段处理，跨段残片可能需要人工修正；不会宣称对任意文件实现无损识别。

## 开始使用 Web 版

需要 Node.js 20 或更新版本。应用无需安装生产依赖，也不依赖在线 CDN。

```sh
git clone https://github.com/TURNSO/xishuashua-exam-practice.git
cd xishuashua-exam-practice
npm start
```

浏览器打开 <http://localhost:5173>。Windows 也可以双击「启动习刷刷.cmd」。同一局域网手机可以打开 `http://电脑IP:5173`，此时电脑需保持运行。

## Android

下载 APK 后可安装在 Android 8.0 及以上系统。Android 版本内置学习界面，使用时不需要电脑运行。项目的 GitHub Actions 会在每次提交时构建调试 APK，可在运行详情的 Artifacts 中下载。

本地构建需要 Android SDK Platform 35、Build Tools 34.0.0 和 **JDK 17**：

```sh
cd android
./gradlew assembleDebug lintDebug
```

Windows 执行 `gradlew.bat assembleDebug lintDebug`。或使用 Android Studio 打开 `android` 文件夹。Gradle 构建会自动同步 `public/`，APK 输出到 `android/app/build/outputs/apk/debug/app-debug.apk`。调试包用于试用，正式分发请使用自己的签名证书；不同签名之间不能直接覆盖升级。

## 配置 AI

在「设置 → AI 解析配置」中填写：

1. API 基础地址，如 `https://api.openai.com/v1`，或其他兼容服务商地址。
2. 服务商支持的模型名称。
3. 自己的 API Key，然后测试并保存。

AI 识别、知识点解析、出题和追问会产生服务商请求，可能计费。缺少配置时，自动识别与普通刷题仍可使用。

Key 默认只留在当前会话；主动勾选后保存在本机浏览器存储。没有硬件密钥库加密承诺，备份不含 Key。Android 通过限定来源的原生通道发起 HTTPS 请求；旧 WebView 不支持消息通道时回退到网页请求，可能受 CORS 限制。

本地 Node 服务适合个人或可信局域网，不带多人账户鉴权，不应直接暴露到公网。

## 从知识点到试卷

1. 在「知识点与资料」导入资料或粘贴文字。
2. 点击「AI 解析」查看概念、示例和易错点。解析保存在本机，原文也会保留。
3. 点击「生成试卷」，选择题量、题型、难度与要使用的资料片段。
4. 查看全部题目、答案和解析，需要时修改，再确认导入为独立题库。

单次知识点上下文上限为 24000 字；较长资料可自行选择片段。试卷每批最多生成 5 题以减少输出截断；部分请求失败会明确标出部分结果。关闭进度窗口会取消后续处理，但已发出的请求可能已计费。

## 示例题库

公开仓库仅带 **TURNSO 原创示例题库**，JSON 例子见 [examples/demo-questions.json](examples/demo-questions.json)。个人资料、学习进度、API Key 和本机马原题库不在公开仓库中；使用者可以自行导入有权使用的题库。

```json
{
  "questions": [
    {
      "stem": "哪个做法更有利于保护账户？",
      "type": "single",
      "options": ["多个网站共用密码", "启用双重验证"],
      "answer": ["B"],
      "explanation": "双重验证可以在密码之外增加一道验证。"
    }
  ]
}
```

判断题用 `options: ["正确", "错误"]`，对应答案 A / B；多选用如 `answer: ["A", "C"]`。

## 开发和验证

```sh
npm test
```

纯逻辑测试使用 Node 内置测试运行器。可选浏览器流程测试需要自行安装 Playwright 与 Chrome/Edge，并先启动服务：

```sh
npm install --no-save --package-lock=false playwright
node tests/learning-tools-browser.cjs
```

AI 测试使用模拟返回，不会消耗真实 API。模型抽取正确率、真实付费服务商及不同 Android 真机仍需单独验证。

代码结构：`public/` 为前端和共用解析模块，`server.mjs` 为本地服务与 AI 代理，`android/` 为 Android 外壳，`tests/` 为测试。`public/builtin-banks.json` 控制可选的内置题库；个人导入的数据保存在 IndexedDB 中。

## 开源协议与署名

Copyright © 2026 **TURNSO**。原创代码按 **GNU GPL 第 3 版（GPL-3.0-only）** 发布，详见 [LICENSE](LICENSE) 和 [NOTICE](NOTICE)。你可以按该协议使用、研究、修改和再分发；分发修改版时应遵守 GPL 的源码与许可要求。本软件不提供任何担保。

第三方组件保留其许可和署名，见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。用户导入的题库和学习资料不因使用本工具而自动变为 GPL 内容。

欢迎阅读 [贡献说明](CONTRIBUTING.md) 和 [安全说明](SECURITY.md)，通过 Issue / Pull Request 参与改进。
