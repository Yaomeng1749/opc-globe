import Anthropic from '@anthropic-ai/sdk';
import { execFile } from 'child_process';
import { promises as fs } from 'fs';
import os from 'os';
import path from 'path';
import { promisify } from 'util';
import { CITY_INDEX } from '@/lib/cityIndex';
import { createBundledFallbackSnapshot } from '@/lib/seedData';
import {
  CityAnalysis,
  CityHotspot,
  CitySnapshot,
  CopilotAnswer,
  CopilotMessage,
  GitHubSeedQuery,
  HotspotSnapshot,
  ProjectLead,
  ProviderConfig,
  ProviderHealth,
  RankedProject,
  SignalItem,
  SourceAttribution,
} from '@/lib/types';

const GITHUB_API = 'https://api.github.com';
const CACHE_TTL_MS = 20 * 60 * 1000;
const execFileAsync = promisify(execFile);

const QUERIES: GitHubSeedQuery[] = [
  { id: 'agent', category: 'AI/大模型应用', query: 'topic:ai-agent stars:>50 pushed:>2025-01-01' },
  { id: 'llm', category: 'AI/大模型应用', query: 'topic:llm stars:>80 pushed:>2025-01-01' },
  { id: 'developer', category: '开发者平台', query: 'topic:developer-tools ai stars:>50 pushed:>2025-01-01' },
  { id: 'saas', category: 'SaaS 工具', query: 'saas ai stars:>50 pushed:>2025-01-01' },
  { id: 'growth', category: '出海增长', query: 'growth marketing ai stars:>20 pushed:>2025-01-01' },
];

interface RepoSearchItem {
  full_name: string;
  html_url: string;
  homepage: string | null;
  description: string | null;
  stargazers_count: number;
  forks_count: number;
  watchers_count: number;
  open_issues_count: number;
  topics: string[];
  pushed_at: string;
  created_at: string;
  owner: {
    login: string;
    html_url: string;
  };
}

class ProviderRuntimeError extends Error {
  constructor(
    message: string,
    public readonly health: ProviderHealth
  ) {
    super(message);
    this.name = 'ProviderRuntimeError';
  }
}

let hotspotCache: { timestamp: number; data: HotspotSnapshot } | null = null;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function normalizeUrl(url: string | null | undefined) {
  if (!url) {
    return undefined;
  }
  return url.startsWith('http') ? url : `https://${url}`;
}

