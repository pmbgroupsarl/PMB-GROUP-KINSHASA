export type StreamStatus = 'live' | 'scheduled' | 'replay' | 'offline';

export interface M3uStreamItem {
  id: string;
  branchId: 'pmb-event';
  title: string;
  group?: string;
  logoUrl?: string;
  url: string;
  status: StreamStatus;
  order: number;
  createdAt: string;
  updatedAt?: string;
  isActive: boolean;
}

export const M3U_STATUS_LABELS: Record<StreamStatus, string> = {
  live: 'En direct',
  scheduled: 'Programmé',
  replay: 'Replay',
  offline: 'Hors ligne',
};
