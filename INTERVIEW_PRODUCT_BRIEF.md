# OPC Globe 面试官介绍稿

## 1. 产品一句话

`OPC Globe` 是一个面向独立开发者生态的 `Globe-first Founder Copilot`。  
它把公开项目、城市热点、来源证据和大模型分析整合到同一套体验里，用 3D 地球仪回答两个问题：

1. `哪里` 正在形成新的 OPC 热点城市  
2. `为什么` 这个城市里某些项目最值得关注

它不是一个单纯的可视化 demo，而是一个把 `数据聚合 + 城市洞察 + 实时 LLM 分析 + Agent 问答` 串起来的平台原型。

---

## 2. 整体架构

从产品层看，当前版本分成三层：

### 2.1 Visual Layer
- 首页 `/` 以 3D Globe 为主舞台，只展示城市级 hotspot、热度、来源状态和入口导航
- 城市页 `/city/[slug]` 聚焦单个城市，展示候选项目、来源、Top 3 分析结果和全量项目库
- `/copilot` 是独立工作台，用于继续问城市、项目和热点之间的关系

### 2.2 System Layer
- 聚合公开来源，形成统一的 `HotspotSnapshot`
- 由同一份 snapshot 派生首页热点、城市候选项目和 Copilot 上下文
- 通过 provider runtime 调用真实模型，而不是在前端伪造结论

### 2.3 Agent / Intelligence Layer
- 城市页调用模型完成 `Top 3 ranking + score breakdown + evidence citation`
- Copilot 页围绕同一份 snapshot 做对话式分析
- 所有正式分析都要求带 `Sources`，避免“看起来像分析，实际无证据”

---

## 3. 当前技术架构总览

```mermaid
flowchart LR
    A["Public Sources<br/>GitHub / Homepage / Product links"] --> B["Aggregation Runtime<br/>src/lib/runtime/opcAggregation.ts"]
    F["Bundled Snapshot Fallback<br/>src/lib/seedData.ts"] --> B
    B --> C["HotspotSnapshot / CitySnapshot"]
    C --> D["Next.js Route Handlers<br/>src/app/api/*"]
    D --> E["React App Router Pages<br/>Home / City / Copilot / Provider"]
    E --> G["Globe UI<br/>react-globe.gl + three.js"]
    E --> H["Analysis UI<br/>Top 3 cards / citations / copilot"]
    I["Provider Runtime<br/>codex-cli / OpenAI-compatible / Anthropic"] --> D
    J["Browser Local Storage<br/>provider config"] --> E
```

### 3.1 前端
- `Next.js 14 App Router`
- `React + TypeScript`
- `Tailwind CSS`
- `react-globe.gl + three.js`

### 3.2 服务端
- Next.js route handlers 作为轻量 API 层
- `src/lib/runtime/opcAggregation.ts` 负责聚合、缓存、排序、模型调用
- provider runtime 支持：
  - `codex-cli`
  - `openai-compatible`
  - `anthropic`

### 3.3 数据层
- `ProjectLead`: 项目级对象
- `SourceAttribution`: 来源记录
- `CityHotspot`: 首页城市热点
- `CitySnapshot`: 单城市候选池
- `CityAnalysis`: 大模型返回的城市分析结果

---

## 4. 技术选型与理由

### 4.1 为什么用 Next.js 14 App Router
- 同时需要页面渲染、前端交互和 API route，Next.js 一套就能覆盖
- 面试 demo 的部署和结构都更轻，不需要前后端拆仓
- 城市页和 Copilot 页天然适合路由化，而不是把所有功能挤在一个单页里

### 4.2 为什么用 React + TypeScript
- 这个项目的数据对象很多，`TypeScript` 能保证 `snapshot / analysis / provider` 结构一致
- 组件拆分清晰，方便把 Globe、城市分析、Copilot 工作台独立演示

### 4.3 为什么用 Tailwind CSS
- 这类 demo 迭代快，视觉层频繁调整，用 utility class 调整布局和状态成本最低
- 适合快速做玻璃态 panel、深色渐变、响应式 rail 这些面试演示需要的 UI

### 4.4 为什么用 react-globe.gl
- 比自己从零搭 three.js 球体更快，适合把开发时间集中在产品逻辑上
- 已经提供点、环、标签、相机控制这些 Globe 产品最常用的 primitives
- 对面试场景来说，重点不是“我能手搓球体”，而是“球体怎么变成平台入口”

