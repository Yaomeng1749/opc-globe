'use client';

import Link from 'next/link';
import { CityAnalysis, CitySnapshot, ProjectLead, SourceAttribution } from '@/lib/types';

function resolveProject(projectId: string, projects: ProjectLead[]) {
  return projects.find((item) => item.id === projectId) ?? null;
}

function resolveSources(sourceIds: string[], sources: SourceAttribution[]) {
  return sources.filter((source) => sourceIds.includes(source.id));
}

function metricChip(label: string, value: number) {
  return (
    <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-200">
      {label} {value.toFixed(1)}
    </span>
  );
}

function narrativeParagraphs(text: string) {
  return text
    .split(/(?<=[。！？])\s*|(?<=\.)\s+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function stageLabel(stage: ProjectLead['stage']) {
  if (stage === 'scaled') return '成熟期';
  if (stage === 'growth') return '增长期';
  if (stage === 'shipping') return '上线期';
  return '早期';
}

export function CityAnalysisPanel({
  snapshot,
  analysis,
}: {
  snapshot: CitySnapshot;
  analysis: CityAnalysis;
}) {
  return (
    <div className="space-y-6">
      <div className="rounded-[30px] border border-white/12 bg-slate-950/55 p-6 backdrop-blur-xl">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-3xl">
            <p className="text-[11px] uppercase tracking-[0.3em] text-cyan-200/70">智能分析层</p>
            <h2 className="mt-3 text-3xl font-semibold text-white">{snapshot.city} 城市 Top 3 智能解读</h2>
            <div className="mt-3 space-y-2 text-sm leading-7 text-slate-300">
              {narrativeParagraphs(analysis.cityNarrative || analysis.narrative).map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </div>
          </div>
          <div className="rounded-[24px] border border-white/10 bg-white/5 px-4 py-4 text-sm text-slate-200">
            <div className="font-medium text-emerald-300">模型已接通</div>
            <div className="mt-1">{analysis.provider}</div>
            <div className="mt-1">{analysis.model}</div>
            <div className="mt-1 text-xs text-slate-500">{new Date(analysis.analyzedAt).toLocaleString()}</div>
          </div>
        </div>

        <div className="mt-6 grid gap-4 xl:grid-cols-3">
          <div className="rounded-[24px] border border-white/10 bg-white/5 p-5">
            <p className="text-[11px] uppercase tracking-[0.26em] text-rose-200/70">主要风险</p>
            <div className="mt-3 space-y-3 text-sm leading-7 text-slate-300">
              {(analysis.risks.length ? analysis.risks : ['当前主要风险尚未稳定提取，建议结合下方项目详情和来源链路手动复核。']).map((item) => (
                <div key={item} className="rounded-2xl border border-white/8 bg-slate-950/40 px-4 py-3">
                  {item}
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-[24px] border border-white/10 bg-white/5 p-5">
            <p className="text-[11px] uppercase tracking-[0.26em] text-emerald-200/70">增长机会</p>
            <div className="mt-3 space-y-3 text-sm leading-7 text-slate-300">
              {(analysis.opportunities.length ? analysis.opportunities : ['当前机会项还不够明确，优先关注高分项目在分发、执行和生态匹配上的共同特征。']).map((item) => (
                <div key={item} className="rounded-2xl border border-white/8 bg-slate-950/40 px-4 py-3">
                  {item}
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-[24px] border border-white/10 bg-white/5 p-5">
            <p className="text-[11px] uppercase tracking-[0.26em] text-violet-200/70">建议动作</p>
            <div className="mt-3 space-y-3 text-sm leading-7 text-slate-300">
              {(analysis.recommendedActions.length ? analysis.recommendedActions : ['先打开 Top 3 项目详情和来源链接，再用城市页内嵌 AI 继续追问评分逻辑与赛道判断。']).map((item) => (
                <div key={item} className="rounded-2xl border border-white/8 bg-slate-950/40 px-4 py-3">
                  {item}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-5">
        {analysis.topProjects.map((item) => {
          const project = resolveProject(item.projectId, snapshot.rankedProjects);
          if (!project) {
            return null;
          }
          const citations = resolveSources(item.citationIds, snapshot.sources);
          return (
            <div key={item.projectId} className="rounded-[30px] border border-white/12 bg-slate-950/55 p-6 backdrop-blur-xl">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="max-w-3xl">
                  <p className="text-[11px] uppercase tracking-[0.28em] text-cyan-200/70">第 {item.rank} 名</p>
                  <h3 className="mt-2 text-2xl font-semibold text-white">{project.name}</h3>
                  <p className="mt-2 text-sm text-slate-400">
                    {project.city} · {project.category} · {stageLabel(project.stage)}
                  </p>
                  <p className="mt-4 text-sm leading-7 text-slate-300">{project.overview}</p>
                </div>
                <div className="min-w-[180px] rounded-[24px] border border-white/10 bg-white/5 px-4 py-4 text-right">
                  <div className="text-3xl font-semibold text-cyan-100">{project.platformScore.toFixed(1)}</div>
                  <div className="mt-1 text-xs uppercase tracking-[0.22em] text-slate-500">平台总分</div>
                </div>
              </div>

              <div className="mt-5 rounded-[24px] border border-cyan-300/15 bg-cyan-300/5 p-5">
                <p className="text-[11px] uppercase tracking-[0.28em] text-cyan-200/70">为什么选它</p>
                <div className="mt-3 space-y-2 text-sm leading-7 text-slate-100">
                  {narrativeParagraphs(item.reason).map((paragraph) => (
                    <p key={paragraph}>{paragraph}</p>
                  ))}
                </div>
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                {metricChip('总分', project.platformScore)}
                {metricChip('热度', project.metrics.momentumScore)}
                {metricChip('分发', project.metrics.reachScore)}
                {metricChip('质量', project.metrics.qualityScore)}
                {metricChip('商业信任', project.metrics.commercialTrustScore)}
                {metricChip('执行力', project.metrics.executionScore)}
              </div>

              <div className="mt-5 grid gap-4 md:grid-cols-3">
                {item.scoreBreakdown.map((score) => (
                  <div key={score.name} className="rounded-[22px] border border-white/10 bg-white/5 p-4">
                    <div className="text-[11px] uppercase tracking-[0.24em] text-slate-400">{score.name}</div>
                    <div className="mt-2 text-xl font-semibold text-white">{score.value}</div>
                    <p className="mt-2 text-sm leading-6 text-slate-300">{score.rationale}</p>
                  </div>
                ))}
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                {project.badges.map((badge) => (
                  <span key={badge} className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-200">
                    {badge}
                  </span>
                ))}
              </div>

              <div className="mt-5 flex flex-wrap gap-3">
                <Link
                  href={project.canonicalUrl}
                  target="_blank"
                  className="rounded-full border border-cyan-300/25 bg-cyan-300/10 px-4 py-2 text-sm text-cyan-100 transition hover:bg-cyan-300/18"
                >
                  访问项目
                </Link>
                {project.githubUrl ? (
                  <Link
                    href={project.githubUrl}
                    target="_blank"
                    className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-100 transition hover:bg-white/10"
                  >
                    GitHub
                  </Link>
                ) : null}
              </div>

              <div className="mt-5 rounded-[24px] border border-white/10 bg-white/5 p-5">
                <p className="text-[11px] uppercase tracking-[0.28em] text-slate-400">来源证据</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {citations.map((source) => (
                    <Link
                      key={source.id}
                      href={source.url}
                      target="_blank"
                      className="rounded-full border border-white/10 bg-slate-950/45 px-3 py-1.5 text-xs text-slate-200 transition hover:bg-white/10"
                    >
                      {source.label} · {new Date(source.fetchedAt).toLocaleDateString()}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
