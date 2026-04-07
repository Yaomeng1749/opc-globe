# OPC Globe 城市信号操作台

`OPC Globe` 是一个面向 OPC（One Person Company / Online Project Creator）平台的产品原型。它不是单纯的 3D 地球仪展示页，而是把 **全球热点发现、城市作战室、项目榜单、实时信号流和真实模型分析** 串成一条可演示的产品链路。

完整方案说明见：[INTERVIEW_SOLUTION.md](./INTERVIEW_SOLUTION.md)

---

## 1. 面试官先看什么

### 1.1 我做了什么

这个项目实现了一套 `City Signal OS`：

1. **全球地球主舞台**：首页用 3D 地球展示全球 OPC 热点城市，并提供右侧滚动城市目录。
2. **城市作战室**：点击城市后进入 `City War Room`，查看该城市的完整项目池、项目评分、来源和直达链接。
3. **全站信号流**：第二页展示实时活动流与每周精选，信号流会自动轮播并定时刷新。
4. **内嵌智能分析**：首页和城市页都内置 AI Analyst，可以对城市、项目、评分和来源继续追问。
5. **真实模型策略**：AI 分析必须调用真实 provider；没有连接模型时，只展示原始资料，不伪造回答。

### 1.2 主要创新点

| 创新点 | 说明 |
|------|------|
| **地球仪变成入口层** | 不是只展示点位，而是通过城市点位进入城市作战室 |
| **城市作战室** | 每个城市不是只给 Top 3，而是展示完整项目总榜、评分标准和所有项目链接 |
| **公开评分体系** | 每个项目有 Platform Score，并拆成 Momentum、Reach、Quality、Trust 等维度 |
| **信号流 + 每周精选** | 把项目变化做成统一入口，而不是静态卡片列表 |
| **真实模型阻断策略** | 无模型时不输出伪 AI 结论，连接模型后才生成解释和引用 |
| **同一份数据驱动多个界面** | Globe、城市页、信号流和 AI Analyst 都读取同一份 snapshot，避免前后割裂 |

### 1.3 当前已实现范围

- 3D Globe 首页
- 20 个热点城市
- 100 个项目
- 288 条公开来源
- 城市项目总榜
- 项目详情卡片
- 公开评分标准
- 实时信号流轮播
- 每周精选
- 首页 / 城市页内嵌 AI Analyst
- `codex-cli / OpenAI-compatible / Anthropic` provider 连接层

---

## 2. 产品结构

```text
首页 / Global Globe
  ├─ 3D 地球热点图
  ├─ 城市热区滚动目录
  ├─ 焦点城市卡片
  └─ 全局内嵌智能分析

信号页 / Signal Feed
  ├─ 实时活动流
  ├─ 每周精选
  └─ 全局内嵌智能分析

城市页 / City War Room
  ├─ 城市总览
  ├─ AI Top 3 智能解读（按需触发）
  ├─ 全量项目总榜
  ├─ 项目详情卡片
  ├─ 评分标准
  └─ 城市内嵌智能分析

模型页 / Provider Settings
  ├─ 本机 Codex CLI
  ├─ OpenAI-compatible
  └─ Anthropic
```

---

## 3. 技术架构

```text
┌───────────────────────────────────────────────────────────────────┐
│                       前端层（Next.js / React）                    │
│  ┌──────────────┐ ┌────────────────┐ ┌────────────────────────┐  │
│  │ Home Globe   │ │ City War Room  │ │ Inline AI Analyst      │  │
│  │ 全球地球主舞台 │ │ 城市项目总榜     │ │ 首页 / 城市页内嵌问答    │  │
│  └──────┬───────┘ └───────┬────────┘ └──────────┬─────────────┘  │
│         │                 │                      │                │
│         └─────────────────┴──────── REST ───────┘                │
└───────────────────────────┬───────────────────────────────────────┘
                            │
┌───────────────────────────┴───────────────────────────────────────┐
│                   应用服务层（Next.js Route Handlers）             │
│  /api/hotspots  /api/city/[slug]  /api/copilot  /api/provider/test │
└───────────────────────────┬───────────────────────────────────────┘
                            │
┌───────────────────────────┴───────────────────────────────────────┐
│                       Runtime / 聚合与评分层                       │
│  Snapshot Runtime / Project Scoring / City Snapshot Builder       │
│  Provider Runtime: codex-cli / OpenAI-compatible / Anthropic      │
└───────────────────────────┬───────────────────────────────────────┘
                            │
┌───────────────────────────┴───────────────────────────────────────┐
│                            数据来源层                              │
│  GitHub Search / Homepage / Bundled Snapshot / cityIndex          │
└───────────────────────────────────────────────────────────────────┘
```

