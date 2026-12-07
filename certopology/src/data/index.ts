import type { Topic } from '@/types/curriculum';
import { ENARSI_TOPICS, getEnarsiTopicById } from './enarsi';

export { CERTIFICATIONS, getCertificationById } from './certifications';
export { ENCOR_PREVIEW_DOMAINS, ENCOR_CERTIFICATION } from './encor/blueprint';
export { ENARSI_TOPICS, getEnarsiTopicById } from './enarsi';
export { ENARSI_QUESTIONS, getQuestionsByTopicId } from './enarsi/questions';

export function getTopicsForCert(certId: string): Topic[] {
  if (certId === 'ccnp-enarsi') {
    return ENARSI_TOPICS;
  }
  return [];
}

export function getTopicById(certId: string, topicId: string): Topic | undefined {
  if (certId === 'ccnp-enarsi') {
    return getEnarsiTopicById(topicId);
  }
  return undefined;
}

export function getRelatedTopics(certId: string, topicId: string): Topic[] {
  const topic = getTopicById(certId, topicId);
  if (!topic) {
    return [];
  }

  const candidateIds = new Set<string>([
    ...topic.relatedTopicIds,
    ...topic.prerequisites,
  ]);
  candidateIds.delete(topicId);

  const topics = getTopicsForCert(certId);
  const topicById = new Map(topics.map((t) => [t.id, t]));
  const result: Topic[] = [];

  for (const id of candidateIds) {
    const match = topicById.get(id);
    if (match) {
      result.push(match);
    }
  }

  return result;
}
