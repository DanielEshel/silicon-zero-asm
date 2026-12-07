import type { Topic } from '@/types/curriculum';
import { ENARSI_DOMAIN_1_TOPICS } from './domain-1-layer3';
import { ENARSI_DOMAIN_2_TOPICS } from './domain-2-vpn';
import { ENARSI_DOMAIN_3_TOPICS } from './domain-3-security';
import { ENARSI_DOMAIN_4_TOPICS } from './domain-4-services';

export {
  ENARSI_DOMAIN_1_TOPICS,
  ENARSI_DOMAIN_2_TOPICS,
  ENARSI_DOMAIN_3_TOPICS,
  ENARSI_DOMAIN_4_TOPICS,
};

export const ENARSI_TOPICS: Topic[] = [
  ...ENARSI_DOMAIN_1_TOPICS,
  ...ENARSI_DOMAIN_2_TOPICS,
  ...ENARSI_DOMAIN_3_TOPICS,
  ...ENARSI_DOMAIN_4_TOPICS,
];

export function getEnarsiTopicById(topicId: string): Topic | undefined {
  return ENARSI_TOPICS.find((topic) => topic.id === topicId);
}
