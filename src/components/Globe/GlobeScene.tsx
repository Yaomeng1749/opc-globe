'use client';

import { useEffect, useRef, useState } from 'react';
import GlobeGL from 'react-globe.gl';
import type { GlobeMethods } from 'react-globe.gl';
import type { MeshPhongMaterial } from 'three';
import { CityHotspot } from '@/lib/types';

interface GlobeSceneProps {
  hotspots: CityHotspot[];
  focusedSlug?: string;
  onHotspotClick?: (hotspot: CityHotspot) => void;
  onReady?: (methods: GlobeMethods | null) => void;
}

export default function GlobeScene({
  hotspots,
  focusedSlug,
  onHotspotClick,
  onReady,
}: GlobeSceneProps) {
  const ref = useRef<GlobeMethods | undefined>(undefined);
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const node = containerRef.current;
    if (!node) {
      return;
    }
    const observer = new ResizeObserver(() => {
      const rect = node.getBoundingClientRect();
      setSize({ width: rect.width, height: rect.height });
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!ref.current || !focusedSlug) {
      return;
    }
    const hotspot = hotspots.find((item) => item.slug === focusedSlug);
    if (!hotspot) {
      return;
    }
    ref.current.pointOfView({ lat: hotspot.lat, lng: hotspot.lng, altitude: 1.8 }, 1000);
  }, [focusedSlug, hotspots]);

  return (
    <div ref={containerRef} className="h-full w-full">
      {size.width > 0 ? (
        <GlobeGL
          ref={ref}
          width={size.width}
          height={size.height}
          backgroundColor="rgba(0,0,0,0)"
          globeImageUrl="/globe/earth-blue-marble.jpg"
          bumpImageUrl="/globe/elev-bump.jpg"
          globeCurvatureResolution={3}
          atmosphereColor="#79f3eb"
          atmosphereAltitude={0.12}
          showAtmosphere={true}
          showGraticules={false}
          onGlobeReady={() => {
            const methods = ref.current ?? null;
            if (methods) {
              methods.pointOfView({ lat: 24, lng: 108, altitude: 2.08 }, 0);
              const controls = methods.controls();
              controls.autoRotate = true;
              controls.autoRotateSpeed = 0.18;
              controls.enablePan = false;
              const material = (methods as GlobeMethods & {
                globeMaterial?: () => MeshPhongMaterial;
              }).globeMaterial?.();
              if (!material) {
                onReady?.(methods);
                return;
              }
              material.color.set('#ffffff');
              material.emissive.set('#000000');
              material.emissiveIntensity = 0.02;
              material.shininess = 12;
            }
            onReady?.(methods);
          }}
          pointsData={hotspots}
          pointLat="lat"
          pointLng="lng"
          pointAltitude={(point: object) =>
            0.012 + ((point as CityHotspot).momentumScore / 100) * 0.04
          }
          pointRadius={(point: object) =>
            0.16 + Math.min(0.36, ((point as CityHotspot).projectCount / 10) * 0.18)
          }
          pointColor={(point: object) =>
            (point as CityHotspot).slug === focusedSlug ? '#f8fafc' : '#4be6d4'
          }
          pointLabel={(point: object) => {
            const hotspot = point as CityHotspot;
            return `
              <div style="min-width:190px;border:1px solid rgba(255,255,255,0.12);background:rgba(6,10,22,0.88);backdrop-filter:blur(14px);padding:12px;border-radius:14px;color:white;">
                <div style="font-weight:600;margin-bottom:6px;">${hotspot.city}</div>
                <div style="font-size:12px;color:rgba(255,255,255,0.72);">Projects: ${hotspot.projectCount}</div>
                <div style="font-size:12px;color:rgba(255,255,255,0.72);">Momentum: ${hotspot.momentumScore.toFixed(1)}</div>
                <div style="font-size:12px;color:#4be6d4;margin-top:4px;">${hotspot.topCategories.join(' · ')}</div>
              </div>
            `;
          }}
          onPointClick={(point: object) => onHotspotClick?.(point as CityHotspot)}
          ringsData={hotspots.slice(0, 6)}
          ringLat="lat"
          ringLng="lng"
          ringMaxRadius={(point: object) => 2.4 + (point as CityHotspot).projectCount * 0.16}
          ringPropagationSpeed={1.7}
          ringRepeatPeriod={1800}
          ringColor={() => ['#4be6d4', 'rgba(75,230,212,0)']}
          labelsData={hotspots.slice(0, 8)}
          labelLat="lat"
          labelLng="lng"
          labelText={(point: object) => (point as CityHotspot).city}
          labelColor={() => '#d9f8f4'}
          labelSize={0.64}
          labelDotRadius={0.22}
          labelIncludeDot={true}
        />
      ) : null}
    </div>
  );
}
