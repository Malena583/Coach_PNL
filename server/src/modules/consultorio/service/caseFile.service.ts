import { randomUUID } from 'node:crypto';
import { In } from 'typeorm';
import * as yup from 'yup';
import { dataSource } from '../../../database/dataSource';
import { decryptJson, encryptJson } from '../../../common/encryption/aes256Gcm';
import { HttpError } from '../../../common/HttpError';
import { UserRole } from '../../../common/permissions';
import { User } from '../../auth/entity/User';
import { Technique } from '../../techniques/entity/Technique';
import { CaseFile, CaseFileStatus } from '../entity/CaseFile';
import { CaseFileAudit } from '../entity/CaseFileAudit';
import { CaseFileErasureAudit } from '../entity/CaseFileErasureAudit';
import {
  CaseFileErasureRequest,
  ErasureRequestStatus,
} from '../entity/CaseFileErasureRequest';
import {
  ConsentEventType,
  ConsentRecord,
  ConsentMedium,
} from '../entity/ConsentRecord';
import { ConsultationSession } from '../entity/ConsultationSession';
import { PrivacyPolicy } from '../entity/PrivacyPolicy';
import type {
  AdminCaseFileDto,
  AdminCaseFileSummaryDto,
  AdminErasureRequestDto,
  ClientCaseFileDto,
  ClientErasureRequestDto,
  ConsentEventDto,
  PrivacyPolicyDto,
} from '../dto/caseFile.dto';
import type {
  CaseFileCreateInput,
  CaseFileDemographics,
  CaseFileSection,
  ClientDeclaredUpdate,
  PrivacyPolicyInput,
  SessionInput,
} from '../schema/caseFile.schema';
import { caseFileSubmissionSchema } from '../schema/caseFile.schema';

type ClientPrivateData = {
  demand: Record<string, unknown>;
  history: Record<string, unknown>;
};

type CoachPrivateData = {
  profile: Record<string, unknown>;
  progress: Record<string, unknown>;
  privateCoach: Record<string, unknown>;
};

type SessionContent = {
  topic: string;
  verbalChanges: string;
  nonverbalChanges: string;
  task: string;
  nextPlan: string;
};

const emptyClientData: ClientPrivateData = {
  demand: {
    demand: '',
    presentState: '',
    desiredState: '',
    objective: '',
    checks: {
      positive: false,
      verifiable: false,
      underControl: false,
      ecological: false,
    },
    evidence: '',
  },
  history: {
    context: '',
    previousAttempts: '',
    previousTherapies: '',
    resources: '',
    strengths: '',
  },
};

const emptyCoachData: CoachPrivateData = {
  profile: {
    systems: [],
    metaprograms: '',
    values: '',
    criteria: '',
    limitingBeliefs: '',
    empoweringBeliefs: '',
    logicalLevels: '',
  },
  progress: {
    initial: 0,
    average: null,
    closing: null,
    ecology: '',
    achievements: '',
    learnings: '',
    followUp: '',
  },
  privateCoach: {
    referralSignals: '',
    observations: '',
    supervision: '',
  },
};

function toPolicyDto(policy: PrivacyPolicy): PrivacyPolicyDto {
  return {
    version: policy.version,
    text: policy.text,
    isActive: policy.isActive,
    requiresReconsent: policy.requiresReconsent,
    createdAt: policy.createdAt,
  };
}

function toSummary(caseFile: CaseFile): AdminCaseFileSummaryDto {
  return {
    id: caseFile.id,
    clientUserId: caseFile.clientUserId,
    name: caseFile.name,
    birthDate: caseFile.birthDate,
    contact: caseFile.contact,
    occupation: caseFile.occupation,
    status: caseFile.status,
    archivedAt: caseFile.archivedAt,
    updatedAt: caseFile.updatedAt,
  };
}

function asRecord(value: unknown): Record<string, unknown> {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return Object.fromEntries(Object.entries(value));
  }
  return {};
}

function decryptClientData(value: string): ClientPrivateData {
  return {
    ...emptyClientData,
    ...decryptJson<Partial<ClientPrivateData>>(value),
  };
}

function decryptCoachData(value: string): CoachPrivateData {
  return {
    ...emptyCoachData,
    ...decryptJson<Partial<CoachPrivateData>>(value),
  };
}

function decryptSession(session: ConsultationSession) {
  const content = decryptJson<SessionContent>(session.encryptedContent);
  return {
    id: session.id,
    number: session.number,
    date: session.date,
    ...content,
    techniqueIds: session.techniques.map((technique) => technique.id),
    techniques: session.techniques.map(({ id, title }) => ({ id, title })),
  };
}

