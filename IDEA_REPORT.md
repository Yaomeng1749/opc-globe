# IDEA_REPORT

**Direction**: OPC Globe 三次重构  
**Date**: 2026-04-03  
**Skill Mode**: `idea-discovery` adapted for product innovation

## Executive Summary

这轮冻结的主线不是“继续堆一个更复杂的 Globe demo”，而是把产品收敛成 `City Signal OS`：

- 首页：全球热点入口
- 城市页：完整项目池和公开评分
- AI：只在真实模型接通时做解释，不伪造结论

这条路线同时兼顾了视觉说服力、系统合理性和面试叙事密度，是当前最优的产品化方向。

## Innovation Backlog

### P0：必须落地

1. `Globe-first Home`
   - 地球是主舞台，不再被侧栏切碎
   - 城市热点、Founder Signals、Weekly Drop 同屏

2. `City War Room`
   - 每个城市不是只给 3 个项目，而是完整项目榜单
   - Top 3 只是排序结果，不吞掉长尾

3. `Inline AI Analyst`
   - 去掉孤立 Copilot 页
   - 首页和城市页都内嵌真实问答面板

4. `公开评分标准`
   - Platform Score 拆成多维度
   - 面试时可以解释为什么这样评

5. `真实来源与直达链接`
   - 每个项目都能点开
   - 每个 AI 回答都必须带 citations

### P1：面试时可讲、后续可补

1. `Deal Pulse`
2. `Timeline Replay`
3. `City Compare`
4. `Co-founder Radar`
5. `Sector Galaxy Mode`
6. `Ecosystem Graph`

### P2：平台化延展

1. `创业 Battle`
2. `估值引擎`
3. `Buyer / Seller Deal Flow`
4. `开放 API 与 Agent Tooling`

## Ranked Directions

### 1. City Signal OS — RECOMMENDED

- **核心故事**：先发现热点，再进入城市作战室，最后让 AI 帮你解释
- **为什么赢**：业务闭环最完整，最像真实产品，不像炫技 demo
- **实现映射**：首页、城市页、内嵌 AI 都已经对应

### 2. Founder Copilot + Multi-Agent Trace — BACKUP

- **价值**：更适合 Agent 面试
- **风险**：如果多 Agent 只是卡片，容易被质疑为包装大于产品

### 3. Prediction-first Globe — BACKUP

- **价值**：视觉最强
- **风险**：如果只讲预测，平台价值不够厚

## Final Freeze

当前版本冻结为：

> `OPC Globe = 一个面向 OPC 平台的 City Signal OS。Globe 负责发现，City War Room 负责阅读，Inline AI Analyst 负责解释。`

## Product Principles

1. 没有真实模型时，宁可不回答，也不做伪分析
2. Top 3 是排序结果，不是内容裁剪
3. 每个项目必须可访问、可解释、可追溯来源
4. 面试表达要显得像产品方案，不像组件拼装

