# Moonote

中文 | [English](#english)

Moonote 是一个中文移动端日记原型项目。它尝试把用户当天的主动输入、轻量生活信号和本地模型生成能力结合起来，帮助用户形成更自然、更贴近个人状态的日记记录体验。

目前这个仓库已经不只是静态原型，而是一个可以本地跑通主要流程的工作原型。

## 中文

### 项目简介

Moonote 目前包含：

- `Expo + React Native` 手机前端
- `Express + TypeScript` 本地后端
- `SQLite` 本地数据持久化
- `Ollama + gemma3:4b` 本地模型调用链路

### 当前能力

目前已经打通的主要能力有：

- 保存当天输入并生成 `Day Profile`
- 生成、调整、保存日记草稿
- 草稿箱持久化
- 按日期查看当天日记
- 共鸣内容的分享、点赞与回应计数
- 本地图片上传到 `server/data/uploads/`
- AI 助手最小问答接口

### 项目结构

```text
Moonote/
├── App.tsx                  # Expo 前端主界面
├── src/                     # 前端主题与辅助代码
├── server/
│   ├── src/
│   │   ├── index.ts         # 后端入口
│   │   ├── pipeline/        # 生成流程编排
│   │   ├── repositories/    # SQLite 仓储层
│   │   └── services/        # 模型、媒体与处理服务
│   └── data/                # 本地数据库与上传文件
├── scripts/
└── README.md
```

### 环境要求

建议本地环境至少满足：

- Node.js `25+`
- npm
- Ollama
- 已安装模型 `gemma3:4b`

如果 Ollama 还没有准备好，可以先确认：

```bash
ollama serve
ollama list
```

### 安装依赖

在项目根目录执行：

```bash
npm install
```

### 启动后端

在项目根目录执行：

```bash
npm run server
```

默认后端地址：

```text
http://localhost:3001
```

常用接口：

```text
http://localhost:3001/
http://localhost:3001/health
http://localhost:3001/api/today
http://localhost:3001/api/diaries
http://localhost:3001/api/drafts/box
http://localhost:3001/api/system/model/status
```

### 启动前端

在项目根目录执行：

浏览器联调：

```bash
npm run web
```

iPhone Simulator：

```bash
npm run ios
```

Android 模拟器：

```bash
npm run android
```

如果只想打开 Expo 开发面板：

```bash
npm run start
```

### 推荐联调方式

最常用、也最稳定的本地联调方式是开两个终端。

终端 1：

```bash
ollama serve
npm run server
```

终端 2：

```bash
npm run web
```

如果你想在手机上预览：

1. 执行 `npm run start`
2. 保证手机和电脑在同一网络
3. 用 Expo Go 扫描二维码

### 本地数据

本地后端会在以下位置写入数据：

- `server/data/moonote.sqlite`
- `server/data/uploads/`

这些文件已经加入 `.gitignore`，默认不会提交到 GitHub。

### 当前状态

这个仓库目前适合：

- 本地联调
- 功能验证
- 小范围测试

如果后续要进入多人测试、线上部署或正式发布，仍然建议继续补：

- 远程可访问的后端部署方案
- 更完整的媒体与账号体系
- 系统日历/健康数据的真实接入
- 更完整的共鸣社区逻辑

---

<a id="english"></a>

## English

### Overview

Moonote is a Chinese mobile journaling prototype. It combines active user input, lightweight daily signals, and local model generation to create a more natural and personal journaling experience.

This repository is no longer just a static prototype. It is now a working local prototype with the main flow connected end to end.

### Tech Stack

Moonote currently includes:

- `Expo + React Native` mobile frontend
- `Express + TypeScript` local backend
- `SQLite` local persistence
- `Ollama + gemma3:4b` local model pipeline

### Current Features

The following core features are already connected:

- Save daily input and generate a `Day Profile`
- Generate, revise, and save diary drafts
- Persistent draft box
- View diary entries by date
- Share to resonance feed with likes and reply counts
- Upload local images to `server/data/uploads/`
- Minimal AI assistant Q&A endpoint

### Project Structure

```text
Moonote/
├── App.tsx                  # Main Expo frontend screen
├── src/                     # Frontend theme and helpers
├── server/
│   ├── src/
│   │   ├── index.ts         # Backend entry
│   │   ├── pipeline/        # Generation pipeline
│   │   ├── repositories/    # SQLite repository layer
│   │   └── services/        # Model, media, and processing services
│   └── data/                # Local database and uploaded files
├── scripts/
└── README.md
```

### Requirements

Recommended local environment:

- Node.js `25+`
- npm
- Ollama
- Installed model `gemma3:4b`

You can verify your Ollama setup with:

```bash
ollama serve
ollama list
```

### Install Dependencies

From the project root:

```bash
npm install
```

### Start the Backend

From the project root:

```bash
npm run server
```

Default backend URL:

```text
http://localhost:3001
```

Common endpoints:

```text
http://localhost:3001/
http://localhost:3001/health
http://localhost:3001/api/today
http://localhost:3001/api/diaries
http://localhost:3001/api/drafts/box
http://localhost:3001/api/system/model/status
```

### Start the Frontend

From the project root:

Web:

```bash
npm run web
```

iPhone Simulator:

```bash
npm run ios
```

Android Emulator:

```bash
npm run android
```

If you only want the Expo dev menu:

```bash
npm run start
```

### Recommended Local Workflow

The most stable local setup is to use two terminals.

Terminal 1:

```bash
ollama serve
npm run server
```

Terminal 2:

```bash
npm run web
```

If you want to preview on a phone:

1. Run `npm run start`
2. Make sure your phone and computer are on the same network
3. Scan the QR code with Expo Go

### Local Data

The backend writes local data to:

- `server/data/moonote.sqlite`
- `server/data/uploads/`

These files are already included in `.gitignore` and are not intended to be committed.

### Project Status

This repository is currently best suited for:

- Local development
- Feature validation
- Small-scale testing

Before broader testing or deployment, the following areas would still benefit from further work:

- A remotely accessible backend deployment path
- More complete media and account flows
- Real integration with calendar and health data
- A fuller resonance/community system

## License

If you plan to keep this repository public, adding a clear open-source license such as `MIT` is recommended.
