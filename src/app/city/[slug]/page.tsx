'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import GlobeWrapper from '@/components/Globe/GlobeWrapper';
import { CityAnalysisPanel } from '@/components/City/CityAnalysisPanel';
import { InlineAnalystPanel } from '@/components/Insights/InlineAnalystPanel';
import { AppShell } from '@/components/Layout/AppShell';
import { ProviderStatusCard } from '@/components/Provider/ProviderStatusCard';
import { useProviderConfig } from '@/lib/runtime/useProviderConfig';
import { CityAnalysis, CitySnapshot, ProjectLead } from '@/lib/types';

function scorePill(label: string, value: number) {
  return (
    <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-200">
      {label} {value.toFixed(1)}
    </span>
  );
}

function weeklyDelta(project: ProjectLead) {
  return Math.max(-2, Math.min(7, Math.round((project.metrics.momentumScore - 80) / 4) - project.cityRank + 2));
}

function ProjectLibraryCard({ project, top3 }: { project: ProjectLead; top3: boolean }) {
  return (
    <div className="rounded-[26px] border border-white/10 bg-white/5 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="truncate text-xl font-semibold text-white">{project.cityRank}. {project.name}</h4>
            {top3 ? (
              <span className="rounded-full border border-cyan-300/25 bg-cyan-300/10 px-2.5 py-1 text-[11px] uppercase tracking-[0.18em] text-cyan-100">
                Top 3
              </span>
            ) : null}
          </div>
          <p className="mt-2 text-sm text-slate-400">
            {project.category} · {project.stage} · {project.sourceCount} sources
          </p>
          <p className="mt-3 text-sm leading-7 text-slate-300">{project.overview}</p>
        </div>
        <div className="min-w-[140px] rounded-[22px] border border-white/10 bg-slate-950/45 px-4 py-3 text-right">
          <div className="text-3xl font-semibold text-cyan-100">{project.platformScore.toFixed(1)}</div>
          <div className="mt-1 text-[11px] uppercase tracking-[0.22em] text-slate-500">Platform Score</div>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {scorePill('Momentum', project.metrics.momentumScore)}
        {scorePill('Reach', project.metrics.reachScore)}
        {scorePill('Quality', project.metrics.qualityScore)}
        {scorePill('Trust', project.metrics.commercialTrustScore)}
        {scorePill('Distribution', project.metrics.distributionScore)}
        {scorePill('Execution', project.metrics.executionScore)}
        {scorePill('Ecosystem', project.metrics.ecosystemScore)}
      </div>

      {project.whyNotable ? (
        <div className="mt-4 rounded-[22px] border border-white/10 bg-slate-950/40 p-4 text-sm leading-7 text-slate-300">
          <span className="text-slate-500">Why notable:</span> {project.whyNotable}
        </div>
      ) : null}

      <div className="mt-4 flex flex-wrap gap-2">
        {project.badges.map((badge) => (
          <span key={badge} className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-200">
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
          Visit project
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

      <div className="mt-4 text-xs text-slate-500">
        Last verified {new Date(project.lastVerifiedAt).toLocaleString()}
      </div>
    </div>
  );
}

export default function CityPage({ params }: { params: { slug: string } }) {
  const { config, status } = useProviderConfig();
  const [snapshot, setSnapshot] = useState<CitySnapshot | null>(null);
  const [analysis, setAnalysis] = useState<CityAnalysis | null>(null);
  const [loadingSnapshot, setLoadingSnapshot] = useState(true);
  const [loadingAnalysis, setLoadingAnalysis] = useState(false);
  const [analysisRequested, setAnalysisRequested] = useState(false);
  const [error, setError] = useState('');
  const [analysisHealth, setAnalysisHealth] = useState<string | null>(null);

  useEffect(() => {
    const loadSnapshot = async () => {
      setLoadingSnapshot(true);
      setError('');
      try {
        const response = await fetch(`/api/city/${params.slug}`, { cache: 'no-store' });
        const payload = (await response.json()) as { snapshot?: CitySnapshot; error?: string };
        if (!response.ok || !payload.snapshot) {
          throw new Error(payload.error ?? 'Failed to load city');
        }
        setSnapshot(payload.snapshot);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load city');
      } finally {
        setLoadingSnapshot(false);
      }
    };

    void loadSnapshot();
  }, [params.slug]);

  const runAnalysis = useCallback(async () => {
    if (!config) {
      setAnalysis(null);
      setAnalysisHealth(null);
      return;
    }

    setAnalysisRequested(true);
    setLoadingAnalysis(true);
    setError('');
    setAnalysisHealth(null);
    try {
      const response = await fetch(`/api/city/${params.slug}/analysis`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ provider: config }),
      });
      const payload = (await response.json()) as {
        snapshot?: CitySnapshot;
        analysis?: CityAnalysis;
        error?: string;
        health?: string;
      };
      if (!response.ok || !payload.analysis || !payload.snapshot) {
        setAnalysis(null);
        setAnalysisHealth(payload.health ?? 'schema_invalid');
        throw new Error(payload.error ?? 'City analysis failed');
      }
      setSnapshot(payload.snapshot);
      setAnalysis(payload.analysis);
      setAnalysisHealth('healthy');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'City analysis failed');
    } finally {
      setLoadingAnalysis(false);
    }
  }, [config, params.slug]);

  const snapshotSlug = snapshot?.slug;

  useEffect(() => {
    if (!config || !snapshotSlug) {
      setAnalysis(null);
      setAnalysisRequested(false);
      return;
    }
  }, [config, snapshotSlug]);

  const top3Ids = useMemo(() => new Set(analysis?.topProjects.map((item) => item.projectId) ?? []), [analysis]);

  return (
    <AppShell
      title={snapshot ? `${snapshot.city} City War Room` : 'City War Room'}
      subtitle="城市页不只是 Top 3 卡片，而是一张完整城市情报面板：先看原始资料和完整榜单，再在真实模型成功时叠加 AI 理由、证据和建议。"
      providerStatus={status}
    >
      <section className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6">
          <div className="relative min-h-[54vh] overflow-hidden rounded-[36px] border border-white/10 bg-[radial-gradient(circle_at_20%_20%,rgba(72,226,212,0.18),transparent_24%),radial-gradient(circle_at_72%_18%,rgba(125,92,255,0.14),transparent_22%),linear-gradient(180deg,rgba(3,8,20,0.8),rgba(2,6,16,0.98))]">
            <div className="absolute inset-0">
              <GlobeWrapper hotspots={snapshot ? [snapshot.hotspot] : []} focusedSlug={snapshot?.slug} />
            </div>
            <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-wrap items-start justify-between gap-4 p-5">
              <div className="max-w-md rounded-[26px] border border-white/10 bg-slate-950/42 px-5 py-4 backdrop-blur-xl">
                <p className="text-[11px] uppercase tracking-[0.32em] text-cyan-200/70">City Header</p>
                <h2 className="mt-3 text-3xl font-semibold text-white">{snapshot ? snapshot.city : 'Loading city...'}</h2>
                <p className="mt-3 text-sm leading-7 text-slate-300">
                  {snapshot
                    ? `${snapshot.hotspot.projectCount} projects · ${snapshot.hotspot.sourceCount} sources · ${snapshot.hotspot.momentumScore.toFixed(1)} hotspot momentum`
                    : 'Loading city context...'}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {(snapshot?.hotspot.topCategories ?? []).map((category) => (
                    <span key={category} className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-200">
                      {category}
                    </span>
                  ))}
                  {snapshot ? (
                    <span className="rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1 text-xs text-emerald-100">
                      Velocity ↑ {snapshot.signals.length || 1}
                    </span>
                  ) : null}
                </div>
              </div>

              {snapshot ? (
                <div className="max-w-sm rounded-[26px] border border-white/10 bg-slate-950/42 px-5 py-4 backdrop-blur-xl">
                  <p className="text-[11px] uppercase tracking-[0.3em] text-slate-400">Signals</p>
                  <div className="mt-3 space-y-3">
                    {snapshot.signals.slice(0, 3).map((signal) => (
                      <div key={signal.id} className="rounded-2xl border border-white/8 bg-white/5 px-4 py-3">
                        <div className="text-sm font-medium text-white">{signal.title}</div>
                        <div className="mt-1 text-xs text-slate-400">{signal.type.replace('_', ' ')}</div>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          </div>

          {loadingSnapshot ? (
            <div className="rounded-[28px] border border-white/12 bg-slate-950/55 p-6 text-sm text-slate-300 backdrop-blur-xl">
              正在加载城市快照...
            </div>
          ) : null}

          {snapshot && !config ? (
            <div className="rounded-[30px] border border-cyan-300/15 bg-cyan-300/10 p-6 backdrop-blur-xl">
              <p className="text-[11px] uppercase tracking-[0.3em] text-cyan-200/70">智能分析未启用</p>
              <h3 className="mt-3 text-2xl font-semibold text-white">当前可浏览原始城市信息，智能排序暂未开启</h3>
              <p className="mt-3 text-sm leading-7 text-cyan-50/90">
                当前没有连接真实模型，所以这里只展示完整项目库、评分标准、来源和链接，不会生成任何伪造的 Top 3 解释。
              </p>
              <Link
                href="/settings/provider"
                className="mt-4 inline-flex rounded-full border border-cyan-300/25 bg-slate-950/35 px-4 py-2 text-sm text-cyan-50 transition hover:bg-slate-950/50"
              >
                连接模型
              </Link>
            </div>
          ) : null}

          {snapshot && config && !analysisRequested ? (
            <div className="rounded-[30px] border border-white/12 bg-slate-950/55 p-6 backdrop-blur-xl">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="max-w-3xl">
                  <p className="text-[11px] uppercase tracking-[0.3em] text-cyan-200/70">智能分析层</p>
                  <h3 className="mt-3 text-2xl font-semibold text-white">按需生成 Top 3 智能解读</h3>
                  <p className="mt-3 text-sm leading-7 text-slate-300">
                    城市原始资料已经完整可见。这里不会自动卡在首屏加载，而是等你明确触发后，再用真实模型解释为什么前三名排在这里，并补充风险、机会和行动建议。
                  </p>
                </div>
                <button
                  onClick={() => void runAnalysis()}
                  className="rounded-full border border-cyan-300/25 bg-cyan-300/10 px-4 py-2 text-sm text-cyan-100 transition hover:bg-cyan-300/18"
                >
                  生成智能解读
                </button>
              </div>
            </div>
          ) : null}

          {snapshot && config && loadingAnalysis ? (
            <div className="rounded-[30px] border border-white/12 bg-slate-950/55 p-6 backdrop-blur-xl">
              <p className="text-[11px] uppercase tracking-[0.3em] text-cyan-200/70">智能分析层</p>
              <h3 className="mt-3 text-2xl font-semibold text-white">正在分析当前城市项目池</h3>
              <p className="mt-3 text-sm leading-7 text-slate-300">
                正在把结构化分数、来源证据和城市信号一起送进真实模型，生成 Top 3 理由、风险和行动建议。
              </p>
              <div className="mt-5 space-y-3">
                {[1, 2, 3].map((item) => (
                  <div key={item} className="h-28 animate-pulse rounded-[24px] border border-white/8 bg-white/5" />
                ))}
              </div>
            </div>
          ) : null}

          {snapshot && analysis ? <CityAnalysisPanel snapshot={snapshot} analysis={analysis} /> : null}

          {snapshot && config && analysisRequested && !loadingAnalysis && !analysis ? (
            <div className="rounded-[30px] border border-rose-300/20 bg-rose-300/10 p-6 backdrop-blur-xl">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.3em] text-rose-100/70">智能分析失败</p>
                  <h3 className="mt-3 text-2xl font-semibold text-white">原始城市看板仍然可用</h3>
                  <p className="mt-3 max-w-3xl text-sm leading-7 text-rose-50/90">
                    {error || '模型没有返回有效的城市分析结果。'}
                  </p>
                  {analysisHealth ? (
                    <p className="mt-2 text-xs uppercase tracking-[0.22em] text-rose-100/60">
                      状态：{analysisHealth}
                    </p>
                  ) : null}
                </div>
                <button
                  onClick={() => void runAnalysis()}
                  className="rounded-full border border-white/10 bg-white/10 px-4 py-2 text-sm text-white transition hover:bg-white/15"
                >
                  重新分析
                </button>
              </div>
            </div>
          ) : null}

          {snapshot ? (
            <div className="rounded-[30px] border border-white/12 bg-slate-950/55 p-6 backdrop-blur-xl">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.3em] text-slate-400">项目总榜</p>
                  <h3 className="mt-3 text-2xl font-semibold text-white">当前城市全部项目，按总分降序排列</h3>
                  <p className="mt-2 text-sm leading-7 text-slate-300">
                    Top 3 固定排在前三，但不会吞掉长尾项目。你可以逐个点开，查看简介、分数、来源、周变化和直达链接。
                  </p>
                </div>
                <div className="rounded-[22px] border border-white/10 bg-white/5 px-4 py-3 text-right text-sm text-slate-200">
                  <div>{snapshot.rankedProjects.length} 个已排序项目</div>
                  <div className="mt-1 text-xs text-slate-500">当前城市全部可访问</div>
                </div>
              </div>

              <div className="mt-5 overflow-hidden rounded-[24px] border border-white/10">
                <div className="grid grid-cols-[70px_minmax(0,1.4fr)_100px_100px_100px_90px_100px] bg-white/5 px-5 py-3 text-[11px] uppercase tracking-[0.24em] text-slate-400">
                  <div>排名</div>
                  <div>项目</div>
                  <div className="text-right">总分</div>
                  <div className="text-right">热度</div>
                  <div className="text-right">覆盖</div>
                  <div className="text-right">周变化</div>
                  <div className="text-right">来源</div>
                </div>
                <div className="divide-y divide-white/8">
                  {snapshot.rankedProjects.map((project) => (
                    <div key={project.id} className="grid grid-cols-[70px_minmax(0,1.4fr)_100px_100px_100px_90px_100px] items-center gap-3 px-5 py-4 text-sm">
                      <div className="text-white">{project.cityRank}</div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <div className="truncate font-medium text-white">{project.name}</div>
                          {top3Ids.has(project.id) ? (
                            <span className="rounded-full border border-cyan-300/25 bg-cyan-300/10 px-2 py-0.5 text-[10px] uppercase tracking-[0.18em] text-cyan-100">
                              Top 3
                            </span>
                          ) : null}
                        </div>
                        <div className="mt-1 truncate text-xs text-slate-400">{project.tagline ?? project.summary}</div>
                      </div>
                      <div className="text-right text-cyan-100">{project.platformScore.toFixed(1)}</div>
                      <div className="text-right text-slate-200">{project.metrics.momentumScore.toFixed(1)}</div>
                      <div className="text-right text-slate-200">{project.metrics.reachScore.toFixed(1)}</div>
                      <div className="text-right">
                        <span
                          className={`inline-flex rounded-full border px-2 py-1 text-[11px] ${
                            weeklyDelta(project) > 0
                              ? 'border-emerald-300/20 bg-emerald-300/10 text-emerald-100'
                              : weeklyDelta(project) < 0
                                ? 'border-rose-300/20 bg-rose-300/10 text-rose-100'
                                : 'border-white/10 bg-white/5 text-slate-300'
                          }`}
                        >
                          {weeklyDelta(project) > 0 ? `↑${weeklyDelta(project)}` : weeklyDelta(project) < 0 ? `↓${Math.abs(weeklyDelta(project))}` : '—'}
                        </span>
                      </div>
                      <div className="text-right text-slate-500">{project.sourceCount}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : null}

          {snapshot ? (
            <div className="rounded-[30px] border border-white/12 bg-slate-950/55 p-6 backdrop-blur-xl">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div>
                  <p className="text-[11px] uppercase tracking-[0.3em] text-slate-400">项目卡片</p>
                  <h3 className="mt-3 text-2xl font-semibold text-white">像榜单杂志一样浏览这座城市的项目</h3>
                </div>
              </div>
              <div className="mt-5 grid gap-4 xl:grid-cols-2">
                {snapshot.rankedProjects.map((project) => (
                  <ProjectLibraryCard key={project.id} project={project} top3={top3Ids.has(project.id)} />
                ))}
              </div>
            </div>
          ) : null}

          {snapshot ? (
            <div id="inline-analyst">
              <InlineAnalystPanel
                title={`询问 ${snapshot.city} 城市分析`}
                subtitle="这里的智能分析只使用当前城市的项目池和来源，适合继续追问，比如为什么第一名领先、哪个赛道更强、或者某个项目的分数为什么更高。"
                providerConfig={config}
                providerStatus={status}
                allSources={snapshot.sources}
                quickQuestions={[
                  `${snapshot.city} 的第一名为什么能领先其他项目？`,
                  `${snapshot.city} 当前项目结构里的最大风险是什么？`,
                  `${snapshot.city} 哪个项目的分发潜力最好？`,
                ]}
                placeholder={`可以追问 ${snapshot.city} 的项目、排序逻辑或来源证据。`}
                focusCity={snapshot.city}
              />
            </div>
          ) : null}
        </div>

        <aside className="space-y-6">
          <ProviderStatusCard status={status} />
          {snapshot ? (
            <div className="rounded-[28px] border border-white/12 bg-slate-950/55 p-6 backdrop-blur-xl">
              <p className="text-[11px] uppercase tracking-[0.3em] text-slate-400">评分标准</p>
              <div className="mt-4 space-y-3">
                {snapshot.scoreRubric.map((item) => (
                  <div key={item.name} className="rounded-[22px] border border-white/10 bg-white/5 p-4">
                    <div className="flex items-center justify-between gap-3">
                      <div className="text-sm font-medium text-white">{item.name}</div>
                      <div className="text-xs text-cyan-100">{item.weight}%</div>
                    </div>
                    <p className="mt-2 text-xs leading-6 text-slate-400">{item.description}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {snapshot ? (
            <div className="rounded-[28px] border border-white/12 bg-slate-950/55 p-6 backdrop-blur-xl">
              <p className="text-[11px] uppercase tracking-[0.3em] text-slate-400">来源状态</p>
              <div className="mt-4 space-y-2 text-sm text-slate-200">
                <div>{snapshot.sources.length} 条公开来源</div>
                <div>{snapshot.signals.length} 条城市信号</div>
                <div>{snapshot.hotspot.momentumScore.toFixed(1)} 热点动能</div>
                <div className="text-slate-500">抓取时间 {new Date(snapshot.fetchedAt).toLocaleString()}</div>
              </div>
            </div>
          ) : null}
        </aside>
      </section>
    </AppShell>
  );
}