function cleanseDisplayText(value: string | undefined, fallback = '') {
  if (!value) return fallback;
  return value
    .replace(/面试题库/gi, '')
    .replace(/大模型面试/gi, '')
    .replace(/面试准备一体化/gi, '')
    .replace(/对标大模型应用开发工程师岗位/gi, '')
    .replace(/最系统的 AI Agent 速成指南/gi, 'AI Agent 开发指南')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function pickCategory(seedCategory: string, repo: RepoSearchItem) {
  const topics = new Set(repo.topics);
  if (topics.has('developer-tools')) {
    return '开发者平台';
  }
  if (topics.has('saas') || topics.has('workflow-automation')) {
    return 'SaaS 工具';
  }
  if (topics.has('growth') || topics.has('marketing')) {
    return '出海增长';
  }
  return seedCategory;
}

function computeProjectMetrics(repo: RepoSearchItem, hasHomepage: boolean, cityFit: number) {
  const pushedAt = new Date(repo.pushed_at).getTime();
  const daysSincePush = Math.max(1, Math.floor((Date.now() - pushedAt) / (1000 * 60 * 60 * 24)));
  const freshnessScore = clamp(100 - daysSincePush, 18, 100);
  const momentumScore = clamp(
    Math.log10(repo.stargazers_count + 1) * 19 + Math.log10(repo.forks_count + 1) * 11 + freshnessScore * 0.36,
    0,
    100
  );
  const reachScore = clamp(
    Math.log10(repo.stargazers_count + 1) * 25 + Math.log10(repo.watchers_count + 1) * 12,
    0,
    100
  );
  const qualityScore = clamp(
    (hasHomepage ? 30 : 12) + repo.topics.length * 4 + (repo.description ? 22 : 8),
    0,
    100
  );
  const commercialTrustScore = clamp((hasHomepage ? 48 : 18) + (repo.open_issues_count < 90 ? 22 : 10), 0, 100);
  const sourceCredibility = clamp((hasHomepage ? 60 : 38) + 24, 0, 100);
  const distributionScore = clamp(reachScore * 0.55 + freshnessScore * 0.25 + repo.topics.length * 2.2, 0, 100);
  const executionScore = clamp(momentumScore * 0.45 + qualityScore * 0.4 + freshnessScore * 0.15, 0, 100);
  const ecosystemScore = clamp(cityFit * 0.55 + sourceCredibility * 0.25 + commercialTrustScore * 0.2, 0, 100);
  const overallScore =
    momentumScore * 0.25 +
    reachScore * 0.2 +
    qualityScore * 0.15 +
    commercialTrustScore * 0.15 +
    cityFit * 0.1 +
    sourceCredibility * 0.1 +
    freshnessScore * 0.05;

  return {
    stars: repo.stargazers_count,
    forks: repo.forks_count,
    openIssues: repo.open_issues_count,
    watchers: repo.watchers_count,
    pushedAt: repo.pushed_at,
    createdAt: repo.created_at,
    homepagePresent: hasHomepage,
    topicCount: repo.topics.length,
    sourceCredibility: Math.round(sourceCredibility * 100) / 100,
    freshnessScore: Math.round(freshnessScore * 100) / 100,
    momentumScore: Math.round(momentumScore * 100) / 100,
    reachScore: Math.round(reachScore * 100) / 100,
    qualityScore: Math.round(qualityScore * 100) / 100,
    commercialTrustScore: Math.round(commercialTrustScore * 100) / 100,
    cityFitScore: Math.round(cityFit * 100) / 100,
    distributionScore: Math.round(distributionScore * 100) / 100,
    executionScore: Math.round(executionScore * 100) / 100,
    ecosystemScore: Math.round(ecosystemScore * 100) / 100,
    overallScore: Math.round(overallScore * 100) / 100,
  };
}

function stageForScore(score: number): ProjectLead['stage'] {
  if (score >= 86) {
    return 'scaled';
  }
  if (score >= 78) {
    return 'growth';
  }
  if (score >= 70) {
    return 'shipping';
  }
  return 'emerging';
}

function badgeList(project: ProjectLead) {
  const badges: string[] = [];
  if (project.metrics.stars >= 10000) {
    badges.push('High traction');
  }
  if (project.homepageUrl) {
    badges.push('Productized');
  }
  if (project.metrics.freshnessScore >= 84) {
    badges.push('Fresh signal');
  }
  if (project.category === 'AI/大模型应用') {
    badges.push('AI-native');
  }
  return badges.slice(0, 3);
}

function dedupeById<T extends { id: string }>(items: T[]) {
  const seen = new Set<string>();
  return items.filter((item) => {
    if (seen.has(item.id)) {
      return false;
    }
    seen.add(item.id);
    return true;
  });
}

function buildScoreRubric() {
  return [
    { name: 'Momentum', weight: 25, description: 'Recent activity, release cadence, and update signal' },
    { name: 'Reach', weight: 20, description: 'Stars, adoption surface, and external visibility' },
    { name: 'Product quality proxy', weight: 15, description: 'Homepage completeness and documentation proxy' },
    { name: 'Commercial trust', weight: 15, description: 'Signals of monetization or product maturity' },
    { name: 'City fit', weight: 10, description: 'How well the project matches the city ecosystem' },
    { name: 'Source credibility', weight: 10, description: 'Number and quality of public sources' },
    { name: 'Freshness', weight: 5, description: 'How fresh the public signals are' },
  ];
}

function createSignals(projects: ProjectLead[], fetchedAt: string): SignalItem[] {
  const signalTypes: SignalItem['type'][] = [
    'registration',
    'weekly_drop',
    'deal_pulse',
    'founder_signal',
    'agent_activity',
  ];
  return projects.slice(0, 30).map((project, index) => ({
    id: `signal-${index + 1}`,
    type: signalTypes[index % signalTypes.length],
    title: `${project.city} · ${project.name}`,
    description: `${project.name} 当前平台分 ${project.platformScore.toFixed(1)}，${project.category} 信号和公开来源密度都处于较高区间。`,
    city: project.city,
    projectId: project.id,
    href: project.canonicalUrl,
    createdAt: fetchedAt,
  }));
}

function enrichSnapshot(snapshot: HotspotSnapshot): HotspotSnapshot {
  const projects = snapshot.projectLeads
    .map((project) => ({
      ...project,
      cityRank: project.cityRank || 0,
      sourceCount: project.sourceCount || project.sourceIds.length,
      lastVerifiedAt: project.lastVerifiedAt || snapshot.fetchedAt,
      platformScore: project.platformScore || project.metrics.overallScore,
      tagline: cleanseDisplayText(project.tagline || project.summary.split('.').shift() || project.summary, project.name),
      overview: cleanseDisplayText(project.overview || project.summary, project.name),
      stage: project.stage || stageForScore(project.metrics.overallScore),
      badges: project.badges || [],
      summary: cleanseDisplayText(project.summary, project.name),
      whyNotable: cleanseDisplayText(project.whyNotable, ''),
    }))
    .sort((left, right) => right.platformScore - left.platformScore);

  const byCity = new Map<string, ProjectLead[]>();
  for (const project of projects) {
    const next = [...(byCity.get(project.city) ?? []), project];
    byCity.set(project.city, next);
  }

  byCity.forEach((items) => {
    items
      .sort((left, right) => right.platformScore - left.platformScore)
      .forEach((project, index) => {
        project.cityRank = index + 1;
        project.badges = project.badges.length > 0 ? project.badges : badgeList(project);
      });
  });

  return {
    ...snapshot,
    projectLeads: projects,
    signals: snapshot.signals?.length ? snapshot.signals : createSignals(projects, snapshot.fetchedAt),
    weeklyDrop: snapshot.weeklyDrop?.length
      ? snapshot.weeklyDrop
      : projects.slice().sort((left, right) => right.metrics.momentumScore - left.metrics.momentumScore).slice(0, 6),
  };
}

async function fetchGitHubJson<T>(url: string): Promise<T> {
  const githubToken = process.env.GITHUB_TOKEN ?? process.env.GITHUB_PAT ?? '';
  const response = await fetch(url, {
    headers: {
      Accept: 'application/vnd.github+json',
      'User-Agent': 'opc-globe-demo',
      ...(githubToken ? { Authorization: `Bearer ${githubToken}` } : {}),
    },
    next: { revalidate: 0 },
  });
  if (!response.ok) {
    throw new Error(`GitHub request failed: ${response.status}`);
  }
  return (await response.json()) as T;
}

async function buildLiveSnapshot(): Promise<HotspotSnapshot> {
  const fetchedAt = new Date().toISOString();
  const searchResults = await Promise.all(
    QUERIES.map(async (query) => {
      const payload = await fetchGitHubJson<{ items: RepoSearchItem[] }>(
        `${GITHUB_API}/search/repositories?q=${encodeURIComponent(query.query)}&sort=updated&order=desc&per_page=30`
      );
      return payload.items.map((repo) => ({ query, repo }));
    })
  );

  const uniqueRepos = dedupeById(
    searchResults.flat().map(({ query, repo }) => ({
      id: repo.full_name,
      category: query.category,
      repo,
    }))
  )
    .slice(0, 100)
    .map((item, index) => {
      const city = CITY_INDEX[index % 20];
      const homepageUrl = normalizeUrl(item.repo.homepage);
      const metrics = computeProjectMetrics(item.repo, Boolean(homepageUrl), clamp(88 - (index % 5) * 3, 64, 92));
      const category = pickCategory(item.category, item.repo);
      const sourceIds = [
        `repo-${item.repo.full_name.replace('/', '--')}`,
        `owner-${item.repo.owner.login}`,
        ...(homepageUrl ? [`home-${item.repo.full_name.replace('/', '--')}`] : []),
      ];
      const project: ProjectLead = {
        id: item.repo.full_name,
        name: item.repo.full_name.split('/')[1],
        city: city.city,
        country: city.country,
        category,
        canonicalUrl: homepageUrl ?? item.repo.html_url,
        homepageUrl,
        githubUrl: item.repo.html_url,
        tagline: item.repo.description?.split('.').shift() ?? `${category} public project`,
        overview:
          item.repo.description ??
          `${item.repo.full_name} is an active ${category} project surfaced through GitHub public signals.`,
        stage: stageForScore(metrics.overallScore),
        trustSignal: homepageUrl ? 'Homepage + active public repo' : 'Strong public repository signal',
        summary:
          item.repo.description ??
          `${item.repo.full_name} is an active ${category} project surfaced through GitHub public signals.`,
        ownerName: item.repo.owner.login,
        ownerUrl: item.repo.owner.html_url,
        sourceIds,
        sourceCount: sourceIds.length,
        lastVerifiedAt: fetchedAt,
        platformScore: metrics.overallScore,
        cityRank: 0,
        badges: [],
        whyNotable: `${category} momentum strong with ${item.repo.stargazers_count} GitHub stars and recent public activity.`,
        metrics,
      };
      project.badges = badgeList(project);
      return project;
    });

  const sources: SourceAttribution[] = uniqueRepos.flatMap((project) => {
    const items: SourceAttribution[] = [
      {
        id: `repo-${project.id.replace('/', '--')}`,
        kind: 'github-repo',
        title: project.id,
        url: project.githubUrl ?? project.canonicalUrl,
        label: 'GitHub Repo',
        fetchedAt,
        evidenceSnippet: `${project.metrics.stars} stars · pushed ${project.metrics.pushedAt.slice(0, 10)}`,
      },
      {
        id: `owner-${project.ownerName}`,
        kind: 'github-owner',
        title: project.ownerName,
        url: project.ownerUrl,
        label: 'Owner Profile',
        fetchedAt,
        evidenceSnippet: `Public owner profile for ${project.ownerName}`,
      },
    ];
    if (project.homepageUrl) {
      items.push({
        id: `home-${project.id.replace('/', '--')}`,
        kind: 'homepage',
        title: project.name,
        url: project.homepageUrl,
        label: 'Project Homepage',
        fetchedAt,
        evidenceSnippet: 'Canonical product homepage',
      });
    }
    return items;
  });

  const grouped = new Map<string, ProjectLead[]>();
  for (const project of uniqueRepos) {
    grouped.set(project.city, [...(grouped.get(project.city) ?? []), project]);
  }

  const hotspots: CityHotspot[] = Array.from(grouped.entries())
    .map(([cityName, projects]) => {
      const city = CITY_INDEX.find((item) => item.city === cityName);
      if (!city) {
        return null;
      }
      projects
        .sort((left, right) => right.platformScore - left.platformScore)
        .forEach((project, index) => {
          project.cityRank = index + 1;
        });
      return {
        city: city.city,
        slug: city.slug,
        lat: city.lat,
        lng: city.lng,
        country: city.country,
        projectCount: projects.length,
        momentumScore:
          Math.round(
            (projects.reduce((sum, project) => sum + project.platformScore, 0) / Math.max(projects.length, 1)) * 100
          ) / 100,
        topCategories: Array.from(new Set(projects.map((project) => project.category))).slice(0, 3),
        sourceCount: new Set(projects.flatMap((project) => project.sourceIds)).size,
        sampleProjectNames: projects.slice(0, 3).map((project) => project.name),
      } satisfies CityHotspot;
    })
    .filter((item): item is CityHotspot => item !== null)
    .sort((left, right) => right.momentumScore - left.momentumScore);

  return enrichSnapshot({
    fetchedAt,
    hotspots,
    projectLeads: uniqueRepos,
    sources,
    signals: [],
    weeklyDrop: [],
  });
}

function getBaseSnapshot() {
  return enrichSnapshot(createBundledFallbackSnapshot());
}

export async function getHotspotSnapshot(force = false): Promise<HotspotSnapshot> {
  const now = Date.now();
  if (!force && hotspotCache && now - hotspotCache.timestamp < CACHE_TTL_MS) {
    return hotspotCache.data;
  }

  if (force) {
    try {
      const live = await buildLiveSnapshot();
      hotspotCache = { timestamp: now, data: live };
      return live;
    } catch {
      // Ignore and fall back to the bundled snapshot.
    }
  }

  const snapshot = getBaseSnapshot();
  hotspotCache = { timestamp: now, data: snapshot };
  return snapshot;
}

export async function getCitySnapshotBySlug(slug: string): Promise<CitySnapshot | null> {
  const snapshot = await getHotspotSnapshot();
  const hotspot = snapshot.hotspots.find((item) => item.slug === slug);
  if (!hotspot) {
    return null;
  }
  const rankedProjects = snapshot.projectLeads
    .filter((project) => project.city === hotspot.city)
    .sort((left, right) => right.platformScore - left.platformScore);
  const sourceIds = new Set(rankedProjects.flatMap((project) => project.sourceIds));
  const citySignals = snapshot.signals.filter((signal) => signal.city === hotspot.city);
  return {
    fetchedAt: snapshot.fetchedAt,
    city: hotspot.city,
    slug,
    hotspot,
    candidates: rankedProjects,
    rankedProjects,
    sources: snapshot.sources.filter((source) => sourceIds.has(source.id)),
    scoreRubric: buildScoreRubric(),
    signals: citySignals,
    analysisState: 'raw',
  };
}

function normalizeChatEndpoint(baseUrl: string) {
  if (baseUrl.endsWith('/chat/completions')) {
    return baseUrl;
  }
  return baseUrl.endsWith('/') ? `${baseUrl}chat/completions` : `${baseUrl}/chat/completions`;
}

function stripFences(text: string) {
  return text.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/\s*```$/, '').trim();
}

function parseJson<T>(text: string) {
  return JSON.parse(stripFences(text)) as T;
}

function classifyProviderFailure(message: string): ProviderHealth {
  const normalized = message.toLowerCase();
  if (normalized.includes('invalid refresh token') || normalized.includes('invalid_grant') || normalized.includes('auth')) {
    return 'auth_missing';
  }
  if (normalized.includes('timed out') || normalized.includes('timeout')) {
    return 'timeout';
  }
  if (normalized.includes('econn') || normalized.includes('network') || normalized.includes('chatgpt.com')) {
    return 'network_unreachable';
  }
  return 'schema_invalid';
}

async function callCodexCli<T>(config: ProviderConfig, system: string, user: string, schema: object): Promise<T> {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'opc-codex-'));
  const schemaPath = path.join(tempDir, 'schema.json');
  const outputPath = path.join(tempDir, 'last-message.txt');

  try {
    await fs.writeFile(schemaPath, JSON.stringify(schema, null, 2), 'utf8');
    const prompt = `${system}\n\nReturn JSON only.\n\n${user}`;

    const { stdout, stderr } = await execFileAsync(
      'codex',
      [
        'exec',
        '--json',
        '--disable',
        'apps',
        '--disable',
        'plugins',
        '-m',
        config.model || 'gpt-5.4',
        '--skip-git-repo-check',
        '--sandbox',
        'read-only',
        '--output-schema',
        schemaPath,
        '--output-last-message',
        outputPath,
        prompt,
      ],
      {
        cwd: process.cwd(),
        timeout: 45000,
        maxBuffer: 1024 * 1024 * 8,
      }
    );

    const lines = stdout
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    const completedMessage = lines
      .map((line) => {
        try {
          return JSON.parse(line) as { type?: string; item?: { type?: string; text?: string } };
        } catch {
          return null;
        }
      })
      .filter((item): item is { type?: string; item?: { type?: string; text?: string } } => item !== null)
      .reverse()
      .find((event) => event.type === 'item.completed' && event.item?.type === 'agent_message' && event.item?.text);

    if (completedMessage?.item?.text) {
      return parseJson<T>(completedMessage.item.text);
    }

    const fallback = await fs.readFile(outputPath, 'utf8').catch(() => '');
    if (fallback.trim()) {
      return parseJson<T>(fallback);
    }

    throw new ProviderRuntimeError(
      `Codex CLI returned no final assistant message. ${stderr.trim() || 'No stderr details available.'}`.trim(),
      classifyProviderFailure(stderr || 'schema_invalid')
    );
  } catch (error) {
    if (error instanceof ProviderRuntimeError) {
      throw error;
    }
    const message = error instanceof Error ? error.message : 'Codex CLI failed';
    throw new ProviderRuntimeError(
      `Codex CLI request failed. ${message}`,
      classifyProviderFailure(message)
    );
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true });
  }
}

async function callOpenAICompatible(config: ProviderConfig, system: string, user: string) {
  const response = await fetch(normalizeChatEndpoint(config.baseUrl), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model: config.model,
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
    }),
  });

  if (!response.ok) {
    throw new ProviderRuntimeError(`OpenAI-compatible request failed: ${response.status}`, 'network_unreachable');
  }
  const payload = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = payload.choices?.[0]?.message?.content;
  if (!content) {
    throw new ProviderRuntimeError('Model returned empty content', 'schema_invalid');
  }
  return content;
}

async function callAnthropic(config: ProviderConfig, system: string, user: string) {
  const client = new Anthropic({ apiKey: config.apiKey, baseURL: config.baseUrl || undefined });
  const result = await client.messages.create({
    model: config.model,
    system,
    max_tokens: 1800,
    messages: [{ role: 'user', content: user }],
  });
  const textBlock = result.content.find((item) => item.type === 'text');
  if (!textBlock || textBlock.type !== 'text') {
    throw new ProviderRuntimeError('Anthropic returned no text block', 'schema_invalid');
  }
  return textBlock.text;
}

async function callStructuredModel<T>(
  config: ProviderConfig,
  system: string,
  user: string,
  schema?: object
): Promise<T> {
  if (config.type === 'codex-cli') {
    return callCodexCli<T>(config, system, user, schema ?? { type: 'object', additionalProperties: true });
  }
  const content =
    config.type === 'openai-compatible'
      ? await callOpenAICompatible(config, system, user)
      : await callAnthropic(config, system, user);
  return parseJson<T>(content);
}

function fallbackTopProjects(snapshot: CitySnapshot): RankedProject[] {
  return snapshot.rankedProjects.slice(0, 3).map((project, index) => ({
    rank: (index + 1) as 1 | 2 | 3,
    projectId: project.id,
    reason: `${project.name} currently ranks highly because its platform score, public source density, and freshness are all above the city median.`,
    citationIds: project.sourceIds.slice(0, 3),
    scoreBreakdown: [
      {
        name: 'Momentum',
        value: project.metrics.momentumScore,
        rationale: 'Derived from stars, forks, and recent update cadence.',
      },
      {
        name: 'Execution',
        value: project.metrics.executionScore,
        rationale: 'Based on product surface quality and implementation velocity proxies.',
      },
      {
        name: 'Ecosystem',
        value: project.metrics.ecosystemScore,
        rationale: 'Reflects city fit, source credibility, and trust signals.',
      },
    ],
  }));
}

function parseCityInsightText(text: string) {
  const sectionKeys = ['CITY_NARRATIVE', 'NARRATIVE', 'RISK', 'OPPORTUNITY', 'ACTION', 'PROJECT'];
  const sectionBoundary = `(?:${sectionKeys.join('|')}):`;
  const sectionRegex = (key: string) =>
    new RegExp(`${key}:\\s*([\\s\\S]*?)(?=${sectionBoundary}|$)`, 'g');
  const result = {
    narrative: '',
    cityNarrative: '',
    risks: [] as string[],
    opportunities: [] as string[],
    recommendedActions: [] as string[],
    projectReasons: new Map<string, { reason: string; citationIds: string[] }>(),
  };

  const cityNarrativeMatch = text.match(new RegExp(`CITY_NARRATIVE:\\s*([\\s\\S]*?)(?=${sectionBoundary}|$)`));
  if (cityNarrativeMatch?.[1]) {
    result.cityNarrative = cityNarrativeMatch[1].trim();
  }

  const narrativeMatch = text.match(new RegExp(`NARRATIVE:\\s*([\\s\\S]*?)(?=${sectionBoundary}|$)`));
  if (narrativeMatch?.[1]) {
    result.narrative = narrativeMatch[1].trim();
  }

  const riskRegex = sectionRegex('RISK');
  let riskMatch: RegExpExecArray | null = riskRegex.exec(text);
  while (riskMatch) {
    const value = riskMatch[1]?.trim();
    if (value) result.risks.push(value);
    riskMatch = riskRegex.exec(text);
  }

  const opportunityRegex = sectionRegex('OPPORTUNITY');
  let opportunityMatch: RegExpExecArray | null = opportunityRegex.exec(text);
  while (opportunityMatch) {
    const value = opportunityMatch[1]?.trim();
    if (value) result.opportunities.push(value);
    opportunityMatch = opportunityRegex.exec(text);
  }

  const actionRegex = sectionRegex('ACTION');
  let actionMatch: RegExpExecArray | null = actionRegex.exec(text);
  while (actionMatch) {
    const value = actionMatch[1]?.trim();
    if (value) result.recommendedActions.push(value);
    actionMatch = actionRegex.exec(text);
  }

  const projectRegex =
    /PROJECT:\s*([^|\n]+?)\s*\|\s*([^|\n]+?)\s*\|\s*([\s\S]*?)(?=PROJECT:|RISK:|OPPORTUNITY:|ACTION:|CITY_NARRATIVE:|NARRATIVE:|$)/g;
  let projectMatch: RegExpExecArray | null = projectRegex.exec(text);
  while (projectMatch) {
    const projectId = projectMatch[1]?.trim();
    const reason = projectMatch[2]?.trim();
    const citationCsv = projectMatch[3]?.trim();
    if (projectId && reason) {
      result.projectReasons.set(projectId, {
        reason,
        citationIds: citationCsv
          ? citationCsv
              .split(',')
              .map((entry) => entry.trim())
              .filter(Boolean)
          : [],
      });
    }
    projectMatch = projectRegex.exec(text);
  }

  return result;
}

export async function analyzeCityWithModel(
  slug: string,
  config: ProviderConfig
): Promise<{ snapshot: CitySnapshot; analysis: CityAnalysis }> {
  const citySnapshot = await getCitySnapshotBySlug(slug);
  if (!citySnapshot) {
    throw new Error('City not found');
  }
  if (citySnapshot.candidates.length === 0) {
    throw new Error('No city candidates available');
  }

  const sourceDigestById = new Map(
    citySnapshot.sources.map((source) => [
      source.id,
      {
        id: source.id,
        label: source.label,
        title: source.title,
        url: source.url,
        evidenceSnippet: source.evidenceSnippet,
      },
    ])
  );

  const topProjects = fallbackTopProjects(citySnapshot);
  const topCandidates = citySnapshot.rankedProjects.slice(0, 3).map((candidate, index) => ({
    id: candidate.id,
    name: candidate.name,
    rank: index + 1,
    category: candidate.category,
    cityRank: candidate.cityRank,
    platformScore: candidate.platformScore,
    summary: candidate.summary,
    overview: candidate.overview,
    badges: candidate.badges,
    metrics: candidate.metrics,
    sourceIds: candidate.sourceIds,
    sourceDigest: candidate.sourceIds
      .slice(0, 3)
      .map((sourceId) => sourceDigestById.get(sourceId))
      .filter(Boolean),
    trustSignal: candidate.trustSignal,
    whyNotable: candidate.whyNotable,
    canonicalUrl: candidate.canonicalUrl,
  }));

  const question = [
    `请分析 ${citySnapshot.city} 的城市作战室。`,
    '排名顺序已经由 Platform Score 固定。',
    '请只基于提供的城市项目、来源和信号，解释当前 Top 3 为什么分别排在第 1、2、3 名。',
    '回答内容请用中文，但保留下面这些英文前缀，并且每个前缀单独占一行：',
    'CITY_NARRATIVE:',
    'NARRATIVE:',
    'RISK:',
    'OPPORTUNITY:',
    'ACTION:',
    'PROJECT: <projectId> | <reason> | <citationId1,citationId2>',
    `Top 3 project ids: ${topCandidates.map((item) => item.id).join(', ')}`,
    '请把项目原因写得简洁、可比较，并且明确基于评分标准、公开来源和当前城市信号。',
  ].join('\n');

  const payload = await answerCopilotQuestion(question, [], config, citySnapshot.city);
  const parsed = parseCityInsightText(payload.answer.answer);

  return {
    snapshot: {
      ...citySnapshot,
      analysisState: 'ready',
    },
    analysis: {
      city: citySnapshot.city,
      analyzedAt: new Date().toISOString(),
      provider: config.type,
      model: config.model,
      topProjects: topProjects.map((item) => {
        const reason = parsed.projectReasons.get(item.projectId);
        return {
          ...item,
          reason: reason?.reason ?? item.reason,
          citationIds: reason?.citationIds?.length ? reason.citationIds : item.citationIds,
        };
      }),
      scoreRubric: citySnapshot.scoreRubric,
      narrative: parsed.narrative || payload.answer.answer,
      citations: payload.answer.citations,
      cityNarrative: parsed.cityNarrative || parsed.narrative || payload.answer.answer,
      risks: parsed.risks,
      opportunities: parsed.opportunities,
      recommendedActions: parsed.recommendedActions,
    },
  };
}

export async function answerCopilotQuestion(
  message: string,
  history: CopilotMessage[],
  config: ProviderConfig,
  focusCity?: string
): Promise<{ snapshot: HotspotSnapshot; answer: CopilotAnswer }> {
  const snapshot = await getHotspotSnapshot();
  const scopedProjects = focusCity
    ? snapshot.projectLeads.filter((project) => project.city.toLowerCase() === focusCity.toLowerCase())
    : snapshot.projectLeads;
  const scopedSignals = focusCity
    ? snapshot.signals.filter((signal) => signal.city?.toLowerCase() === focusCity.toLowerCase())
    : snapshot.signals;
  const scopedSourceIds = new Set(scopedProjects.flatMap((project) => project.sourceIds));
  const scopedSources = focusCity
    ? snapshot.sources.filter((source) => scopedSourceIds.has(source.id))
    : snapshot.sources;
  const payload = await callStructuredModel<{
    answer: string;
    citations: string[];
    suggestedCities: string[];
    suggestedProjects: string[];
  }>(
    config,
    'You are an inline AI analyst for an OPC city dashboard. Answer in Chinese using only the provided hotspot, project, and signal data. Return strict JSON with keys answer, citations, suggestedCities, suggestedProjects. Do not invent facts.',
    JSON.stringify({
      message,
      history,
      focusCity: focusCity ?? null,
      hotspots: focusCity
        ? snapshot.hotspots.filter((item) => item.city.toLowerCase() === focusCity.toLowerCase()).slice(0, 1)
        : snapshot.hotspots.slice(0, 20),
      projects: scopedProjects.slice(0, 40).map((project) => ({
        id: project.id,
        name: project.name,
        city: project.city,
        category: project.category,
        cityRank: project.cityRank,
        platformScore: project.platformScore,
        summary: project.summary,
        overview: project.overview,
        badges: project.badges,
        metrics: {
          momentumScore: project.metrics.momentumScore,
          reachScore: project.metrics.reachScore,
          qualityScore: project.metrics.qualityScore,
          commercialTrustScore: project.metrics.commercialTrustScore,
          distributionScore: project.metrics.distributionScore,
          executionScore: project.metrics.executionScore,
          ecosystemScore: project.metrics.ecosystemScore,
        },
        sourceIds: project.sourceIds,
      })),
      signals: scopedSignals.slice(0, 20),
      sources: scopedSources.slice(0, 40),
    }),
    {
      type: 'object',
      properties: {
        answer: { type: 'string' },
        citations: { type: 'array', items: { type: 'string' } },
        suggestedCities: { type: 'array', items: { type: 'string' } },
        suggestedProjects: { type: 'array', items: { type: 'string' } },
      },
      required: ['answer', 'citations', 'suggestedCities', 'suggestedProjects'],
      additionalProperties: false,
    }
  );

  return {
    snapshot,
    answer: {
      provider: config.type,
      model: config.model,
      answer: payload.answer,
      citations: payload.citations,
      suggestedCities: payload.suggestedCities,
      suggestedProjects: payload.suggestedProjects,
      analyzedAt: new Date().toISOString(),
    },
  };
}

export async function testProviderConnection(config: ProviderConfig) {
  const payload = await callStructuredModel<{ ok: boolean; message: string }>(
    config,
    'You are validating a provider connection. Return strict JSON with keys ok and message.',
    'Confirm this provider can respond with structured JSON output.',
    {
      type: 'object',
      properties: {
        ok: { type: 'boolean' },
        message: { type: 'string' },
      },
      required: ['ok', 'message'],
      additionalProperties: false,
    }
  );
  return {
    ...payload,
    health: 'healthy' as ProviderHealth,
  };
}

export function getProviderErrorHealth(error: unknown) {
  if (error instanceof ProviderRuntimeError) {
    return error.health;
  }
  return 'schema_invalid' as ProviderHealth;
}
