import { memo, useEffect, useState } from 'react';
import type { EndlessScene } from './endless-eras';
import type { OctoMoment } from './octopus-reveal';
import { OctopusWorld } from './octopus-world';
import { AntlionDesert, type TrapView } from './antlion-desert';
import { TRAVEL_MS, TravelLayer, travelState, type TravelState } from './travel-layer';
import { RUSH_TONES, TravelRush, type RushTone } from './travel-rush';

const STARS = [
  [6, 8],
  [14, 22],
  [23, 6],
  [31, 17],
  [42, 10],
  [55, 5],
  [63, 19],
  [71, 9],
  [84, 24],
  [92, 7],
  [47, 28],
  [19, 34],
  [78, 33],
] as const;

const HORIZON_HAZE_PX = 70;
const TEMPLE_BG = '/game/scenes/temple-ruins.webp';
const GATE_BG = '/game/scenes/temple-gate.webp';
const GATE_PAN_PX = 60;
const FOREST_BG = '/game/scenes/forest.webp';
const JUNGLE_BG = '/game/scenes/jungle.webp';
const HORIZON_LIFT_PCT = 4;

const SCENE_TONES: Partial<Record<EndlessScene, RushTone>> = {
  'fire-sky': RUSH_TONES.stone,
  'night-yard': RUSH_TONES.night,
  temple: RUSH_TONES.stone,
  'temple-gate': RUSH_TONES.stone,
  jungle: RUSH_TONES.green,
  forest: RUSH_TONES.green,
  antlion: RUSH_TONES.sand,
};

function useLinger(on: boolean): { mounted: boolean; primed: boolean } {
  const [mounted, setMounted] = useState(on);
  const [primed, setPrimed] = useState(on);
  useEffect(() => {
    if (on) {
      setMounted(true);
      const id = requestAnimationFrame(() => requestAnimationFrame(() => setPrimed(true)));
      return () => cancelAnimationFrame(id);
    }
    const id = window.setTimeout(() => {
      setMounted(false);
      setPrimed(false);
    }, TRAVEL_MS);
    return () => window.clearTimeout(id);
  }, [on]);
  return { mounted, primed };
}

function useJourney(scene: EndlessScene | null): { prev: EndlessScene | null; token: number } {
  const [journey, setJourney] = useState<{ scene: EndlessScene | null; prev: EndlessScene | null; token: number }>({ scene, prev: null, token: 0 });
  if (journey.scene !== scene) {
    const next = { scene, prev: journey.scene ?? journey.prev, token: journey.token + 1 };
    setJourney(next);
    return next;
  }
  return journey;
}

interface EndlessSceneryProps {
  scene: EndlessScene | null;
  groundFrac: number;
  farness: () => number;
  onMoment: (moment: OctoMoment) => void;
  trap: () => TrapView | null;
}

