# Moonote Backend

这是 Moonote 手机端原型的轻量后端。

现在后端按这条链路组织：

`API 接口层 -> 输入预处理器 -> Day Profile Compiler -> Diary Generator -> 输出检查与修正 -> 数据保存 -> 用户反馈与偏好更新`

其中：

- `输入预处理器` 和 `Diary Generator` 预留给本地模型
- 默认按 `Ollama + gemma3:4b` 配置
- 你可以把自己测试好的 prompt 直接填进 [server/src/prompts.ts](/Users/hexingni/Desktop/Moonote/server/src/prompts.ts:1)
- 当前原型数据会持久化到 `server/data/store.json`

## 启动

注意：后端脚本现在也是从项目根目录运行，不是进入 `server/` 目录单独跑。

先安装新增依赖：

```bash
npm install
```

启动服务：

```bash
npm run server
```

如果 Ollama 还没启动，先执行：

```bash
ollama serve
```

推荐在项目根目录执行：

```bash
cd /Users/hexingni/Desktop/Moonote
npm run server
```

默认地址：

```text
http://localhost:3001
```

本地模型环境变量可以参考：

```bash
cp server/.env.example server/.env
```

如果你本机已经跑着 Ollama，并且模型就是 `gemma3:4b`，默认值基本能直接用。

## 已有接口

- `GET /health`
- `GET /api/system/model`
- `GET /api/system/model/status`
- `GET /api/today`
- `POST /api/reflections`
- `GET /api/day-profile`
- `POST /api/drafts`
- `GET /api/drafts/box`
- `POST /api/drafts/adjust`
- `POST /api/diaries`
- `POST /api/feedback`
- `GET /api/diaries`
- `GET /api/diaries/:id`
- `PUT /api/diaries/:id`
- `GET /api/resonance`
- `POST /api/resonance`
- `POST /api/schedule/import`
- `GET /api/privacy`
- `PUT /api/privacy`
- `GET /api/pipeline/latest`

## 当前实现

- 使用 `Express + TypeScript`
- 当前为本地 JSON 持久化，不接数据库
- 本地模型默认走 `Ollama`
- 如果本地模型暂时不可用，且 `ALLOW_MOCK_FALLBACK=true`，会退回到 mock 逻辑，方便你先联调前端
- 适合原型联调，不适合生产环境
