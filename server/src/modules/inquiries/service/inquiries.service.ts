import { randomUUID } from 'node:crypto';
import { IsNull } from 'typeorm';
import { HttpError } from '../../../common/HttpError';
import { ContentStatus } from '../../../common/crud/ContentStatus';
import { dataSource } from '../../../database/dataSource';
import { User } from '../../auth/entity/User';
import { Technique } from '../../techniques/entity/Technique';
import {
  Inquiry,
  InquiryStatus,
  type InquiryVakChannel,
} from '../entity/Inquiry';

interface RecommendedTechniqueDto {
  id: string;
  title: string;
  slug: string;
}

export interface OwnInquiryDto {
  id: string;
  goal: string;
  vakChannel: InquiryVakChannel;
  status: InquiryStatus;
  reply: string | null;
  answeredAt: Date | null;
  createdAt: Date;
  recommendedTechnique: RecommendedTechniqueDto | null;
}

export interface AdminInquiryDto extends OwnInquiryDto {
  user: { name: string; email: string };
}

function recommendedTechnique(
  technique: Technique | null | undefined,
): RecommendedTechniqueDto | null {
  if (
    !technique ||
    technique.status !== ContentStatus.PUBLISHED ||
    technique.deletedAt !== null
  ) {
    return null;
  }
  return { id: technique.id, title: technique.title, slug: technique.slug };
}

function toOwnDto(inquiry: Inquiry): OwnInquiryDto {
  return {
    id: inquiry.id,
    goal: inquiry.goal,
    vakChannel: inquiry.vakChannel,
    status: inquiry.status,
    reply: inquiry.reply,
    answeredAt: inquiry.answeredAt,
    createdAt: inquiry.createdAt,
    recommendedTechnique: recommendedTechnique(inquiry.recommendedTechnique),
  };
}

export const inquiriesService = {
  async listOwn(userId: string): Promise<OwnInquiryDto[]> {
    const inquiries = await dataSource.getRepository(Inquiry).find({
      where: { userId },
      relations: { recommendedTechnique: true },
      order: { createdAt: 'DESC' },
    });
    return inquiries.map(toOwnDto);
  },

  async create(
    userId: string,
    input: { goal: string; vakChannel: InquiryVakChannel },
  ): Promise<OwnInquiryDto> {
    return dataSource.transaction(async (manager) => {
      const user = await manager.getRepository(User).findOne({
        where: { id: userId, isActive: true },
        select: ['id'],
        lock: { mode: 'pessimistic_write' },
      });
      if (!user) {
        throw new HttpError(401, 'UNAUTHENTICATED', 'Inicia sesión para continuar');
      }

      const inquiries = manager.getRepository(Inquiry);
      if (
        (await inquiries.countBy({ userId, status: InquiryStatus.OPEN })) >= 3
      ) {
        throw new HttpError(
          409,
          'OPEN_INQUIRY_LIMIT',
          'Puedes tener hasta 3 consultas abiertas a la vez',
        );
      }

      const inquiry = inquiries.create({
        id: randomUUID(),
        userId,
        goal: input.goal,
        vakChannel: input.vakChannel,
        status: InquiryStatus.OPEN,
        reply: null,
        recommendedTechniqueId: null,
        answeredAt: null,
      });
      return toOwnDto(await inquiries.save(inquiry));
    });
  },

  async listForAdmin(): Promise<AdminInquiryDto[]> {
    const inquiries = await dataSource.getRepository(Inquiry).find({
      relations: { user: true, recommendedTechnique: true },
      order: { createdAt: 'DESC' },
    });
    return inquiries
      .sort((left, right) => {
        if (left.status === right.status) return 0;
        return left.status === InquiryStatus.OPEN ? -1 : 1;
      })
      .map((inquiry) => ({
        ...toOwnDto(inquiry),
        user: { name: inquiry.user.name, email: inquiry.user.email },
      }));
  },

  async answer(
    inquiryId: string,
    input: { reply: string; recommendedTechniqueId: string | null },
  ): Promise<OwnInquiryDto> {
    return dataSource.transaction(async (manager) => {
      const inquiries = manager.getRepository(Inquiry);
      const inquiry = await inquiries.findOne({
        where: { id: inquiryId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!inquiry) {
        throw new HttpError(404, 'INQUIRY_NOT_FOUND', 'Consulta no encontrada');
      }
      if (inquiry.status !== InquiryStatus.OPEN) {
        throw new HttpError(409, 'INQUIRY_ALREADY_ANSWERED', 'La consulta ya fue respondida');
      }

      let recommendation: Technique | null = null;
      if (input.recommendedTechniqueId) {
        recommendation = await manager.getRepository(Technique).findOne({
          where: {
            id: input.recommendedTechniqueId,
            status: ContentStatus.PUBLISHED,
            deletedAt: IsNull(),
          },
        });
        if (!recommendation) {
          throw new HttpError(
            400,
            'TECHNIQUE_NOT_PUBLISHED',
            'La técnica recomendada debe estar publicada',
          );
        }
      }

      inquiry.reply = input.reply;
      inquiry.recommendedTechniqueId = input.recommendedTechniqueId;
      inquiry.recommendedTechnique = recommendation;
      inquiry.status = InquiryStatus.ANSWERED;
      inquiry.answeredAt = new Date();
      return toOwnDto(await inquiries.save(inquiry));
    });
  },
};