export const EndlessScenery = memo(function EndlessScenery({ scene, groundFrac, farness, onMoment, trap }: EndlessSceneryProps) {
  const groundTop = `${groundFrac * 100}%`;
  const horizon = groundFrac * 100 - HORIZON_LIFT_PCT;
  const { prev, token } = useJourney(scene);
  const octo = useLinger(scene === 'octopus');
  const desert = useLinger(scene === 'antlion');
  const at = (id: EndlessScene): TravelState => travelState<EndlessScene>(id, scene, prev);
  const primedAt = (id: EndlessScene, primed: boolean): TravelState => (at(id) === 'here' && !primed ? 'ahead' : at(id));
  const tone = (scene && SCENE_TONES[scene]) ?? null;
  return (
    <div data-testid="endless-scene" data-scene={scene ?? 'none'} className="pointer-events-none absolute inset-0 z-[2] overflow-hidden">
      <TravelLayer state={at('fire-sky')} horizonPct={horizon} className="bg-[radial-gradient(ellipse_at_50%_118%,rgba(255,130,30,0.75),rgba(255,60,0,0.3)_34%,transparent_64%)]" />
      <TravelLayer testId="night-yard" state={at('night-yard')} horizonPct={horizon} className="bg-[linear-gradient(180deg,#04071a_0%,#0a1336_55%,#15244d_100%)]">
        {STARS.map(([x, y]) => (
          <div key={`${x}-${y}`} className="absolute h-[3px] w-[3px] rounded-full bg-white/80" style={{ left: `${x}%`, top: `${y}%` }} />
        ))}
        <div className="absolute right-[12%] top-[9%] h-16 w-16 rounded-full bg-[#f4f1d6] shadow-[0_0_40px_14px_rgba(244,241,214,0.3)]" />
        <div
          className="absolute inset-x-0 bg-[linear-gradient(180deg,transparent,rgba(120,150,190,0.22))]"
          style={{ top: `calc(${groundTop} - ${HORIZON_HAZE_PX}px)`, height: `${HORIZON_HAZE_PX}px` }}
        />
        <div
          data-testid="night-yard-ground"
          className="absolute inset-x-0 bottom-0 bg-[linear-gradient(180deg,#24442a_0%,#15301a_30%,#0b1b0b_100%)] shadow-[0_-1px_0_rgba(170,200,160,0.35)]"
          style={{ top: groundTop }}
        />
      </TravelLayer>
      <TravelLayer testId="temple-scene" state={at('temple')} horizonPct={horizon} className="bg-cover bg-[position:50%_70%]" style={{ backgroundImage: `url(${TEMPLE_BG})` }}>
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(20,10,30,0.35),rgba(20,10,30,0.1)_45%,rgba(40,24,10,0.3))]" />
        <div
          data-testid="temple-ground"
          className="absolute inset-x-0 bottom-0 bg-[linear-gradient(180deg,#8a7250_0%,#5e4b32_35%,#2e2316_100%)] shadow-[0_-1px_0_rgba(255,220,170,0.35)]"
          style={{ top: groundTop }}
        />
      </TravelLayer>
      <TravelLayer testId="gate-scene" state={at('temple-gate')} horizonPct={horizon} className="bg-cover bg-[position:50%_60%]" style={{ backgroundImage: `url(${GATE_BG})` }}>
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(10,8,20,0.5),rgba(10,8,20,0.15)_50%,rgba(20,14,8,0.35))]" />
        <div
          data-testid="gate-ground"
          className="absolute inset-x-0 bottom-0 bg-[linear-gradient(180deg,#6d6557_0%,#46402f_35%,#1f1b12_100%)] shadow-[0_-1px_0_rgba(230,220,200,0.35)]"
          style={{ top: groundTop }}
        />
      </TravelLayer>
      <TravelLayer testId="jungle-scene" state={at('jungle')} horizonPct={horizon} className="bg-cover bg-center" style={{ backgroundImage: `url(${JUNGLE_BG})` }} />
      <TravelLayer testId="forest-scene" state={at('forest')} horizonPct={horizon} className="bg-cover bg-[position:50%_65%]" style={{ backgroundImage: `url(${FOREST_BG})` }}>
        <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(6,20,12,0.45),rgba(6,20,12,0.08)_45%,rgba(10,26,12,0.4))]" />
        <div
          data-testid="forest-ground"
          className="absolute inset-x-0 bottom-0 bg-[linear-gradient(180deg,#3d5a2e_0%,#22371b_30%,#0a1a0b_100%)] shadow-[0_-1px_0_rgba(160,220,160,0.35)]"
          style={{ top: groundTop }}
        />
      </TravelLayer>
      {desert.mounted && (
        <TravelLayer testId="antlion-scene" state={primedAt('antlion', desert.primed)} horizonPct={horizon}>
          <AntlionDesert groundFrac={groundFrac} trap={trap} />
        </TravelLayer>
      )}
      {octo.mounted && (
        <TravelLayer testId="octopus-scene" state={primedAt('octopus', octo.primed)} horizonPct={horizon}>
          <OctopusWorld groundFrac={groundFrac} farness={farness} onMoment={onMoment} />
        </TravelLayer>
      )}
      {tone && <TravelRush token={token} tone={tone} groundFrac={groundFrac} />}
    </div>
  );
});
