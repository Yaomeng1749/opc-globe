'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import GlobeWrapper from '@/components/Globe/GlobeWrapper';
import { HomeHotspotRail } from '@/components/Home/HomeHotspotRail';
import { InlineAnalystPanel } from '@/components/Insights/InlineAnalystPanel';
import { AppShell } from '@/components/Layout/AppShell';
import { ProviderStatusCard } from '@/components/Provider/ProviderStatusCard';
import { useProviderConfig } from '@/lib/runtime/useProviderConfig';
import { HotspotSnapshot, SignalItem } from '@/lib/types';

function statPill(label: string, value: string) {
  return (
    <div className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-200">
      <span className="text-slate-500">{label}</span>
      <span className="ml-2 text-white">{value}</span>
    </div>
  );
}

function signalTone(type: SignalItem['type']) {
  if (type === 'deal_pulse') return 'text-amber-200';
  if (type === 'weekly_drop') return 'text-violet-200';
  if (type === 'agent_move') return 'text-cyan-200';
  return 'text-emerald-200';
}

export default function HomePage() {
  const router = useRouter();
  const { config, status } = useProviderConfig();
  const [snapshot, setSnapshot] = useState<HotspotSnapshot | null>(null);
  const [selectedSlug, setSelectedSlug] = useState<string | undefined>(undefined);
  const [activeView, setActiveView] = useState<'overview' | 'signals'>('overview');
  const [signalWindowStart, setSignalWindowStart] = useState(0);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const response = await fetch('/api/hotspots', { cache: 'no-store' });
        const payload = (await response.json()) as { snapshot?: HotspotSnapshot; error?: string };
        if (!response.ok || !payload.snapshot) {
          throw new Error(payload.error ?? 'Failed to load hotspots');
        }
        const nextSnapshot = payload.snapshot;
        if (cancelled) return;
        setSnapshot(nextSnapshot);
        setSelectedSlug((current) => current ?? nextSnapshot.hotspots[0]?.slug);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load hotspots');
        }
      }
    };

    void load();
    const refreshTimer = window.setInterval(() => {
      void load();
    }, 20000);

    return () => {
      cancelled = true;
      window.clearInterval(refreshTimer);
    };
  }, []);

  useEffect(() => {
    if (!snapshot?.signals.length) return;
    const rotationTimer = window.setInterval(() => {
      setSignalWindowStart((current) => (current + 2) % snapshot.signals.length);
    }, 5000);

    return () => {
      window.clearInterval(rotationTimer);
    };
  }, [snapshot?.signals.length]);

  const focusedHotspot = useMemo(
    () => snapshot?.hotspots.find((item) => item.slug === selectedSlug) ?? snapshot?.hotspots[0] ?? null,
    [selectedSlug, snapshot]
  );

  const focusedProjects = useMemo(
    () =>
      snapshot?.projectLeads
        .filter((project) => project.city === focusedHotspot?.city)
        .sort((left, right) => right.platformScore - left.platformScore)
        .slice(0, 3) ?? [],
    [focusedHotspot?.city, snapshot?.projectLeads]
  );

  const categoryChips = useMemo(() => {
    if (!snapshot) return [];
    const counts = new Map<string, number>();
    snapshot.projectLeads.forEach((project) => {
      counts.set(project.category, (counts.get(project.category) ?? 0) + 1);
    });
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]).slice(0, 5);
  }, [snapshot]);

  const visibleSignals = useMemo(() => {
    if (!snapshot?.signals.length) return [];
    const total = snapshot.signals.length;
    const size = Math.min(8, total);
    return Array.from({ length: size }, (_, index) => snapshot.signals[(signalWindowStart + index) % total]);
  }, [signalWindowStart, snapshot?.signals]);

  return (
    <AppShell
      title="OPC Globe · 城市信号操作台"
      subtitle="把 3D 地球、城市热点榜、信号流和内嵌 AI 分析合成一套产品界面。第一页负责看全球热点，第二页负责看信号流，两个页面底部都能直接提问。"
      providerStatus={status}
    >
      <section className="mt-8 flex flex-wrap items-center gap-3">
        <button
          onClick={() => setActiveView('overview')}
          className={`rounded-full border px-4 py-2 text-sm transition ${
            activeView === 'overview'
              ? 'border-cyan-300/25 bg-cyan-300/10 text-cyan-100'
              : 'border-white/10 bg-white/5 text-slate-200 hover:bg-white/10'
          }`}
        >
          页面 1 · 全球热区
        </button>
        <button
          onClick={() => setActiveView('signals')}
          className={`rounded-full border px-4 py-2 text-sm transition ${
            activeView === 'signals'
              ? 'border-cyan-300/25 bg-cyan-300/10 text-cyan-100'
              : 'border-white/10 bg-white/5 text-slate-200 hover:bg-white/10'
          }`}
        >
          页面 2 · 信号流
        </button>
      </section>

      {activeView === 'overview' ? (
        <>
      <section className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <div className="relative min-h-[74vh] overflow-hidden rounded-[36px] border border-white/10 bg-[radial-gradient(circle_at_22%_18%,rgba(72,226,212,0.18),transparent_24%),radial-gradient(circle_at_78%_12%,rgba(125,92,255,0.14),transparent_22%),linear-gradient(180deg,rgba(3,8,20,0.84),rgba(2,6,16,0.98))]">
          <div className="absolute inset-0">
            <GlobeWrapper
              hotspots={snapshot?.hotspots ?? []}
              focusedSlug={focusedHotspot?.slug}
              onHotspotClick={(hotspot) => router.push(`/city/${hotspot.slug}`)}
            />
          </div>

          <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-wrap items-start justify-between gap-4 p-5">
            <div className="max-w-lg rounded-[26px] border border-white/10 bg-slate-950/42 px-5 py-4 backdrop-blur-xl">
              <p className="text-[11px] uppercase tracking-[0.32em] text-cyan-200/70">全球地球</p>
              <h2 className="mt-3 text-3xl font-semibold text-white">全球 OPC 热点地图</h2>
              <p className="mt-3 text-sm leading-7 text-slate-300">
                这里不堆说明文字，只做三件事：定位热点城市、提示当前主赛道、把你带进下一层城市作战室。
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {categoryChips.map(([label, count]) => statPill(label, `${count} 个项目`))}
              </div>
            </div>

            {focusedHotspot ? (
              <div className="pointer-events-auto max-w-sm rounded-[26px] border border-white/10 bg-slate-950/42 px-5 py-4 backdrop-blur-xl">
                <p className="text-[11px] uppercase tracking-[0.3em] text-slate-400">当前城市</p>
                <div className="mt-3 text-3xl font-semibold text-white">{focusedHotspot.city}</div>
                <div className="mt-2 text-sm text-slate-300">
                  {focusedHotspot.projectCount} 个项目 · {focusedHotspot.sourceCount} 条公开来源
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {focusedHotspot.topCategories.map((category) => (
                    <span
                      key={category}
                      className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-200"
                    >
                      {category}
                    </span>
                  ))}
                  <span className="rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1 text-xs text-emerald-100">
                    本周动能 ↑ {Math.max(1, focusedProjects.length + 1)}
                  </span>
                </div>
                <div className="mt-4 space-y-2">
                  {focusedProjects.map((project) => (
                    <div key={project.id} className="rounded-2xl border border-white/8 bg-white/5 px-3 py-3">
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-white">{project.name}</div>
                          <div className="mt-1 text-xs text-slate-400">{project.tagline ?? project.category}</div>
                        </div>
                        <div className="text-right text-xs text-slate-400">
                          <div className="text-cyan-100">{project.platformScore.toFixed(1)}</div>
                          <div>总分</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <Link
                  href={`/city/${focusedHotspot.slug}`}
                  className="mt-4 inline-flex rounded-full border border-cyan-300/25 bg-cyan-300/10 px-4 py-2 text-sm text-cyan-100 transition hover:bg-cyan-300/18"
                >
                  打开城市作战室
                </Link>
              </div>
            ) : null}
          </div>

          <div className="pointer-events-none absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-4 p-5">
            <div className="rounded-[22px] border border-white/10 bg-slate-950/42 px-4 py-3 backdrop-blur-xl">
              <p className="text-[11px] uppercase tracking-[0.28em] text-slate-400">来源状态</p>
              <div className="mt-2 text-sm text-slate-200">
                {snapshot
                  ? `${snapshot.hotspots.length} 座城市 · ${snapshot.projectLeads.length} 个项目 · ${snapshot.sources.length} 条来源`
                  : '正在加载来源图谱...'}
              </div>
              <div className="mt-1 text-xs text-slate-500">
                {snapshot ? `快照更新时间 ${new Date(snapshot.fetchedAt).toLocaleString()}` : '等待快照返回'}
              </div>
            </div>
            <div className="rounded-[22px] border border-white/10 bg-slate-950/42 px-4 py-3 backdrop-blur-xl">
              <p className="text-[11px] uppercase tracking-[0.28em] text-slate-400">页面流转</p>
              <div className="mt-2 text-sm leading-6 text-slate-200">
                全球地图
                <span className="mx-2 text-slate-500">/</span>
                城市作战室
                <span className="mx-2 text-slate-500">/</span>
                内嵌 AI
              </div>
            </div>
          </div>
        </div>

        <aside className="space-y-6">
          <ProviderStatusCard status={status} />
          {snapshot ? (
            <HomeHotspotRail
              hotspots={snapshot.hotspots}
              projectLeads={snapshot.projectLeads}
              selectedSlug={focusedHotspot?.slug}
              onFocus={setSelectedSlug}
            />
          ) : (
            <div className="rounded-[24px] border border-white/12 bg-slate-950/55 p-5 text-sm text-slate-300 backdrop-blur-xl">
              {error || '正在加载城市目录...'}
            </div>
          )}
        </aside>
      </section>
      <section id="inline-analyst" className="mt-6">
        <InlineAnalystPanel
          title="询问全局智能分析"
          subtitle="这是首页内嵌 AI，不再单独做 Copilot 页面。所有回答都必须真实调用已连接模型，并附带公开来源引用。"
          providerConfig={config}
          providerStatus={status}
          allSources={snapshot?.sources ?? []}
          quickQuestions={[
            '当前哪个城市的 AI 创业动能最强？原因是什么？',
            '请基于公开证据，对比柏林和上海的 AI 工具项目。',
            '为什么迪拜会在这周的 OPC 地图里上升？',
          ]}
          placeholder="可以问城市、赛道、评分逻辑或公开证据。"
        />
      </section>
        </>
      ) : null}

      {activeView === 'signals' ? (
        <>
      <section className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_420px]">
        <div className="rounded-[30px] border border-white/12 bg-slate-950/55 p-6 backdrop-blur-xl">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] uppercase tracking-[0.3em] text-cyan-200/70">全站信号流</p>
              <h2 className="mt-3 text-2xl font-semibold text-white">实时信号流</h2>
              <p className="mt-2 text-sm leading-7 text-slate-300">
                把注册、每周精选、交易脉冲和 Agent 活动放进同一条时间流，作为全站项目变化的统一入口。这个列表会自动轮播，并且每 20 秒重新拉取一次最新快照。
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-right text-sm text-slate-200">
              <div className="text-cyan-100">自动刷新</div>
              <div className="mt-1 text-slate-500">轮播 5 秒 / 拉取 20 秒</div>
            </div>
          </div>
          <div className="mt-5 grid gap-4 md:grid-cols-2">
            {visibleSignals.map((signal) => (
              signal.href ? (
                <Link
                  key={signal.id}
                  href={signal.href}
                  target="_blank"
                  className="rounded-[24px] border border-white/10 bg-white/5 p-4 transition hover:border-cyan-300/20 hover:bg-white/10"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className={`text-[11px] uppercase tracking-[0.28em] ${signalTone(signal.type)}`}>
                      {signal.type === 'registration'
                        ? '注册信号'
                        : signal.type === 'weekly_drop'
                          ? '每周精选'
                          : signal.type === 'deal_pulse'
                            ? '交易脉冲'
                            : signal.type === 'agent_activity'
                              ? 'Agent 活动'
                              : 'Agent 动作'}
                    </p>
                    <span className="text-xs text-slate-500">{signal.city}</span>
                  </div>
                  <div className="mt-3 text-lg font-semibold text-white">{signal.title}</div>
                  <p className="mt-2 text-sm leading-7 text-slate-300">{signal.description}</p>
                  <div className="mt-3 text-xs text-slate-500">
                    {new Date(signal.createdAt).toLocaleString()}
                  </div>
                </Link>
              ) : (
                <div
                  key={signal.id}
                  className="rounded-[24px] border border-white/10 bg-white/5 p-4"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className={`text-[11px] uppercase tracking-[0.28em] ${signalTone(signal.type)}`}>
                      {signal.type === 'registration'
                        ? '注册信号'
                        : signal.type === 'weekly_drop'
                          ? '每周精选'
                          : signal.type === 'deal_pulse'
                            ? '交易脉冲'
                            : signal.type === 'agent_activity'
                              ? 'Agent 活动'
                              : 'Agent 动作'}
                    </p>
                    <span className="text-xs text-slate-500">{signal.city}</span>
                  </div>
                  <div className="mt-3 text-lg font-semibold text-white">{signal.title}</div>
                  <p className="mt-2 text-sm leading-7 text-slate-300">{signal.description}</p>
                  <div className="mt-3 text-xs text-slate-500">
                    {new Date(signal.createdAt).toLocaleString()}
                  </div>
                </div>
              )
            ))}
          </div>
        </div>

        <div className="rounded-[30px] border border-white/12 bg-slate-950/55 p-6 backdrop-blur-xl">
          <p className="text-[11px] uppercase tracking-[0.3em] text-violet-200/70">每周精选</p>
          <h2 className="mt-3 text-2xl font-semibold text-white">本周值得打开的项目</h2>
          <div className="mt-5 space-y-4">
            {(snapshot?.weeklyDrop ?? []).slice(0, 6).map((project, index) => (
              <div key={project.id} className="rounded-[24px] border border-white/10 bg-white/5 p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs uppercase tracking-[0.26em] text-violet-200/70">精选 #{index + 1}</div>
                    <div className="mt-2 truncate text-xl font-semibold text-white">{project.name}</div>
                    <div className="mt-1 text-sm text-slate-400">
                      {project.city} · {project.category}
                    </div>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-right text-xs text-slate-300">
                    <div className="text-cyan-100">{project.platformScore.toFixed(1)}</div>
                    <div>平台总分</div>
                  </div>
                </div>
                <p className="mt-3 text-sm leading-7 text-slate-300">{project.summary}</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {project.badges.slice(0, 3).map((badge) => (
                    <span key={badge} className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-xs text-slate-200">
                      {badge}
                    </span>
                  ))}
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <Link
                    href={project.canonicalUrl}
                    target="_blank"
                    className="rounded-full border border-cyan-300/25 bg-cyan-300/10 px-4 py-2 text-sm text-cyan-100 transition hover:bg-cyan-300/18"
                  >
                    访问项目
                  </Link>
                  <Link
                    href={`/city/${project.city.toLowerCase().replace(/\s+/g, '-')}`}
                    className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-sm text-slate-100 transition hover:bg-white/10"
                  >
                    打开城市
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="inline-analyst" className="mt-6">
        <InlineAnalystPanel
          title="询问信号流智能分析"
          subtitle="这个页面适合问最近有哪些项目值得重点关注、哪些城市信号在变化、或者本周精选为什么被推荐。"
          providerConfig={config}
          providerStatus={status}
          allSources={snapshot?.sources ?? []}
          quickQuestions={[
            '最近哪几个项目最值得重点打开？',
            '本周哪些城市的信号变化最明显？',
            '为什么这些每周精选会被推荐？',
          ]}
          placeholder="可以问项目、城市、信号变化或推荐原因。"
        />
      </section>
        </>
      ) : null}
    </AppShell>
  );
}
