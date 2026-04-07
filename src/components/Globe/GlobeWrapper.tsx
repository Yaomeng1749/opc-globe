'use client';

import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';
import { CityHotspot } from '@/lib/types';

const GlobeScene = dynamic(() => import('./GlobeScene'), {
  ssr: false,
  loading: () => (
    <div className="flex h-full w-full items-center justify-center">
      <div className="relative flex items-center justify-center">
        <motion.div
          className="absolute h-44 w-44 rounded-full border border-cyan-300/30"
          animate={{ scale: [0.94, 1.08, 0.94], opacity: [0.4, 0.8, 0.4] }}
          transition={{ duration: 2.8, repeat: Infinity }}
        />
        <motion.div
          className="absolute h-28 w-28 rounded-full border border-violet-400/45 border-t-transparent"
          animate={{ rotate: 360 }}
          transition={{ duration: 2.2, repeat: Infinity, ease: 'linear' }}
        />
        <div className="h-3 w-3 rounded-full bg-cyan-200 shadow-[0_0_28px_rgba(72,226,212,0.95)]" />
      </div>
    </div>
  ),
});

interface GlobeWrapperProps {
  hotspots: CityHotspot[];
  focusedSlug?: string;
  onHotspotClick?: (hotspot: CityHotspot) => void;
}

export default function GlobeWrapper({
  hotspots,
  focusedSlug,
  onHotspotClick,
}: GlobeWrapperProps) {
  return (
    <GlobeScene
      hotspots={hotspots}
      focusedSlug={focusedSlug}
      onHotspotClick={onHotspotClick}
    />
  );
}
