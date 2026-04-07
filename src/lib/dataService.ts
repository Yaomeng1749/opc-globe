import {
  analyzeCityWithModel,
  answerCopilotQuestion,
  getCitySnapshotBySlug,
  getHotspotSnapshot,
  testProviderConnection,
} from '@/lib/runtime/opcAggregation';

export async function getHotspots(force = false) {
  return getHotspotSnapshot(force);
}

export async function getCitySnapshot(slug: string) {
  return getCitySnapshotBySlug(slug);
}

export async function analyzeCity(slug: string, providerConfig: Parameters<typeof analyzeCityWithModel>[1]) {
  return analyzeCityWithModel(slug, providerConfig);
}

export async function askCopilot(
  message: string,
  history: Parameters<typeof answerCopilotQuestion>[1],
  providerConfig: Parameters<typeof answerCopilotQuestion>[2],
  focusCity?: string
) {
  return answerCopilotQuestion(message, history, providerConfig, focusCity);
}

export async function verifyProvider(providerConfig: Parameters<typeof testProviderConnection>[0]) {
  return testProviderConnection(providerConfig);
}
