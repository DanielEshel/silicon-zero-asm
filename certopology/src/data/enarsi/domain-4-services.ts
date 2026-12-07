import type { Topic } from '@/types/curriculum';
import { deviceManagementTopic } from './topics/device-management';
import { dhcpIpv4Ipv6Topic } from './topics/dhcp-ipv4-ipv6';
import { networkAssuranceTroubleshootingTopic } from './topics/network-assurance-troubleshooting';

export const ENARSI_DOMAIN_4_TOPICS: Topic[] = [
  deviceManagementTopic,
  dhcpIpv4Ipv6Topic,
  networkAssuranceTroubleshootingTopic,
];
