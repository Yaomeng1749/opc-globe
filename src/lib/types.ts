export type ProviderType = 'openai-compatible' | 'anthropic' | 'codex-cli';
export type AnalysisState = 'raw' | 'loading' | 'ready' | 'failed';
export type ProviderHealth =
  | 'healthy'
  | 'auth_missing'
  | 'network_unreachable'
  | 'timeout'
  | 'schema_invalid';

export interface ProviderConfig {
  type: ProviderType;
  baseUrl: string;
  model: string;
  apiKey: string;
}

export interface ProviderStatus {
  connected: boolean;
  type?: ProviderType;
  model?: string;
  baseUrl?: string;
  lastValidatedAt?: string;
  health?: ProviderHealth;
  message?: string;
}

export interface SourceAttribution {
  id: string;
  kind: 'github-repo' | 'github-owner' | 'homepage' | 'product-hunt';
  title: string;
  url: string;
  label: string;
  fetchedAt: string;
  evidenceSnippet: string;
}

export interface ProjectMetrics {
  stars: number;
  forks: number;
  openIssues: number;
  watchers: number;
  pushedAt: string;
  createdAt: string;
  homepagePresent: boolean;
  topicCount: number;
  sourceCredibility: number;
  freshnessScore: number;
  momentumScore: number;
  reachScore: number;
  qualityScore: number;
  commercialTrustScore: number;
  cityFitScore: number;
  distributionScore: number;
  executionScore: number;
  ecosystemScore: number;
  overallScore: number;
}

export interface ProjectLead {
  id: string;
  name: string;
  city: string;
  country: string;
  category: string;
  canonicalUrl: string;
  homepageUrl?: string;
  githubUrl?: string;
  productHuntUrl?: string;
  tagline: string;
  overview: string;
  stage: 'emerging' | 'shipping' | 'growth' | 'scaled';
  trustSignal?: string;
  summary: string;
  ownerName: string;
  ownerUrl: string;
  sourceIds: string[];
  sourceCount: number;
  lastVerifiedAt: string;
  platformScore: number;
  cityRank: number;
  badges: string[];
  whyNotable?: string;
  metrics: ProjectMetrics;
}

export interface CityHotspot {
  city: string;
  slug: string;
  lat: number;
  lng: number;
  country: string;
  projectCount: number;
  momentumScore: number;
  topCategories: string[];
  sourceCount: number;
  sampleProjectNames: string[];
}

export interface RankedProject {
  rank: 1 | 2 | 3;
  projectId: string;
  reason: string;
  scoreBreakdown: Array<{ name: string; value: number; rationale: string }>;
  citationIds: string[];
}

export interface SignalItem {
  id: string;
  type: 'registration' | 'weekly_drop' | 'deal_pulse' | 'founder_signal' | 'agent_activity' | 'agent_move';
  title: string;
  description: string;
  city?: string;
  projectId?: string;
  href?: string;
  createdAt: string;
}

export interface CityAnalysis {
  city: string;
  analyzedAt: string;
  provider: ProviderType;
  model: string;
  topProjects: RankedProject[];
  scoreRubric: Array<{ name: string; weight: number; description: string }>;
  narrative: string;
  citations: string[];
  cityNarrative: string;
  risks: string[];
  opportunities: string[];
  recommendedActions: string[];
}

export interface HotspotSnapshot {
  fetchedAt: string;
  hotspots: CityHotspot[];
  projectLeads: ProjectLead[];
  sources: SourceAttribution[];
  signals: SignalItem[];
  weeklyDrop: ProjectLead[];
}

export interface CitySnapshot {
  fetchedAt: string;
  city: string;
  slug: string;
  hotspot: CityHotspot;
  candidates: ProjectLead[];
  rankedProjects: ProjectLead[];
  sources: SourceAttribution[];
  scoreRubric: Array<{ name: string; weight: number; description: string }>;
  signals: SignalItem[];
  analysisState: AnalysisState;
}

export interface CopilotMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  citations?: string[];
}

export interface CopilotAnswer {
  provider: ProviderType;
  model: string;
  answer: string;
  citations: string[];
  suggestedCities: string[];
  suggestedProjects: string[];
  analyzedAt: string;
}

export interface CityLocation {
  city: string;
  slug: string;
  lat: number;
  lng: number;
  country: string;
  aliases?: string[];
}

export interface GitHubSeedQuery {
  id: string;
  category: string;
  query: string;
}
