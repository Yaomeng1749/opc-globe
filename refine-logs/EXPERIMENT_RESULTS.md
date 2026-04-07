# EXPERIMENT_RESULTS

**Date**: 2026-04-03  
**Mode**: `experiment-bridge` adapted for product validation

## M0. Build and Type Safety

- `npm run lint`：通过
- `npm run build`：通过

结论：当前代码已经达到可部署构建状态。

## M1. Snapshot Coverage

来自 `/api/hotspots` 的最新检查：

- `20` hotspot cities
- `100` project leads
- `288` public sources
- `30` signals

结论：当前版本已经从早期的少量静态样例，扩展到一套更像“城市情报平台”的基础覆盖。

## M2. Raw City Board

来自 `/api/city/dubai` 的检查：

- 城市快照正常返回
- 可直接展示完整项目榜单
- 每个项目包含：
  - `Platform Score`
  - overview
  - source count
  - 直达链接
  - 最近验证时间

结论：即便 AI 层失败，城市页仍然成立。

## M3. Inline AI Analyst

来自 `/api/copilot` 的检查：

- connected `codex-cli / gpt-5.4` 时可返回真实回答
- 返回包含 citations
- city-focused 问题可用

结论：当前稳定的真实模型链路是 `Inline AI Analyst`。

## M4. City AI Briefing Route

来自 `/api/city/dubai/analysis` 的检查：

- route 已实现
- 但本机 `codex-cli` 在这条路上仍会偶发：
  - `Auth(TokenRefreshFailed(... invalid_grant ...))`
- 当前 UI 已改为：
  - raw city board 先展示
  - AI briefing 明确按需触发
  - 失败时显示 error + health，而不是一直 loading

结论：城市 AI briefing 属于增强层，当前不能作为基础可用性依赖。

## Product Readout

这次重构真正完成的，不是单个组件，而是三层产品结构：

1. Globe-first 首页
2. City War Room
3. Inline AI Analyst

## Remaining Gaps

1. `playwright` 版截图和控制台验证还需要更新到当前 UI
2. `research-review / auto-review-loop` 需要重新跑并记录结果
3. `interview-solution.pdf` 还需要生成并做 render check

