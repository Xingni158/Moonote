# Moonote

Moonote 是一个中文移动端日记原型项目。

现在这个仓库里：

- 前端是 `Expo + React Native`
- 后端是根目录脚本启动的 `Express + TypeScript`
- 后端数据现在走本地 `SQLite`
- 本地模型默认走 `Ollama + gemma3:4b`
- 前后端都从项目根目录运行

目前已经打通的主要能力：

- 保存当天输入并生成 `Day Profile`
- 生成、调整、保存日记草稿
- 草稿箱持久化
- 日历按日期查看当天日记
- 共鸣分享、点赞、回应计数
- 本地图片上传到 `server/data/uploads`
- AI 助手最小问答接口

## 先安装依赖

在项目根目录执行：

```bash
npm install
```

## 运行后端

在项目根目录执行：

```bash
npm run server
```

如果你的 Ollama 服务还没启动，先开一个终端执行：

```bash
ollama serve
```

默认后端地址：

```text
http://localhost:3001
```

常用接口：

```text
http://localhost:3001/
http://localhost:3001/health
http://localhost:3001/api/diaries
http://localhost:3001/api/drafts/box
http://localhost:3001/api/system/model/status
```

## 运行前端

同样在项目根目录执行。

如果你想在电脑浏览器里先联调：

```bash
npm run web
```

如果你想在 iPhone Simulator 里运行：

```bash
npm run ios
```

如果你想在 Android 模拟器里运行：

```bash
npm run android
```

如果你只是想打开 Expo 开发面板，让它给你二维码或手动选平台：

```bash
npm run start
```

## 最常用的联调方式

一般推荐开两个终端，都在项目根目录：

终端 1：

```bash
npm run server
```

终端 2：

```bash
npm run web
```

如果你要在自己手机上预览：

1. 先执行 `npm run start`
2. 保证手机和电脑在同一网络
3. 用 Expo Go 扫码打开

如果你要在 iPhone 模拟器里看：

终端 2 改成：

```bash
npm run ios
```

## 可用脚本

根目录 `package.json` 里的主要脚本：

```bash
npm run start
npm run web
npm run ios
npm run android
npm run server
npm run typecheck
npm run typecheck:server
```

## 推荐顺序

最稳的本地联调顺序是：

1. `ollama serve`
2. `npm run server`
3. `npm run web`

如果你想看 iPhone 端效果，就把第 3 步改成：

```bash
npm run ios
```

## 数据文件

本地后端会在下面这些位置写数据：

- `server/data/moonote.sqlite`
- `server/data/uploads/`

这些都已经加入 `.gitignore`，不建议直接提交到 GitHub。
