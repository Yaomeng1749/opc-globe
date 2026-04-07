# EXPERIMENT_TRACKER

| Run ID | Milestone | Purpose | Check | Status | Notes |
|---|---|---|---|---|---|
| R001 | M0 | Lint | `npm run lint` | DONE | 通过 |
| R002 | M0 | Build | `npm run build` | DONE | 通过 |
| R003 | M1 | Snapshot coverage | `/api/hotspots` | DONE | 20 cities / 100 projects / 288 sources / 30 signals |
| R004 | M1 | City raw state | `/api/city/dubai` | DONE | raw city snapshot 正常返回 |
| R005 | M2 | Inline AI global/city | `/api/copilot` | DONE | 城市聚焦问答实测返回 citations |
| R006 | M2 | City AI briefing route | `/api/city/dubai/analysis` | PARTIAL | route 存在，但 `codex-cli` 偶发 `invalid_grant` |
| R007 | M3 | Home product validation | Playwright home | TODO | 待重新截图当前版本 |
| R008 | M3 | City product validation | Playwright city | TODO | 待截图 raw state 与 failure state |
| R009 | M3 | Provider settings validation | Playwright provider | TODO | 待截图当前版本 |
| R010 | M4 | External review | `research-review` | PARTIAL | 需记录 reviewer auth/limit 状态 |
| R011 | M4 | Auto review loop | `auto-review-loop` | PARTIAL | 需记录 blocked state |
| R012 | M5 | PDF output | `output/pdf/interview-solution.pdf` | TODO | 待生成并 render check |

