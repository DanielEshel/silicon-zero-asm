import type { Topic } from '@/types/curriculum';
import { adRouteSelectionTopic } from './topics/ad-route-selection';
import { routeMapsPbrTopic } from './topics/route-maps-pbr';
import { loopPreventionTopic } from './topics/loop-prevention';
import { routeRedistributionTopic } from './topics/route-redistribution';
import { routeSummarizationTopic } from './topics/route-summarization';

export const ENARSI_DOMAIN_1A_TOPICS: Topic[] = [
  adRouteSelectionTopic,
  routeMapsPbrTopic,
  loopPreventionTopic,
  routeRedistributionTopic,
  routeSummarizationTopic,
];