### 4.5 为什么做 provider runtime 抽象
- 城市分析和 Copilot 都依赖真实模型，所以不能绑死某一家接口
- 支持 `codex-cli` 可以在没有公开 API key 的情况下直接复用本地 Codex 登录态
- 支持 `openai-compatible` 和 `anthropic`，后续更利于平台化和部署

### 4.6 为什么做 snapshot fallback
- GitHub API 有 rate limit，面试现场最怕页面空掉
- 因此系统设计成：`live aggregation 优先，bundled snapshot 兜底`
- 这样即使外部接口临时失败，Globe 和城市候选池仍可展示

---

## 5. 数据流时序图

下面是一次典型的“从首页点击城市，再触发真实 Top 3 分析”的链路：

```mermaid
sequenceDiagram
    participant U as User
    participant H as Home Page
    participant API as Next API
    participant AGG as Aggregation Runtime
    participant SRC as Public Sources / Fallback
    participant P as Provider Runtime
    participant C as City Page

    U->>H: 打开首页 /
    H->>API: GET /api/hotspots
    API->>AGG: getHotspotSnapshot()
    AGG->>SRC: 拉取 GitHub / fallback snapshot
    SRC-->>AGG: 项目、来源、城市线索
    AGG-->>API: HotspotSnapshot
    API-->>H: 城市热点 + 项目样本 + 来源统计
    H-->>U: 渲染 Globe + Hotspot Rail

    U->>H: 点击某个城市
    H->>C: 跳转 /city/[slug]
    C->>API: GET /api/city/[slug]
    API->>AGG: getCitySnapshotBySlug(slug)
    AGG-->>API: CitySnapshot
    API-->>C: 候选项目池 + 来源
    C-->>U: 先显示候选项目，不伪造分析

    C->>API: POST /api/city/[slug]/analysis
    API->>AGG: analyzeCityWithModel(slug, provider)
    AGG->>P: 调用真实模型
    P-->>AGG: Top 3 / reasons / citations / score breakdown
    AGG-->>API: CityAnalysis
    API-->>C: 返回真实分析结果
    C-->>U: 展示排名、理由、评分、来源链接
```

Copilot 页的数据流本质类似，只是把输入从“城市 slug”换成“自然语言问题”。

---

## 6. 3D 地球仪在 OPC 平台的功能玩法

当前 Globe 不只是背景板，而是平台的 `global navigation + signal surface`。

### 6.1 城市热点入口
- 每个城市是一个 hotspot
- 热点强度由项目数量、总体 momentum、来源密度共同决定
- 用户从地球仪点击城市，进入城市详情页

### 6.2 热点密度展示
- 点的高度和半径反映当前城市活跃度
- ring 动画表达热点在“持续扩散”而不是静态地图钉子
- label 让 Globe 不需要配很多说明文本也能被理解

### 6.3 全局视角到局部洞察
- 首页解决 `where`
- 城市页解决 `what`
- Copilot 解决 `why / compare / next`

这里有一个产品边界必须明确：
`Top 3` 表示平台当前最推荐优先查看的项目，不代表这个城市里剩余项目被忽略。
因此城市页同时保留 `Top 3 ranking` 和 `Full Project Library`，让平台既能输出判断，也保留完整可访问性。

### 6.4 OPC 平台语境里的玩法价值
- 对平台运营：快速定位值得重点扶持的城市和赛道
- 对 BD：看到每个城市的代表项目与公开证据
- 对投资 / 生态团队：把离散的公开线索汇总成城市级判断
- 对 founder：看到自己所在城市的对标项目和生态密度

### 6.5 可继续强化的 Globe 玩法
- 时间轴回放：看某个城市热点是如何在一周内升温的
- 城市之间迁移路径：显示项目、作者、开源活动的跨城流动
- 多层图层切换：项目层、人才层、资本层、社区层
- 预测层：给出“下一波可能升温的城市”而不是只展示当前热点

---

## 7. 平台的更多玩法

如果把它从 demo 继续做成平台，除了当前三页面，至少可以扩到下面几类能力：

### 7.1 City Intelligence
- 城市画像页
- 城市赛道分布
- 城市 Top movers 追踪
- 城市之间对比视图

### 7.2 Project Intelligence
- 项目详情页
- 项目生命周期追踪
- 项目来源图谱
- 项目和城市之间的双向跳转

