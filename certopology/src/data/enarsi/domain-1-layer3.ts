import type { Topic } from '@/types/curriculum';
import { ENARSI_DOMAIN_1A_TOPICS } from './domain-1a-routing';
import { ENARSI_DOMAIN_1B_TOPICS } from './domain-1b-protocols';

export { ENARSI_DOMAIN_1A_TOPICS, ENARSI_DOMAIN_1B_TOPICS };

export const ENARSI_DOMAIN_1_TOPICS: Topic[] = [
  ...ENARSI_DOMAIN_1A_TOPICS,
  ...ENARSI_DOMAIN_1B_TOPICS,
];