---

## 4. 技术选型与理由

| 模块 | 技术 | 理由 |
|------|------|------|
| App 框架 | `Next.js 14 + React` | 页面、API、客户端组件和构建流程都在同一工程内，适合快速迭代 |
| 3D 地球 | `react-globe.gl` | 基于 Three.js，能快速实现地球材质、点位、标签和交互 |
| 样式 | `Tailwind CSS` | 方便快速调整深色大盘、玻璃态卡片、响应式布局 |
| 数据聚合 | `GitHub Search + Homepage + bundled snapshot` | 公开来源可访问、可引用，fallback 保证页面不空 |
| 模型接入 | `codex-cli / OpenAI-compatible / Anthropic` | 无 API key 时可复用本机 Codex；也保留云端模型兼容 |
| 数据刷新 | `轮询 + 前端轮播` | 当前阶段优先稳定和可控，后续可升级 WebSocket / SSE |

---

## 5. 数据流

```text
公开来源（GitHub / Homepage / Bundled Snapshot）
                ↓
       Snapshot Runtime 聚合数据
                ↓
     计算城市热区 / 项目分数 / 信号流 / 每周精选
                ↓
         写入 Unified Snapshot Cache
                ↓
  ┌─────────────┼─────────────┬──────────────┐
  ↓             ↓             ↓              ↓
首页 Globe   城市作战室     信号流页面      内嵌智能分析
点位展示      项目总榜        自动轮播        读取同一份上下文
```

当前实时策略：

- 信号流每 `5 秒`自动轮播
- 首页每 `20 秒`重新请求 `/api/hotspots`
- 城市页先展示原始项目资料，AI 分析由用户按需触发

---

## 6. 项目评分机制

每个项目都有 `Platform Score`，并拆解为多个维度：

| 维度 | 权重 | 含义 |
|------|------|------|
| Momentum | 25% | 最近活跃度、更新频率、增长信号 |
| Reach | 20% | stars、传播面、可见度 |
| Product quality proxy | 15% | 官网完整度、项目描述、文档代理信号 |
| Commercial trust | 15% | 商业化或产品成熟度线索 |
| City fit | 10% | 项目与城市生态的匹配度 |
| Source credibility | 10% | 公开来源数量与质量 |
| Freshness | 5% | 数据和信号的新鲜程度 |

城市页会展示全部项目，而不是只展示前三名。Top 3 排在最前，但长尾项目仍然可以访问和比较。

---

## 7. 未来可扩展空间

1. **真正实时事件推送**：把当前轮询升级为 WebSocket / SSE。
2. **热点预测层**：基于最近信号预测下一个可能爆发的城市。
3. **时间轴回放**：查看城市和项目在一周或一个月内的变化轨迹。
4. **城市对比模式**：比较两个城市的项目结构、评分分布和赛道差异。
5. **交易脉冲层**：把收购、转让、价格波动做成可操作的 Deal Pulse 模块。
6. **赛道视图**：从地理视图切到赛道地图或项目生态图谱。
7. **多 Agent 分析链路**：把当前 AI Analyst 扩展为 Scout / Benchmarker / Operator 多角色分析。

---

## 8. 本地运行

```bash
npm install
npm run dev -- --hostname 127.0.0.1 --port 3000
```

生产构建：

```bash
npm run build
npm run start -- --hostname 127.0.0.1 --port 3000
```

可选环境变量：

```bash
GITHUB_TOKEN=
GITHUB_PAT=
```

---

## 9. 页面入口

- 首页：`/`
- 城市作战室：`/city/[slug]`
- 模型连接：`/settings/provider`
- 旧 Copilot 入口：`/copilot`，当前只做兼容跳转

---

## 10. 关键文件

| 文件 | 作用 |
|------|------|
| `src/app/page.tsx` | 首页 Globe、信号页、全局智能分析 |
| `src/app/city/[slug]/page.tsx` | 城市作战室 |
| `src/components/Globe/GlobeScene.tsx` | 3D 地球渲染 |
| `src/components/Home/HomeHotspotRail.tsx` | 城市热区滚动目录 |
| `src/components/Insights/InlineAnalystPanel.tsx` | 内嵌智能分析 |
| `src/lib/runtime/opcAggregation.ts` | 数据聚合、评分和模型调用 |
| `INTERVIEW_SOLUTION.md` | 面试官阅读版完整方案说明 |
