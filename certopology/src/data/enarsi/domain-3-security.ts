import type { Topic } from '@/types/curriculum';
import { deviceAccessAaaTopic } from './topics/device-access-aaa';
import { routerSecurityCoppUrpfTopic } from './topics/router-security-copp-urpf';
import { ipv6FirstHopSecurityTopic } from './topics/ipv6-first-hop-security';

export const ENARSI_DOMAIN_3_TOPICS: Topic[] = [
  deviceAccessAaaTopic,
  routerSecurityCoppUrpfTopic,
  ipv6FirstHopSecurityTopic,
];
