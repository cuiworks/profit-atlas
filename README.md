# ProfitAtlas · 有利可图

**一杯 15 元的鲜果茶，店主、品牌和外卖平台各赚多少？**

用一句话描述一笔消费，ProfitAtlas 就能生成一张交互式利润图。沿着连线看谁向谁付钱，展开一个环节看它靠什么赚钱。你可以用内置示例离线体验，也可以接入 AI 拆解感兴趣的生意。

[快速开始](#快速开始) · [读懂利润图](#读懂利润图) · [接入模型](#接入模型) · [开发与测试](#开发与测试) · [HTTP API](#http-api)

![15 元鲜果茶示例。品牌总部占利润池的 21%，外卖与投流平台占 22%，加盟店主占 11%。图中已展开品牌和平台的收入来源。](docs/images/fresh-tea.png)

> 图中数字来自内置示例。演示模式使用预设规则，AI 模式使用模型估算。两者都适合探索商业假设，实际经营数据需要另行核实。

## 快速开始

推荐使用 **Node.js 24**，项目直接使用内置的 `node:sqlite`。无需安装第三方依赖、单独部署数据库或申请 API 密钥。

下载或克隆仓库后，在项目根目录运行以下命令，仅允许本机访问。

```bash
# macOS / Linux
HOST=127.0.0.1 npm start
```

```powershell
# Windows PowerShell
$env:HOST = "127.0.0.1"
npm start
```

打开 [首页](http://127.0.0.1:3000/)，输入「夜市 15 元烤冷面」或「一次 98 元的宠物洗澡」，点击 **生成版图**。未配置密钥时，生成和拆解都在本地完成。

首次启动时，空数据库会自动载入两个示例。可以从 **历史** 打开，也可以直接试试这两个链接。

- [15 元鲜果茶](http://127.0.0.1:3000/?id=seed-fresh-tea-15&expanded=n_platform,n_brand) 已展开品牌和平台，方便比较两者的利润来源。
- [小区快递驿站](http://127.0.0.1:3000/?id=seed-parcel-station&mode=fixed&metric=unitAmount) 按单笔利润展示，看看派件和寄件副业各赚多少。

## 读懂利润图

在鲜果茶示例中，消费者付了 **15 元**，图中 7 个主要环节的单笔净利润合计 **4.77 元**。这 4.77 元就是右下角的「总利润池」。点击 **外卖与投流平台**，可以用三个角度看同一笔生意。

| 指标 | 回答的问题 | 示例中的平台 |
| --- | --- | --- |
| 单笔利润 | 每卖出一杯，平台估计能赚多少？ | 1.05 元 |
| 净利率 | 平台自己的收入中，有多少是净利润？ | 1.05 ÷ 3.00 = 35% |
| 利润占比 | 全链条的净利润中，平台占多少？ | 1.05 ÷ 4.77 ≈ 22% |

图中平台旁的两个蓝色节点解释了这 1.05 元的来源。基础佣金抽成贡献 **0.43 元**，竞价投流广告贡献 **0.62 元**。这两项已经计入平台利润，所以计算总利润时只加总主节点。

### 继续探索

- 点击节点高亮关联路径，点 **+** 展开或生成下级，最多 6 层。选择 **AI 重拆** 会替换该节点原有的下级内容。
- 在 **自由网状** 中拖动节点、平移画布或用滚轮缩放。切换到 **固定版图** 可以锁定布局。
- 打开 **市场竞争**，找到「9.9元现磨咖啡」，点击 **透视它** 生成另一张图。
- 收藏当前网址可以在同一服务中恢复指标、布局模式、选中节点和展开路径。版图保存在服务端 SQLite 中，拖动后的坐标不会写入网址。

## 接入模型

如需根据具体场景生成分析，使用兼容 OpenAI Chat Completions 的模型服务。首次配置时，将 [`.env.example`](.env.example) 复制为 `.env`，已有文件可直接编辑。

```dotenv
HOST=127.0.0.1
AI_BASE_URL=https://api.openai.com/v1
AI_MODEL=gpt-4o-mini
AI_API_KEY=
```

填入服务商提供的密钥和模型名，重启 `npm start`。后端会自动在基础地址后追加 `/chat/completions`。使用免鉴权的本地服务时，也需将 `AI_API_KEY` 设为非空占位值（如 `local`）才能启用模型调用。

在版图网址末尾加上 `&usage=true`，可在桌面端左下角查看当前模式、耗时和模型返回的 Token 用量。[查看示例](http://127.0.0.1:3000/?id=seed-fresh-tea-15&usage=true)。也可以在 **历史** 中查看每张图的来源标签「示例」「演示」或「AI」。

<details>
<summary>全部环境变量与默认值</summary>

进程环境变量优先于项目根目录的 `.env`。下表列出未设置时的默认值。

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `HOST` | `0.0.0.0` | 监听所有 IPv4 网卡。仅本机使用时设为 `127.0.0.1` |
| `PORT` | `3000` | HTTP 端口 |
| `DATABASE_PATH` | `./data/p2flat.db` | 相对项目根目录的路径或绝对路径。设为 `:memory:` 时退出即清空 |
| `LOG_LEVEL` | `info` | 可选 `debug`、`info`、`warn`、`error`、`silent` |
| `AI_BASE_URL` | `https://api.openai.com/v1` | 模型服务基础地址 |
| `AI_MODEL` | `gpt-4o-mini` | 模型名或推理接入点 ID |
| `AI_API_KEY` | 空 | 非空时启用模型调用 |
| `AI_FALLBACK_DEMO` | `true` | 仅在密钥为空时启用演示。模型请求失败时会返回错误 |
| `AI_TEMPERATURE` | 空 | 留空使用模型默认采样温度 |
| `AI_REASONING_EFFORT` | 空 | 按模型支持情况设置推理强度 |
| `AI_RESPONSE_FORMAT_JSON` | `true` | 请求模型返回 JSON 对象 |
| `AI_TIMEOUT_MS` | `90000` | 单次模型请求的超时时间，单位为毫秒 |

</details>

### 数据与访问范围

当前服务没有内置登录或用户隔离。能访问服务的人可以查看、修改和删除版图，也可以触发模型调用。请按需限制访问范围。启用远程模型后，生成时会发送输入文本，拆解时会发送节点及其上下文。默认日志会记录输入内容，请避免输入敏感信息，也请勿提交 `.env` 和本地数据库。

## 开发与测试

```bash
npm run dev      # 监听服务端代码变更并重启
npm test         # 运行数据校验、接口与持久化测试
npm run db:seed  # 仅在数据库为空时写入两个示例
```

前端使用原生 JavaScript 和 SVG，无需构建。后端将模型和演示生成器的输出统一为 `2.1-graph` 格式，便于单独修改生成逻辑或可视化效果。

| 想改什么 | 从这里开始 |
| --- | --- |
| 提示词、演示数据生成、模型请求 | [aiService.js](src/services/aiService.js) |
| 节点校验、层级限制、利润占比归一化 | [graphSchema.js](src/schema/graphSchema.js) |
| 示例版图、SQLite 读写 | [seed.js](src/db/seed.js) · [graphRepo.js](src/db/graphRepo.js) |
| 画布布局、节点交互、网址状态 | [networkPlayer.js](public/js/networkPlayer.js) · [main.js](public/js/main.js) |
| HTTP 接口及测试 | [api.js](src/routes/api.js) · [api.test.js](tests/api.test.js) · [schema.test.js](tests/schema.test.js) |

## HTTP API

启动服务后，可以直接用 HTTP 请求生成并保存一张版图。

```bash
curl -sS http://127.0.0.1:3000/api/graphs/generate \
  -H 'Content-Type: application/json' \
  -d '{"prompt":"夜市 15 元烤冷面"}'
```

成功时返回 HTTP `201`。使用响应中的 `graph.id` 打开 `/?id=<graph.id>`，或读取 `graph.schema.nodes` 获取可拆解的节点 ID。`sourceMode` 表示本次生成使用了 `demo` 或 `ai`。

| 方法 | 路径 | 用途 |
| --- | --- | --- |
| GET | `/api/health` | 查看模型配置状态、版图数量及累计用量 |
| GET | `/api/graphs?q=关键词&limit=50` | 按标题或输入内容搜索，最多返回 100 条 |
| POST | `/api/graphs/generate` | 提交 `{"prompt":"夜市 15 元烤冷面"}` 生成版图 |
| GET | `/api/graphs/:id` | 读取完整版图及其 Schema |
| PUT | `/api/graphs/:id` | 提交完整的 `schema` 对象及可选字段 `autoRebalance` |
| POST | `/api/graphs/:id/nodes/:nodeId/expand` | 重新生成并保存该节点的子树 |
| DELETE | `/api/graphs/:id` | 删除指定版图 |

手动修改时，先读取 `graph.schema`，再将修改后的对象放入请求体的 `schema` 字段。`autoRebalance` 默认为 `false`。设为 `true` 时，服务会将主节点的 `profitShare` 按比例调整到合计 100%，单笔利润和净利率仍需自行核对。
