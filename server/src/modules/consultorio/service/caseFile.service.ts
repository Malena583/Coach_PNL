import { randomUUID } from 'node:crypto';
import { In } from 'typeorm';
import { dataSource } from '../../../database/dataSource';
import { encryptJson, decryptJson } from '../../../common/encryption/aes256Gcm';
import { HttpError } from '../../../common/HttpError';
import { UserRole } from '../../../common/permissions';
import { User } from '../../auth/entity/User';
import { Technique } from '../../techniques/entity/Technique';
import { CaseFile, CaseFileStatus } from '../entity/CaseFile';
import { CaseFileAudit } from '../entity/CaseFileAudit';
import { ConsultationSession } from '../entity/ConsultationSession';
import type {
  CaseFileDemographics,
  CaseFileSection,
  SessionInput,
} from '../schema/caseFile.schema';

type PrivateSections = {
  demand: Record<string, unknown>;
  history: Record<string, unknown>;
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

type SessionRecord = {
  id: string;
  number: number;
  date: string;
  techniqueIds: string[];
  techniques: Array<{ id: string; title: string }>;
} & SessionContent;

const emptyPrivateSections: PrivateSections = {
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

function toSummary(caseFile: CaseFile) {
  return {
    id: caseFile.id,
    userId: caseFile.userId,
    name: caseFile.name,
    birthDate: caseFile.birthDate,
    contact: caseFile.contact,
    occupation: caseFile.occupation,
    status: caseFile.status,
    archivedAt: caseFile.archivedAt,
    updatedAt: caseFile.updatedAt,
  };
}

function decryptSession(session: ConsultationSession): SessionRecord {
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
        builder.andWhere('caseFile.archivedAt IS NULL');
      }
      if (query.q) {
        builder.andWhere(
          '(caseFile.name ILIKE :search OR caseFile.contact ILIKE :search)',
          { search: `%${query.q}%` },
        );
      }

      const [caseFiles, total] = await builder.getManyAndCount();
      await manager.save(
        CaseFileAudit,
        caseFiles.map((caseFile) =>
          manager.create(CaseFileAudit, {
            id: randomUUID(),
            caseFileId: caseFile.id,
            actorUserId,
            action: 'READ',
            section: null,
          }),
        ),
      );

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

  async get(actorUserId: string, id: string) {
    return dataSource.transaction(async (manager) => {
      const caseFile = await manager.getRepository(CaseFile).findOne({
        where: { id },
      });
      if (!caseFile) {
        throw new HttpError(404, 'CASEFILE_NOT_FOUND', 'No se encontró la ficha');
      }

      const sessions = await manager.getRepository(ConsultationSession).find({
        where: { caseFileId: id },
        relations: { techniques: true },
        order: { number: 'ASC' },
      });
      const sections = decryptJson<PrivateSections>(caseFile.encryptedSections);
      const referralSignalsPresent = Boolean(
        String(sections.privateCoach.referralSignals ?? '').trim(),
      );
      await manager.save(
        CaseFileAudit,
        manager.create(CaseFileAudit, {
          id: randomUUID(),
          caseFileId: id,
          actorUserId,
          action: 'READ',
          section: null,
        }),
      );

      return {
        ...toSummary(caseFile),
        startDate: caseFile.startDate,
        referredBy: caseFile.referredBy,
        consentAcceptedAt: caseFile.consentAcceptedAt,
        guardianName: caseFile.guardianName,
        guardianConsent: caseFile.guardianConsent,
        frequency: caseFile.frequency,
        sessionDuration: caseFile.sessionDuration,
        fee: caseFile.fee,
        currency: caseFile.currency,
        demand: sections.demand,
        history: sections.history,
        profile: sections.profile,
        progress: sections.progress,
        privateCoach: sections.privateCoach,
        sessions: sessions.map(decryptSession),
        referralSignalsPresent,
      };
    });
  }

  async create(actorUserId: string, input: CaseFileDemographics) {
    if (input.userId) {
      const user = await dataSource.getRepository(User).findOne({
        where: { id: input.userId, role: UserRole.CLIENT, isActive: true },
        select: ['id'],
      });
      if (!user) {
        throw new HttpError(
          400,
          'INVALID_CASEFILE_USER',
          'La cuenta vinculada debe pertenecer a un CLIENT activo',
        );
      }
    }

    return dataSource.transaction(async (manager) => {
      const caseFile = manager.create(CaseFile, {
        ...input,
        fee: String(input.fee),
        id: randomUUID(),
        encryptedSections: encryptJson(emptyPrivateSections),
        archivedAt: null,
      });
      await manager.save(CaseFile, caseFile);
      await manager.save(
        CaseFileAudit,
        manager.create(CaseFileAudit, {
          id: randomUUID(),
          caseFileId: caseFile.id,
          actorUserId,
          action: 'CREATE',
          section: null,
        }),
      );
      return this.getInsideTransaction(manager, caseFile.id);
    });
  }

  async updateSection(
    actorUserId: string,
    id: string,
    section: CaseFileSection,
    input: unknown,
  ) {
    return dataSource.transaction(async (manager) => {
      const caseFile = await manager.getRepository(CaseFile).findOne({
        where: { id },
      });
      if (!caseFile) {
        throw new HttpError(404, 'CASEFILE_NOT_FOUND', 'No se encontró la ficha');
      }
      if (caseFile.archivedAt) {
        throw new HttpError(
          409,
          'CASEFILE_ARCHIVED',
          'No se puede editar una ficha archivada',
        );
      }

      if (section === 'demographics') {
        const values = input as CaseFileDemographics;
        if (values.userId) {
          const user = await manager.getRepository(User).findOne({
            where: { id: values.userId, role: UserRole.CLIENT, isActive: true },
            select: ['id'],
          });
          if (!user) {
            throw new HttpError(
              400,
              'INVALID_CASEFILE_USER',
              'La cuenta vinculada debe pertenecer a un CLIENT activo',
            );
          }
        }
        Object.assign(caseFile, { ...values, fee: String(values.fee) });
        await manager.save(CaseFile, caseFile);
      } else if (section === 'sessions') {
        await this.saveSessions(manager, caseFile.id, input as SessionInput[]);
        await manager.save(CaseFile, caseFile);
      } else {
        const sections = decryptJson<PrivateSections>(caseFile.encryptedSections);
        sections[section] = input as Record<string, unknown>;
        caseFile.encryptedSections = encryptJson(sections);
        await manager.save(CaseFile, caseFile);
      }

      await manager.save(
        CaseFileAudit,
        manager.create(CaseFileAudit, {
          id: randomUUID(),
          caseFileId: caseFile.id,
          actorUserId,
          action: 'UPDATE',
          section,
        }),
      );
      return this.getInsideTransaction(manager, caseFile.id);
    });
  }

  async archive(actorUserId: string, id: string) {
    return dataSource.transaction(async (manager) => {
      const caseFile = await manager.getRepository(CaseFile).findOne({
        where: { id },
      });
      if (!caseFile) {
        throw new HttpError(404, 'CASEFILE_NOT_FOUND', 'No se encontró la ficha');
      }
      if (!caseFile.archivedAt) {
        caseFile.archivedAt = new Date();
        caseFile.status = CaseFileStatus.CLOSED;
        await manager.save(CaseFile, caseFile);
      }
      await manager.save(
        CaseFileAudit,
        manager.create(CaseFileAudit, {
          id: randomUUID(),
          caseFileId: id,
          actorUserId,
          action: 'ARCHIVE',
          section: null,
        }),
      );
      return { id, archivedAt: caseFile.archivedAt };
    });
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
        throw new HttpError(409, 'DUPLICATE_SESSION_NUMBER', 'No repitas números de sesión');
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

  private async getInsideTransaction(
    manager: typeof dataSource.manager,
    id: string,
  ) {
    const caseFile = await manager.getRepository(CaseFile).findOne({
      where: { id },
    });
    if (!caseFile) {
      throw new HttpError(404, 'CASEFILE_NOT_FOUND', 'No se encontró la ficha');
    }
    const sessions = await manager.getRepository(ConsultationSession).find({
      where: { caseFileId: id },
      relations: { techniques: true },
      order: { number: 'ASC' },
    });
    const sections = decryptJson<PrivateSections>(caseFile.encryptedSections);
    return {
      ...toSummary(caseFile),
      startDate: caseFile.startDate,
      referredBy: caseFile.referredBy,
      consentAcceptedAt: caseFile.consentAcceptedAt,
      guardianName: caseFile.guardianName,
      guardianConsent: caseFile.guardianConsent,
      frequency: caseFile.frequency,
      sessionDuration: caseFile.sessionDuration,
      fee: caseFile.fee,
      currency: caseFile.currency,
      demand: sections.demand,
      history: sections.history,
      profile: sections.profile,
      progress: sections.progress,
      privateCoach: sections.privateCoach,
      sessions: sessions.map(decryptSession),
      referralSignalsPresent: Boolean(
        String(sections.privateCoach.referralSignals ?? '').trim(),
      ),
    };
  }
}

export const caseFileService = new CaseFileService();
