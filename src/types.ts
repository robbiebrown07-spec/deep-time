export type TabId = 'universe' | 'life' | 'humanity';

export type ScaleMode = 'story' | 'linear';

export type DominantIconId =
  | 'singularity'
  | 'plasma'
  | 'first-star'
  | 'galaxy'
  | 'solar-system'
  | 'cosmos'
  | 'volcano'
  | 'microbe'
  | 'cyanobacteria'
  | 'eukaryote'
  | 'ice'
  | 'trilobite'
  | 'fern-amphibian'
  | 'dinosaur'
  | 'asteroid'
  | 'mammal'
  | 'early-human'
  | 'campfire'
  | 'migration'
  | 'wheat'
  | 'scroll'
  | 'compass'
  | 'globe-light';

export interface StoryPhase {
  id: string;
  tab: TabId;
  /** Start of this phase in years ago (larger number = further in the past) */
  startYearsAgo: number;
  /** End of this phase in years ago (smaller number = closer to present) */
  endYearsAgo: number;
  /** Short geological, cosmic, or human era name */
  eraName: string;
  /** Broader eon/epoch subtitle */
  superEra: string;
  /** Concise headline (<= 10 words) */
  headline: string;
  /** Warm, plain-English 2-3 sentence narrative */
  summary: string;
  /** Intuitive scale or wonder perspective line */
  wonderNote: string;
  /** Dominant life form (for Earth/Humanity) or dominant cosmic force (for Universe) */
  dominantForm: string;
  /** Label for the dominant row */
  dominantLabel: string;
  /** Icon silhouette representing the dominant life form or cosmic structure */
  dominantIcon: DominantIconId;
  /** Concise phrase for what defines this era */
  definingTrait: string;
  /** Subtle track tint color */
  accentHex: string;
}

export interface Milestone {
  id: string;
  tab: TabId;
  yearsAgo: number;
  label: string;
  shortLabel: string;
  isExtinction?: boolean;
}

export interface ScaleAnchor {
  progress: number;
  yearsAgo: number;
}

export interface DataPoint {
  yearsAgo: number;
  value: number;
}

export interface CosmicMetrics {
  stars: number;
  galaxies: number;
  temperatureK: number;
  diameterBillionLy: number;
  species: number;
  oxygenPct: number;
  earthTempC: number;
  humanPopulation: number;
  continentsSettled: number;
  globalReachPct: number;
}

export interface ParsedDateResult {
  yearsAgo: number;
  suggestedTab: TabId;
  displayLabel: string;
}
