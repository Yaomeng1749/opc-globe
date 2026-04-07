# EXPERIMENT_PLAN

**Mode**: `experiment-bridge` adapted for product validation  
**Date**: 2026-04-03

## Goal

验证这次三次重构是否真的把产品从“Globe demo”推进到了“城市作战室 + 内嵌 AI 洞察”的可面试版本。

## Claim Map

| Claim | Why it matters | Minimum evidence |
|------|----------------|------------------|
| C1 | 首页已经是 Globe-first，而不是三栏拼盘 | 首页截图中球体是绝对主舞台，热点与信号只做配角 |
| C2 | 城市页在没有 AI 时仍然有产品价值 | `/api/city/[slug]` 单独可用，完整项目榜单和来源可见 |
| C3 | 问答是真实模型驱动，而不是预生成文本 | `/api/copilot` 返回真实 citations，断开模型后不再伪回答 |
| C4 | 平台不是只有 Top 3，而是全量项目池 + 可解释排序 | 城市页保留完整项目表和详情卡片，Top 3 只是一层 AI 解释 |

## Blocks

### B1. Snapshot Coverage

- Endpoint: `/api/hotspots`
- Success:
  - hotspot cities >= 20
  - projects >= 100
  - sources >= 250
- Why:
  - 证明不是三五个写死样例

### B2. City War Room Raw State

- Endpoint: `/api/city/[slug]`
- Success:
  - ranked projects visible
  - every project has overview + score + link + source count
  - score rubric visible
- Why:
  - 城市页必须在 AI 不可用时仍然成立

### B3. Inline AI Analyst

- Endpoint: `/api/copilot`
- Success:
  - connected provider returns answer + citations
  - disconnected provider does not fabricate
  - city-focused question can be answered using only scoped context
- Why:
  - 当前稳定 AI 路径主要靠这条链路

### B4. City AI Briefing Route

- Endpoint: `/api/city/[slug]/analysis`
- Success:
  - returns topProjects + cityNarrative + risks/opportunities/actions
- Risk:
  - local `codex-cli` token refresh instability
- Why:
  - 这是城市页增强层，不是 raw board 的基础依赖

### B5. Browser Product Validation

- Tool: `playwright`
- Paths:
  - `/`
  - `/city/dubai`
  - `/#inline-analyst`
  - `/settings/provider`
- Success:
  - no severe console error
  - globe texture visible
  - city raw board readable
  - AI failure state explicit, not fake loading forever

## Output Artifacts

- `output/analysis/city_hotspot_analysis.md`
- `output/playwright/*.png`
- `INTERVIEW_SOLUTION.md`
- `output/pdf/interview-solution.pdf`
- `AUTO_REVIEW.md`

