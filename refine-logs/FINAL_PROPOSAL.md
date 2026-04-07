# FINAL_PROPOSAL

## Problem Anchor

当前市场上很多 “3D globe + AI” 产品都停留在两种浅层形态：

1. 只有地球，没有可解释的业务闭环
2. 只有聊天，没有真实数据和空间入口

OPC Globe 要解决的是：如何把地理热点、公开项目数据和真实模型分析放进一套可演示、可扩展、可面试表达的产品结构里。

## Method Thesis

把产品固定为 `City Signal OS`：

- `Globe` 做发现层
- `City War Room` 做阅读层
- `Inline AI Analyst` 做解释层

三层共用一份统一 snapshot，不做两套数据，不做伪 AI。

## Dominant Contribution

不是单点能力，而是三件事的组合：

1. 空间化入口：城市热点不是列表，而是地球上的交互对象
2. 原始资料稳定可读：即使模型失败，城市作战室仍然有完整价值
3. 模型解释按需触发：AI 只在接通真实 provider 时提供理由、风险和行动建议

## Frozen P0 Capabilities

1. Globe-first 首页
2. 20 城市 / 100 项目 / 288 来源统一快照
3. City War Room
4. Ranked Project Table
5. Project Detail Cards
6. Score Rubric
7. Inline AI Analyst
8. Provider abstraction

## P1 Capabilities

1. Deal Pulse
2. Timeline Replay
3. City Compare
4. Sector Galaxy Mode
5. Co-founder Radar

## Architecture Stance

- 数据层：`live adapters + bundled fallback`
- 模型层：`codex-cli` 优先，其次兼容 OpenAI-compatible / Anthropic
- UI 层：AI 失败不能阻断原始资料
- 面试叙事：先讲产品结构，再讲实现细节，再讲未来扩展

## Current Known Risk

`/api/city/[slug]/analysis` 在本机 `codex-cli` 模式下仍可能触发 token refresh 失败。当前采取的产品策略不是强行伪装成功，而是：

- 城市页先展示完整项目榜单
- AI briefing 由用户显式触发
- 失败时给出明确 health 状态和 retry