export class CaseFileService {
  async activePolicy(): Promise<PrivacyPolicyDto> {
    const policy = await dataSource
      .getRepository(PrivacyPolicy)
      .findOneBy({ isActive: true });
    if (!policy) {
      throw new HttpError(
        404,
        'PRIVACY_POLICY_NOT_CONFIGURED',
        'No hay una política de privacidad activa',
      );
    }
    return toPolicyDto(policy);
  }

  async listPolicies(): Promise<PrivacyPolicyDto[]> {
    const policies = await dataSource.getRepository(PrivacyPolicy).find({
      order: { version: 'DESC' },
    });
    return policies.map(toPolicyDto);
  }

  async publishPolicy(input: PrivacyPolicyInput): Promise<PrivacyPolicyDto> {
    return dataSource.transaction(async (manager) => {
      await manager.query(
        `LOCK TABLE "consultorio_privacy_policies" IN EXCLUSIVE MODE`,
      );
      const policies = manager.getRepository(PrivacyPolicy);
      const current = await policies.findOneBy({ isActive: true });
      if (current) {
        current.isActive = false;
        await policies.save(current);
      }
      const next = policies.create({
        text: input.text,
        requiresReconsent: input.requiresReconsent,
        isActive: true,
      });
      return toPolicyDto(await policies.save(next));
    });
  }

  async updatePolicy(
    _version: number,
    _input: unknown,
  ): Promise<never> {
    throw new HttpError(
      409,
      'PRIVACY_POLICY_IMMUTABLE',
      'Una política publicada no se puede editar; publica una versión nueva',
    );
  }

  async listClients() {
    return dataSource.getRepository(User).find({
      where: { role: UserRole.CLIENT, isActive: true },
      select: ['id', 'name', 'email'],
      order: { name: 'ASC' },
    });
  }

  async list(
    actorUserId: string,
    query: {
      q?: string;
      includeArchived?: boolean;
      page?: number;
      limit?: number;
    },
  ) {
    return dataSource.transaction(async (manager) => {
      const page = query.page ?? 1;
      const limit = query.limit ?? 50;
      const builder = manager
        .getRepository(CaseFile)
        .createQueryBuilder('caseFile')
        .orderBy('caseFile.updatedAt', 'DESC')
        .skip((page - 1) * limit)
        .take(limit);

      if (!query.includeArchived) {
        builder.andWhere('caseFile.status != :archived', {
          archived: CaseFileStatus.ARCHIVED,
        });
      }
      if (query.q) {
        builder.andWhere(
          '(caseFile.name ILIKE :search OR caseFile.contact ILIKE :search)',
          { search: `%${query.q}%` },
        );
      }

      const [caseFiles, total] = await builder.getManyAndCount();
      await this.auditReads(manager, actorUserId, caseFiles);

      return {
        items: caseFiles.map(toSummary),
        meta: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
      };
    });
  }

  async inbox(actorUserId: string) {
    return dataSource.transaction(async (manager) => {
      const caseFiles = await manager.getRepository(CaseFile).find({
        where: { status: CaseFileStatus.SUBMITTED },
        order: { updatedAt: 'ASC' },
      });
      await this.auditReads(manager, actorUserId, caseFiles);
      return caseFiles.map(toSummary);
    });
  }

  async get(actorUserId: string, id: string): Promise<AdminCaseFileDto> {
    return dataSource.transaction(async (manager) => {
      const caseFile = await this.requireCaseFile(manager, id);
      const result = await this.detailInsideTransaction(manager, caseFile);
      await this.audit(manager, id, actorUserId, 'READ', null);
      return result;
    });
  }

  async getMe(actorUserId: string): Promise<ClientCaseFileDto> {
    return dataSource.transaction(async (manager) => {
      const caseFile = await manager.getRepository(CaseFile).findOne({
        where: { clientUserId: actorUserId },
      });
      if (!caseFile) {
        throw new HttpError(404, 'CASEFILE_NOT_FOUND', 'No se encontró tu ficha');
      }
      const result = await this.clientDto(manager, caseFile);
      await this.audit(manager, caseFile.id, actorUserId, 'READ', 'clientData');
      return result;
    });
  }

  async getMyErasureRequest(
    actorUserId: string,
  ): Promise<{ request: ClientErasureRequestDto | null }> {
    const request = await dataSource.getRepository(CaseFileErasureRequest).findOne({
      where: { clientUserId: actorUserId },
      order: { requestedAt: 'DESC' },
    });
    return {
      request: request
        ? {
            status: request.status,
            requestedAt: request.requestedAt,
            resolvedAt: request.resolvedAt,
          }
        : null,
    };
  }

