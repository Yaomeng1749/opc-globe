'use client';

import Link from 'next/link';
import { CityHotspot, ProjectLead } from '@/lib/types';

interface HomeHotspotRailProps {
  hotspots: CityHotspot[];
  projectLeads: ProjectLead[];
  selectedSlug?: string;
  onFocus?: (slug: string) => void;
}

export function HomeHotspotRail({
  hotspots,
  projectLeads,
  selectedSlug,
  onFocus,
}: HomeHotspotRailProps) {
  return (
    <div className="rounded-[24px] border border-white/12 bg-slate-950/52 p-4 backdrop-blur-xl">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-[11px] uppercase tracking-[0.3em] text-slate-400">城市热区</p>
          <h3 className="mt-2 text-lg font-semibold text-white">本周上升城市</h3>
        </div>
        <div className="text-xs text-slate-500">滚动目录</div>
      </div>
      <div className="mt-4 max-h-[56vh] space-y-3 overflow-y-auto pr-1">
        {hotspots.slice(0, 12).map((hotspot, index) => (
          <div
            key={hotspot.slug}
            className={`rounded-2xl border px-4 py-3 transition ${
              selectedSlug === hotspot.slug
                ? 'border-cyan-300/30 bg-cyan-300/10'
                : 'border-white/8 bg-white/5 hover:border-cyan-300/25 hover:bg-white/10'
            }`}
          >
            <button
              onClick={() => onFocus?.(hotspot.slug)}
              className="flex w-full items-center justify-between text-left"
            >
              <div className="min-w-0">
                <div className="text-sm font-medium text-white">
                  {index + 1}. {hotspot.city}
                </div>
                <div className="mt-1 text-xs text-slate-400">{hotspot.topCategories.join(' · ')}</div>
              </div>
              <div className="text-right">
                <div className="text-sm font-medium text-cyan-100">{hotspot.projectCount} 个项目</div>
                <div className="text-xs text-slate-400">{hotspot.momentumScore.toFixed(1)} 动能</div>
              </div>
            </button>

            <div className="mt-3 flex flex-wrap gap-2">
              {projectLeads
                .filter((project) => project.city === hotspot.city)
                .slice(0, 2)
                .map((project) => (
                  <Link
                    key={project.id}
                    href={project.canonicalUrl}
                    target="_blank"
                    className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs text-slate-100 transition hover:bg-white/10"
                  >
                    {project.name} · {project.platformScore.toFixed(1)}
                  </Link>
                ))}
              <Link
                href={`/city/${hotspot.slug}`}
                className="rounded-full border border-cyan-300/25 bg-cyan-300/10 px-3 py-1.5 text-xs text-cyan-100 transition hover:bg-cyan-300/18"
              >
                打开城市
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
