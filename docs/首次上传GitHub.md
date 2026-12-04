# 第一次上传 GitHub

项目署名为 **TURNSO**，仓库名 **xishuashua-exam-practice**，开源协议 **GPL-3.0-only**。README、LICENSE、NOTICE 和第三方声明已准备好。

## 首次登录

在 GitHub CLI 中运行 `gh auth login --hostname github.com --git-protocol https --web`，使用浏览器授权。只在 GitHub 官方网站输入设备码；不要把密码或访问令牌发到聊天里。

## 上传准备好的目录

进入本任务提供的 `xishuashua` 发布目录。它包含完整源码、Gradle Wrapper 和原创示例题库，不含本机学习数据、个人马原题库、API Key、SDK 和编译缓存。

```powershell
git status
gh repo create TURNSO/xishuashua-exam-practice --public --source . --remote origin --push --description "习刷刷：本地优先的刷题、AI题库识别与知识点出题工具，由 TURNSO 开发，GPL-3.0"
```

以上命令只应用于已经初始化、提交、且确认属于你的发布目录。如果同名仓库已存在，先查看仓库内容，再决定是克隆现有仓库更新还是改名，不要强制覆盖。

## 不用命令行的方法

1. 登录 GitHub，在右上角选择 New repository。
2. Owner 选择自己的账号，Repository name 填 `xishuashua-exam-practice`，选择 Public。
3. 不要重复勾选生成 README、.gitignore 或 License，因为项目已经包含这些文件。
4. 创建后可用 GitHub Desktop 的 Add local repository 加入发布目录，再 Publish/Push。

上传后查看 Actions：自动运行 Node 测试和 Android 构建。构建完成后可在对应运行的 Artifacts 下载调试 APK。

后续改动用 `git add`、`git commit`、`git push` 更新；不要删除 `.git` 或上传带有私密配置的整个工作盘。
