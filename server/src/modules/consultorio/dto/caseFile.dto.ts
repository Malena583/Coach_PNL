import type { CaseFileStatus } from '../entity/CaseFile';
import type { ConsentEventType, ConsentMedium } from '../entity/ConsentRecord';

export interface PrivacyPolicyDto {
  version: number;
  text: string;
  isActive: boolean;
  requiresReconsent: boolean;
  createdAt: Date;
}

export interface ConsentEventDto {
  eventType: ConsentEventType;
  policyVersion: number;
  acceptedAt: Date | null;
  medium: ConsentMedium | null;
  revokedAt: Date | null;
  policy: PrivacyPolicyDto | null;
}

export interface ClientCaseFileDto {
  id: string;
  status: CaseFileStatus;
  declared: {
    name: string | null;
    birthDate: string | null;
    contact: string | null;
    occupation: string | null;
    startDate: string | null;
    referredBy: string | null;
    guardianName: string | null;
    guardianConsent: boolean | null;
    frequency: string | null;
    sessionDuration: number | null;
    fee: string | null;
    currency: string | null;
    demand: Record<string, unknown>;
    history: Record<string, unknown>;
  };
  consent: {
    isCurrent: boolean;
    latest: ConsentEventDto | null;
  };
}

export interface AdminCaseFileSummaryDto {
  id: string;
  clientUserId: string | null;
  name: string | null;
  birthDate: string | null;
  contact: string | null;
  occupation: string | null;
  status: CaseFileStatus;
  archivedAt: Date | null;
  updatedAt: Date;
}

export interface AdminCaseFileDto extends AdminCaseFileSummaryDto {
  startDate: string | null;
  referredBy: string | null;
  guardianName: string | null;
  guardianConsent: boolean | null;
  frequency: string | null;
  sessionDuration: number | null;
  fee: string | null;
  currency: string | null;
  demand: Record<string, unknown>;
  history: Record<string, unknown>;
  profile: Record<string, unknown>;
  progress: Record<string, unknown>;
  privateCoach: Record<string, unknown>;
  sessions: Array<{
    id: string;
    number: number;
    date: string;
    topic: string;
    verbalChanges: string;
    nonverbalChanges: string;
    task: string;
    nextPlan: string;
    techniqueIds: string[];
    techniques: Array<{ id: string; title: string }>;
  }>;
  consent: {
    isCurrent: boolean;
    latest: ConsentEventDto | null;
    history: ConsentEventDto[];
  };
  referralSignalsPresent: boolean;
}

export interface ClientErasureRequestDto {
  status: 'PENDING' | 'RESOLVED';
  requestedAt: Date;
  resolvedAt: Date | null;
}

export interface AdminErasureRequestDto {
  caseFileId: string;
  clientUserId: string | null;
  name: string | null;
  contact: string | null;
  requestedAt: Date;
}
