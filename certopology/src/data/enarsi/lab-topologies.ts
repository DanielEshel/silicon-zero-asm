import type { LabTopologyPlan } from '@/types/lab';
import { ENARSI_LAB_TOPOLOGIES_D1 } from './lab-topologies-d1';
import { ENARSI_LAB_TOPOLOGIES_D2_D4 } from './lab-topologies-d2-d4';

export const ENARSI_LAB_TOPOLOGY_PLANS: Record<string, LabTopologyPlan> = {
  ...ENARSI_LAB_TOPOLOGIES_D1,
  ...ENARSI_LAB_TOPOLOGIES_D2_D4,
};

export function getLabTopologyPlan(topicId: string): LabTopologyPlan {
  return (
    ENARSI_LAB_TOPOLOGY_PLANS[topicId] ??
    ENARSI_LAB_TOPOLOGIES_D1['ospf-advanced'] ??
    ENARSI_LAB_TOPOLOGIES_D2_D4['mpls-operations']
  );
}
