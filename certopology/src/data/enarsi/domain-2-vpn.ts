import type { Topic } from '@/types/curriculum';
import { mplsOperationsTopic } from './topics/mpls-operations';
import { mplsL3vpnTopic } from './topics/mpls-l3vpn';
import { dmvpnArchitectureTopic } from './topics/dmvpn-architecture';

export const ENARSI_DOMAIN_2_TOPICS: Topic[] = [
  mplsOperationsTopic,
  mplsL3vpnTopic,
  dmvpnArchitectureTopic,
];
