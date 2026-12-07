import type { LabIntegrationModule } from '@/types/lab';
import { ENARSI_LAB_INTEGRATIONS_D1 } from './lab-integrations-d1';
import { ENARSI_LAB_INTEGRATIONS_D2_D4 } from './lab-integrations-d2-d4';

export const ENARSI_LAB_INTEGRATIONS: LabIntegrationModule[] = [
  ...ENARSI_LAB_INTEGRATIONS_D1,
  ...ENARSI_LAB_INTEGRATIONS_D2_D4,
];