  async requestMyErasure(
    actorUserId: string,
  ): Promise<ClientErasureRequestDto> {
    return dataSource.transaction(async (manager) => {
      const caseFile = await manager.getRepository(CaseFile).findOne({
        where: { clientUserId: actorUserId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!caseFile) {
        throw new HttpError(404, 'CASEFILE_NOT_FOUND', 'No se encontró tu ficha');
      }
      const existing = await manager
        .getRepository(CaseFileErasureRequest)
        .findOneBy({ caseFileId: caseFile.id });
      if (existing) {
        throw new HttpError(
          409,
          'ERASURE_REQUEST_EXISTS',
          'Ya existe una solicitud de supresión para esta ficha',
        );
      }
      const request = manager.getRepository(CaseFileErasureRequest).create({
        id: randomUUID(),
        caseFileId: caseFile.id,
        clientUserId: actorUserId,
        status: ErasureRequestStatus.PENDING,
        resolvedAt: null,
        resolvedByUserId: null,
      });
      const saved = await manager
        .getRepository(CaseFileErasureRequest)
        .save(request);
      return {
        status: saved.status,
        requestedAt: saved.requestedAt,
        resolvedAt: saved.resolvedAt,
      };
    });
  }

  async erasureRequests(
    actorUserId: string,
  ): Promise<AdminErasureRequestDto[]> {
    return dataSource.transaction(async (manager) => {
      const requests = await manager.getRepository(CaseFileErasureRequest).find({
        where: { status: ErasureRequestStatus.PENDING },
        order: { requestedAt: 'ASC' },
      });
      const caseFiles = requests.length
        ? await manager.getRepository(CaseFile).find({
            where: { id: In(requests.map((request) => request.caseFileId)) },
          })
        : [];
      if (caseFiles.length !== requests.length) {
        throw new HttpError(
          409,
          'ERASURE_REQUEST_CASEFILE_MISSING',
          'Una solicitud pendiente no tiene una ficha disponible',
        );
      }
      await this.auditReads(manager, actorUserId, caseFiles);
      const caseFilesById = new Map(
        caseFiles.map((caseFile) => [caseFile.id, caseFile]),
      );
      return requests.map((request) => {
        const caseFile = caseFilesById.get(request.caseFileId);
        if (!caseFile) {
          throw new HttpError(
            409,
            'ERASURE_REQUEST_CASEFILE_MISSING',
            'Una solicitud pendiente no tiene una ficha disponible',
          );
        }
        return {
          caseFileId: request.caseFileId,
          clientUserId: request.clientUserId,
          name: caseFile.name,
          contact: caseFile.contact,
          requestedAt: request.requestedAt,
        };
      });
    });
  }

  async updateMe(
    actorUserId: string,
    input: ClientDeclaredUpdate,
  ): Promise<ClientCaseFileDto> {
    return dataSource.transaction(async (manager) => {
      const repository = manager.getRepository(CaseFile);
      let caseFile = await repository.findOne({
        where: { clientUserId: actorUserId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!caseFile) {
        caseFile = repository.create({
          id: randomUUID(),
          clientUserId: actorUserId,
          status: CaseFileStatus.DRAFT,
          encryptedClientData: encryptJson(emptyClientData),
          encryptedCoachData: encryptJson(emptyCoachData),
        });
      }
      if (caseFile.status === CaseFileStatus.ARCHIVED ||
          caseFile.status === CaseFileStatus.ACTIVE) {
        throw new HttpError(
          409,
          'CASEFILE_NOT_EDITABLE',
          'La ficha no admite cambios del cliente en su estado actual',
        );
      }
      await this.assertNoPendingErasure(manager, actorUserId);

      const { demand, history, ...declaredFields } = input;
      Object.assign(caseFile, declaredFields);
      const clientData = decryptClientData(caseFile.encryptedClientData);
      if (demand) {
        const checks = demand.checks
          ? {
              ...asRecord(clientData.demand.checks),
              ...demand.checks,
            }
          : clientData.demand.checks;
        clientData.demand = { ...clientData.demand, ...demand, checks };
      }
      if (history) {
        clientData.history = { ...clientData.history, ...history };
      }
      caseFile.encryptedClientData = encryptJson(clientData);
      if (caseFile.status === CaseFileStatus.SUBMITTED) {
        caseFile.status = CaseFileStatus.DRAFT;
      }
      await repository.save(caseFile);
      await this.audit(manager, caseFile.id, actorUserId, 'UPDATE', 'clientData');
      return this.clientDto(manager, caseFile);
    });
  }

  async acceptMyConsent(actorUserId: string): Promise<ClientCaseFileDto> {
    return dataSource.transaction(async (manager) => {
      const caseFile = await manager.getRepository(CaseFile).findOne({
        where: { clientUserId: actorUserId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!caseFile) {
        throw new HttpError(404, 'CASEFILE_NOT_FOUND', 'No se encontró tu ficha');
      }
      if (caseFile.status === CaseFileStatus.ARCHIVED) {
        throw new HttpError(409, 'CASEFILE_ARCHIVED', 'La ficha está archivada');
      }
      await this.assertNoPendingErasure(manager, actorUserId);

      const policy = await this.requireActivePolicy(manager);
      const latest = await this.latestConsent(manager, caseFile.id);
      if (
        latest?.eventType === ConsentEventType.ACCEPTED &&
        this.consentIsCurrent(latest, policy)
      ) {
        throw new HttpError(
          409,
          'CONSENT_ALREADY_CURRENT',
          'Ya existe un consentimiento vigente para la política actual',
        );
      }

      await manager.getRepository(ConsentRecord).save(
        manager.getRepository(ConsentRecord).create({
          caseFileId: caseFile.id,
          policyVersion: policy.version,
          eventType: ConsentEventType.ACCEPTED,
          acceptedAt: new Date(),
          medium: ConsentMedium.DIGITAL,
          revokedAt: null,
          revokesConsentRecordId: null,
        }),
      );
      await this.audit(manager, caseFile.id, actorUserId, 'CONSENT', 'consent');
      return this.clientDto(manager, caseFile);
    });
  }

  async submitMyCase(actorUserId: string): Promise<ClientCaseFileDto> {
    return dataSource.transaction(async (manager) => {
      const caseFile = await manager.getRepository(CaseFile).findOne({
        where: { clientUserId: actorUserId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!caseFile) {
        throw new HttpError(404, 'CASEFILE_NOT_FOUND', 'No se encontró tu ficha');
      }
      if (caseFile.status !== CaseFileStatus.DRAFT) {
        throw new HttpError(
          409,
          'CASEFILE_NOT_DRAFT',
          'Solo se pueden enviar fichas en borrador',
        );
      }
      await this.assertNoPendingErasure(manager, actorUserId);
      const policy = await this.requireActivePolicy(manager);
      const latest = await this.latestConsent(manager, caseFile.id);
      if (!latest || latest.eventType !== ConsentEventType.ACCEPTED ||
          !this.consentIsCurrent(latest, policy)) {
        throw new HttpError(
          409,
          'CURRENT_CONSENT_REQUIRED',
          'Acepta la política de privacidad vigente antes de enviar la ficha',
        );
      }

      try {
        await caseFileSubmissionSchema.validate(
          {
            clientUserId: caseFile.clientUserId,
            name: caseFile.name,
            birthDate: caseFile.birthDate,
            contact: caseFile.contact,
            occupation: caseFile.occupation,
            startDate: caseFile.startDate,
            referredBy: caseFile.referredBy,
            guardianName: caseFile.guardianName,
            guardianConsent: caseFile.guardianConsent,
            frequency: caseFile.frequency,
            sessionDuration: caseFile.sessionDuration,
            fee: caseFile.fee,
            currency: caseFile.currency,
          },
          { abortEarly: false, stripUnknown: true },
        );
      } catch (error: unknown) {
        if (error instanceof yup.ValidationError) {
          throw new HttpError(
            422,
            'INCOMPLETE_CASEFILE',
            'Completa los datos obligatorios antes de enviar la ficha',
            error.inner.map(({ path, message }) => ({
              field: path ?? 'body',
              message,
            })),
          );
        }
        throw error;
      }

      caseFile.status = CaseFileStatus.SUBMITTED;
      await manager.getRepository(CaseFile).save(caseFile);
      await this.audit(manager, caseFile.id, actorUserId, 'SUBMIT', 'clientData');
      return this.clientDto(manager, caseFile);
    });
  }

  async revokeMyConsent(actorUserId: string): Promise<ClientCaseFileDto> {
    return dataSource.transaction(async (manager) => {
      const caseFile = await manager.getRepository(CaseFile).findOne({
        where: { clientUserId: actorUserId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!caseFile) {
        throw new HttpError(404, 'CASEFILE_NOT_FOUND', 'No se encontró tu ficha');
      }
      if (caseFile.status === CaseFileStatus.ARCHIVED) {
        throw new HttpError(409, 'CASEFILE_ARCHIVED', 'La ficha está archivada');
      }
      const latest = await this.latestConsent(manager, caseFile.id);
      if (!latest || latest.eventType !== ConsentEventType.ACCEPTED) {
        throw new HttpError(
          409,
          'NO_ACTIVE_CONSENT',
          'No existe un consentimiento vigente para revocar',
        );
      }
      await manager.getRepository(ConsentRecord).save(
        manager.getRepository(ConsentRecord).create({
          caseFileId: caseFile.id,
          policyVersion: latest.policyVersion,
          eventType: ConsentEventType.REVOKED,
          acceptedAt: null,
          medium: null,
          revokedAt: new Date(),
          revokesConsentRecordId: latest.id,
        }),
      );
      caseFile.status = CaseFileStatus.ARCHIVED;
      caseFile.archivedAt = new Date();
      await manager.getRepository(CaseFile).save(caseFile);
      await this.audit(manager, caseFile.id, actorUserId, 'REVOKE', 'consent');
      await this.audit(manager, caseFile.id, actorUserId, 'ARCHIVE', null);
      return this.clientDto(manager, caseFile);
    });
  }

  async create(actorUserId: string, input: CaseFileCreateInput): Promise<AdminCaseFileDto> {
    return dataSource.transaction(async (manager) => {
      const policy = await this.requireActivePolicy(manager);
      if (input.clientUserId) {
        const user = await manager.getRepository(User).findOne({
          where: {
            id: input.clientUserId,
            role: UserRole.CLIENT,
            isActive: true,
          },
          select: ['id'],
        });
        if (!user) {
          throw new HttpError(
            400,
            'INVALID_CASEFILE_USER',
            'La cuenta vinculada debe pertenecer a un CLIENT activo',
          );
        }
        const existing = await manager.getRepository(CaseFile).findOneBy({
          clientUserId: input.clientUserId,
        });
        if (existing) {
          throw new HttpError(
            409,
            'CLIENT_CASEFILE_EXISTS',
            'La cuenta CLIENT ya tiene una ficha vinculada',
          );
        }
      }

      const {
        consentMedium,
        demand,
        history,
        ...demographics
      } = input;
      const clientData: ClientPrivateData = {
        demand: { ...emptyClientData.demand, ...demand },
        history: { ...emptyClientData.history, ...history },
      };
      const caseFile = manager.getRepository(CaseFile).create({
        ...demographics,
        id: randomUUID(),
        status: CaseFileStatus.ACTIVE,
        fee: String(demographics.fee),
        currency: demographics.currency ?? 'ARS',
        encryptedClientData: encryptJson(clientData),
        encryptedCoachData: encryptJson(emptyCoachData),
        archivedAt: null,
      });
      await manager.getRepository(CaseFile).save(caseFile);
      await manager.getRepository(ConsentRecord).save(
        manager.getRepository(ConsentRecord).create({
          caseFileId: caseFile.id,
          policyVersion: policy.version,
          eventType: ConsentEventType.ACCEPTED,
          acceptedAt: new Date(),
          medium: consentMedium,
          revokedAt: null,
          revokesConsentRecordId: null,
        }),
      );
      await this.audit(manager, caseFile.id, actorUserId, 'CREATE', null);
      return this.getInsideTransaction(manager, caseFile.id);
    });
  }

  async updateSection(
    actorUserId: string,
    id: string,
    section: CaseFileSection,
    input: unknown,
  ): Promise<AdminCaseFileDto> {
    return dataSource.transaction(async (manager) => {
      const caseFile = await this.requireCaseFile(manager, id);
      if (caseFile.status === CaseFileStatus.ARCHIVED) {
        throw new HttpError(
          409,
          'CASEFILE_ARCHIVED',
          'No se puede editar una ficha archivada',
        );
      }

      if (section === 'demographics') {
        const values = input as CaseFileDemographics;
        if (values.clientUserId) {
          const user = await manager.getRepository(User).findOne({
            where: {
              id: values.clientUserId,
              role: UserRole.CLIENT,
              isActive: true,
            },
            select: ['id'],
          });
          if (!user) {
            throw new HttpError(
              400,
              'INVALID_CASEFILE_USER',
              'La cuenta vinculada debe pertenecer a un CLIENT activo',
            );
          }
          const linked = await manager.getRepository(CaseFile).findOneBy({
            clientUserId: values.clientUserId,
          });
          if (linked && linked.id !== id) {
            throw new HttpError(
              409,
              'CLIENT_CASEFILE_EXISTS',
              'La cuenta CLIENT ya tiene una ficha vinculada',
            );
          }
        }
        Object.assign(caseFile, {
          ...values,
          fee: String(values.fee),
          currency: values.currency ?? 'ARS',
        });
        await manager.getRepository(CaseFile).save(caseFile);
      } else if (section === 'sessions') {
        await this.saveSessions(manager, caseFile.id, input as SessionInput[]);
        await manager.getRepository(CaseFile).save(caseFile);
      } else if (section === 'demand' || section === 'history') {
        const clientData = decryptClientData(caseFile.encryptedClientData);
        clientData[section] = input as Record<string, unknown>;
        caseFile.encryptedClientData = encryptJson(clientData);
        await manager.getRepository(CaseFile).save(caseFile);
      } else {
        const coachData = decryptCoachData(caseFile.encryptedCoachData);
        coachData[section] = input as Record<string, unknown>;
        caseFile.encryptedCoachData = encryptJson(coachData);
        await manager.getRepository(CaseFile).save(caseFile);
      }

      await this.audit(manager, id, actorUserId, 'UPDATE', section);
      return this.getInsideTransaction(manager, id);
    });
  }

  async archive(actorUserId: string, id: string) {
    return dataSource.transaction(async (manager) => {
      const caseFile = await this.requireCaseFile(manager, id);
      caseFile.status = CaseFileStatus.ARCHIVED;
      caseFile.archivedAt = caseFile.archivedAt ?? new Date();
      await manager.getRepository(CaseFile).save(caseFile);
      await this.audit(manager, id, actorUserId, 'ARCHIVE', null);
      return { id, status: caseFile.status, archivedAt: caseFile.archivedAt };
    });
  }

  async activate(actorUserId: string, id: string): Promise<AdminCaseFileDto> {
    return dataSource.transaction(async (manager) => {
      const caseFile = await this.requireCaseFile(manager, id);
      if (caseFile.status !== CaseFileStatus.SUBMITTED) {
        throw new HttpError(
          409,
          'CASEFILE_NOT_SUBMITTED',
          'Solo se pueden activar fichas enviadas por el cliente',
        );
      }
      caseFile.status = CaseFileStatus.ACTIVE;
      await manager.getRepository(CaseFile).save(caseFile);
      await this.audit(manager, id, actorUserId, 'UPDATE', 'status');
      return this.detailInsideTransaction(manager, caseFile);
    });
  }

  async erase(actorUserId: string, id: string) {
    return dataSource.transaction(async (manager) => {
      const caseFile = await manager.getRepository(CaseFile).findOne({
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!caseFile) {
        throw new HttpError(404, 'CASEFILE_NOT_FOUND', 'No se encontró la ficha');
      }
      const pendingRequest = await manager
        .getRepository(CaseFileErasureRequest)
        .findOneBy({
          caseFileId: id,
          status: ErasureRequestStatus.PENDING,
        });
      if (pendingRequest) {
        await this.markErasureRequestResolved(
          manager,
          pendingRequest,
          actorUserId,
        );
      }
      await this.eraseCaseFileInsideTransaction(manager, actorUserId, caseFile);
      return { deleted: true };
    });
  }

  async resolveErasureRequest(actorUserId: string, id: string) {
    return dataSource.transaction(async (manager) => {
      const caseFile = await manager.getRepository(CaseFile).findOne({
        where: { id },
        lock: { mode: 'pessimistic_write' },
      });
      if (!caseFile) {
        throw new HttpError(404, 'CASEFILE_NOT_FOUND', 'No se encontró la ficha');
      }
      const request = await manager
        .getRepository(CaseFileErasureRequest)
        .findOne({
          where: {
            caseFileId: id,
            status: ErasureRequestStatus.PENDING,
          },
          lock: { mode: 'pessimistic_write' },
        });
      if (!request) {
        throw new HttpError(
          404,
          'ERASURE_REQUEST_NOT_FOUND',
          'No hay una solicitud pendiente para esta ficha',
        );
      }
      const resolvedAt = await this.markErasureRequestResolved(
        manager,
        request,
        actorUserId,
      );
      await this.eraseCaseFileInsideTransaction(manager, actorUserId, caseFile);
      return { status: ErasureRequestStatus.RESOLVED, resolvedAt };
    });
  }

  private async markErasureRequestResolved(
    manager: typeof dataSource.manager,
    request: CaseFileErasureRequest,
    actorUserId: string,
  ): Promise<Date> {
    const resolvedAt = new Date();
    request.status = ErasureRequestStatus.RESOLVED;
    request.resolvedAt = resolvedAt;
    request.resolvedByUserId = actorUserId;
    await manager.getRepository(CaseFileErasureRequest).save(request);
    return resolvedAt;
  }

  private async eraseCaseFileInsideTransaction(
    manager: typeof dataSource.manager,
    actorUserId: string,
    caseFile: CaseFile,
  ): Promise<void> {
    await manager
      .getRepository(CaseFileAudit)
      .delete({ caseFileId: caseFile.id });
    await manager.getRepository(CaseFileErasureAudit).save(
      manager.getRepository(CaseFileErasureAudit).create({
        id: randomUUID(),
        actorUserId,
      }),
    );
    const result = await manager
      .getRepository(CaseFile)
      .delete({ id: caseFile.id });
    if (result.affected !== 1) {
      throw new HttpError(404, 'CASEFILE_NOT_FOUND', 'No se encontró la ficha');
    }
  }

  private async saveSessions(
    manager: typeof dataSource.manager,
    caseFileId: string,
    inputs: SessionInput[],
  ): Promise<void> {
    const repository = manager.getRepository(ConsultationSession);
    const existing = await repository.find({
      where: { caseFileId },
      relations: { techniques: true },
    });
    const existingById = new Map(existing.map((session) => [session.id, session]));
    const inputIds = new Set(
      inputs.filter((session) => session.id).map((session) => session.id),
    );
    if (inputIds.size !== inputs.filter((session) => session.id).length) {
      throw new HttpError(400, 'INVALID_SESSIONS', 'No repitas sesiones');
    }
    const finalNumbers = new Set<number>();
    for (const session of existing) {
      if (!inputIds.has(session.id)) finalNumbers.add(session.number);
    }

    for (const input of inputs) {
      if (input.id && !existingById.has(input.id)) {
        throw new HttpError(
          404,
          'SESSION_NOT_FOUND',
          'La sesión indicada no pertenece a esta ficha',
        );
      }
      if (finalNumbers.has(input.number)) {
        throw new HttpError(
          409,
          'DUPLICATE_SESSION_NUMBER',
          'No repitas números de sesión',
        );
      }
      finalNumbers.add(input.number);

      const techniqueIds = [...new Set(input.techniqueIds)];
      const techniques = techniqueIds.length
        ? await manager.getRepository(Technique).findBy({ id: In(techniqueIds) })
        : [];
      if (techniques.length !== techniqueIds.length) {
        throw new HttpError(
          400,
          'INVALID_SESSION_TECHNIQUE',
          'Una o más técnicas no existen',
        );
      }

      const session = existingById.get(input.id ?? '') ??
        repository.create({ id: randomUUID(), caseFileId });
      const content: SessionContent = {
        topic: input.topic,
        verbalChanges: input.verbalChanges,
        nonverbalChanges: input.nonverbalChanges,
        task: input.task,
        nextPlan: input.nextPlan,
      };
      session.number = input.number;
      session.date = input.date;
      session.encryptedContent = encryptJson(content);
      session.techniques = techniques;
      await repository.save(session);
    }
  }

  private async clientDto(
    manager: typeof dataSource.manager,
    caseFile: CaseFile,
  ): Promise<ClientCaseFileDto> {
    const [clientData, consent] = await Promise.all([
      Promise.resolve(decryptClientData(caseFile.encryptedClientData)),
      this.consentDto(manager, caseFile.id),
    ]);
    return {
      id: caseFile.id,
      status: caseFile.status,
      declared: {
        name: caseFile.name,
        birthDate: caseFile.birthDate,
        contact: caseFile.contact,
        occupation: caseFile.occupation,
        startDate: caseFile.startDate,
        referredBy: caseFile.referredBy,
        guardianName: caseFile.guardianName,
        guardianConsent: caseFile.guardianConsent,
        frequency: caseFile.frequency,
        sessionDuration: caseFile.sessionDuration,
        fee: caseFile.fee,
        currency: caseFile.currency,
        demand: clientData.demand,
        history: clientData.history,
      },
      consent: {
        isCurrent: consent.isCurrent,
        latest: consent.latest,
      },
    };
  }

  private async detailInsideTransaction(
    manager: typeof dataSource.manager,
    caseFile: CaseFile,
  ): Promise<AdminCaseFileDto> {
    const [sessions, clientData, coachData, consent] = await Promise.all([
      manager.getRepository(ConsultationSession).find({
        where: { caseFileId: caseFile.id },
        relations: { techniques: true },
        order: { number: 'ASC' },
      }),
      Promise.resolve(decryptClientData(caseFile.encryptedClientData)),
      Promise.resolve(decryptCoachData(caseFile.encryptedCoachData)),
      this.consentDto(manager, caseFile.id),
    ]);
    return {
      ...toSummary(caseFile),
      startDate: caseFile.startDate,
      referredBy: caseFile.referredBy,
      guardianName: caseFile.guardianName,
      guardianConsent: caseFile.guardianConsent,
      frequency: caseFile.frequency,
      sessionDuration: caseFile.sessionDuration,
      fee: caseFile.fee,
      currency: caseFile.currency,
      demand: clientData.demand,
      history: clientData.history,
      profile: coachData.profile,
      progress: coachData.progress,
      privateCoach: coachData.privateCoach,
      sessions: sessions.map(decryptSession),
      consent,
      referralSignalsPresent: Boolean(
        String(coachData.privateCoach.referralSignals ?? '').trim(),
      ),
    };
  }

  private async consentDto(
    manager: typeof dataSource.manager,
    caseFileId: string,
  ): Promise<AdminCaseFileDto['consent']> {
    const records = await manager.getRepository(ConsentRecord).find({
      where: { caseFileId },
      order: { id: 'DESC' },
    });
    const history: ConsentEventDto[] = [];
    for (const record of records) {
      const policy = await manager.getRepository(PrivacyPolicy).findOneBy({
        version: record.policyVersion,
      });
      history.push({
        eventType: record.eventType,
        policyVersion: record.policyVersion,
        acceptedAt: record.acceptedAt,
        medium: record.medium,
        revokedAt: record.revokedAt,
        policy: policy ? toPolicyDto(policy) : null,
      });
    }
    const activePolicy = await manager.getRepository(PrivacyPolicy).findOneBy({
      isActive: true,
    });
    const latest = history[0] ?? null;
    const isCurrent =
      latest?.eventType === ConsentEventType.ACCEPTED &&
      activePolicy !== null &&
      (latest.policyVersion === activePolicy.version ||
        activePolicy.requiresReconsent === false);
    return { isCurrent, latest, history };
  }

  private async latestConsent(
    manager: typeof dataSource.manager,
    caseFileId: string,
  ): Promise<ConsentRecord | null> {
    return manager.getRepository(ConsentRecord).findOne({
      where: { caseFileId },
      order: { id: 'DESC' },
    });
  }

  private consentIsCurrent(
    consent: ConsentRecord,
    activePolicy: PrivacyPolicy,
  ): boolean {
    return (
      consent.eventType === ConsentEventType.ACCEPTED &&
      (consent.policyVersion === activePolicy.version ||
        activePolicy.requiresReconsent === false)
    );
  }

  private async requireActivePolicy(
    manager: typeof dataSource.manager,
  ): Promise<PrivacyPolicy> {
    const policy = await manager.getRepository(PrivacyPolicy).findOneBy({
      isActive: true,
    });
    if (!policy) {
      throw new HttpError(
        409,
        'PRIVACY_POLICY_NOT_CONFIGURED',
        'Publica una política de privacidad antes de registrar consentimientos',
      );
    }
    return policy;
  }

  private async assertNoPendingErasure(
    manager: typeof dataSource.manager,
    clientUserId: string,
  ): Promise<void> {
    const request = await manager
      .getRepository(CaseFileErasureRequest)
      .findOneBy({
        clientUserId,
        status: ErasureRequestStatus.PENDING,
      });
    if (request) {
      throw new HttpError(
        409,
        'ERASURE_REQUEST_PENDING',
        'La ficha tiene una solicitud de supresión pendiente',
      );
    }
  }

  private async getInsideTransaction(
    manager: typeof dataSource.manager,
    id: string,
  ): Promise<AdminCaseFileDto> {
    const caseFile = await this.requireCaseFile(manager, id);
    return this.detailInsideTransaction(manager, caseFile);
  }

  private async requireCaseFile(
    manager: typeof dataSource.manager,
    id: string,
  ): Promise<CaseFile> {
    const caseFile = await manager.getRepository(CaseFile).findOneBy({ id });
    if (!caseFile) {
      throw new HttpError(404, 'CASEFILE_NOT_FOUND', 'No se encontró la ficha');
    }
    return caseFile;
  }

  private async audit(
    manager: typeof dataSource.manager,
    caseFileId: string,
    actorUserId: string,
    action: CaseFileAudit['action'],
    section: string | null,
  ): Promise<void> {
    await manager.getRepository(CaseFileAudit).save(
      manager.getRepository(CaseFileAudit).create({
        id: randomUUID(),
        caseFileId,
        actorUserId,
        action,
        section,
      }),
    );
  }

  private async auditReads(
    manager: typeof dataSource.manager,
    actorUserId: string,
    caseFiles: CaseFile[],
  ): Promise<void> {
    for (const caseFile of caseFiles) {
      await this.audit(manager, caseFile.id, actorUserId, 'READ', null);
    }
  }
}

export const caseFileService = new CaseFileService();