### 7.3 Founder Copilot
- “帮我找值得认识的项目”
- “比较新加坡和旧金山在 agent tooling 上的机会”
- “如果我要在香港做开发者平台，现在该避开什么拥挤赛道”

### 7.4 Platform Ops
- 内部生态运营后台
- 自定义 scoring rubric
- 数据源健康监控
- 高价值项目订阅与告警

---

## 8. 评分系统设计

城市页里的 Top 3 不是简单按 stars 排序，而是先做结构化指标预计算，再交给模型做最终判断。

当前 rubric：

- `Momentum` 25%
- `Reach` 20%
- `Product quality proxy` 15%
- `Commercial trust` 15%
- `City fit` 10%
- `Source credibility` 10%
- `Freshness` 5%

设计原因：
- 只看 GitHub stars 会误伤真正的产品型项目
- 只看官网也会高估包装能力强但活跃度低的项目
- 必须同时看更新、来源数量、城市适配和成熟度，才更接近平台真正关心的“潜力”

最终页面呈现分成两层：
- `Project baseline metrics`：所有项目都展示 overall / momentum / reach / trust 等基础分数
- `Model ranking rationale`：只有 Top 3 会额外展示为什么被选中、引用了哪些来源，以及更细的 score breakdown

---

## 9. 未来可扩展空间

### 9.1 数据源扩展
- Product Hunt
- Hacker News
- X / 社区讨论热度
- GitHub release / commit feed
- 独立开发者目录与收入信号源

### 9.2 分析能力扩展
- 多 agent 拆分：
  - Scout 负责发现候选项目
  - Analyst 负责排名与解释
  - Operator 负责生成行动建议
- 更细的城市归属解析
- 更稳定的 evidence grounding 和引用机制

### 9.3 平台架构扩展
- 从 localStorage provider config 升级到服务端 session / org-level secrets
- 从内存缓存升级到 Redis / Postgres
- 增加定时聚合、增量刷新和任务编排
- 对外开放城市洞察 API

### 9.4 产品扩展
- Weekly city report
- Founder CRM
- 热点城市 watchlist
- 投资/生态团队协作面板

---

## 10. 这套方案为什么适合 OPC 面试

这个项目适合面试的原因，不在于它“做了一个球”，而在于它能展示三种能力同时成立：

### 10.1 产品感
- 知道什么时候该用 Globe
- 没把 Globe 当炫技组件，而是当平台导航和信号界面

### 10.2 系统设计能力
- 数据聚合、缓存、fallback、provider runtime、前后端边界都清楚
- 能解释为什么要做多页面、为什么要做同一份 snapshot 复用

### 10.3 AI / Agent 能力
- 不是“接个聊天框就叫 AI”
- 真实模型参与排序、解释、引用、问答
- 分析结果有输入、有约束、有证据链

---

## 11. 代码视角下的模块映射

### 11.1 页面入口
- 首页：`src/app/page.tsx`
- 城市页：`src/app/city/[slug]/page.tsx`
- Copilot：`src/app/copilot/page.tsx`
- Provider 配置：`src/app/settings/provider/page.tsx`

### 11.2 核心组件
- Globe：`src/components/Globe/GlobeScene.tsx`
- 首页热点栏：`src/components/Home/HomeHotspotRail.tsx`
- 城市分析：`src/components/City/CityAnalysisPanel.tsx`
- Copilot 工作台：`src/components/Copilot/CopilotWorkbench.tsx`

### 11.3 核心运行时
- 聚合与模型调用：`src/lib/runtime/opcAggregation.ts`
- provider 本地存储：`src/lib/runtime/providerConfig.ts`
- provider 状态同步：`src/lib/runtime/useProviderConfig.ts`
- 类型定义：`src/lib/types.ts`
- fallback 数据：`src/lib/seedData.ts`

---

## 12. 面试时推荐的讲法

如果我是候选人，我会用下面这段逻辑开场：

> 这个产品的核心不是做一个炫酷地球，而是把 Globe 变成 OPC 平台的全局信号界面。首页回答“哪里在变热”，城市页回答“这个城市最值得看的项目是什么”，Copilot 则回答“为什么以及接下来怎么行动”。技术上我用同一份聚合 snapshot 驱动首页、城市页和 Copilot，再把真实 provider 接在分析链路里，保证输出不是伪造话术，而是带来源引用的实时结果。

这段话的好处是：
- 先讲产品目标
- 再讲页面职责
- 最后讲技术闭环

面试官通常能很快判断你不是只会堆组件，而是知道为什么这样设计。
