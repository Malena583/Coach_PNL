import { randomUUID } from 'node:crypto';
import { dataSource } from '../../../database/dataSource';
import { HttpError } from '../../../common/HttpError';
import { ContentStatus } from '../../../common/crud/ContentStatus';
import { Game } from '../entity/Game';
import { GameProgress } from '../entity/GameProgress';

export interface GameProgressDto {
  gameId: string;
  timesCompleted: number;
  lastCompletedAt: Date | null;
  notes: string | null;
}

interface GameProgressRow {
  gameId: string;
  timesCompleted: number;
  lastCompletedAt: Date | null;
  notes: string | null;
}

function toDto(progress: GameProgress | GameProgressRow): GameProgressDto {
  return {
    gameId: progress.gameId,
    timesCompleted: progress.timesCompleted,
    lastCompletedAt: progress.lastCompletedAt,
    notes: progress.notes,
  };
}

class GameProgressService {
  async listOwn(userId: string): Promise<GameProgressDto[]> {
    const progress = await dataSource
      .getRepository(GameProgress)
      .createQueryBuilder('progress')
      .innerJoin('progress.game', 'game')
      .where('progress.userId = :userId', { userId })
      .andWhere('game.status = :status', { status: ContentStatus.PUBLISHED })
      .andWhere('game.deletedAt IS NULL')
      .orderBy('progress.updatedAt', 'DESC')
      .getMany();
    return progress.map(toDto);
  }

  async getOwn(userId: string, gameId: string): Promise<GameProgressDto | null> {
    await this.requirePublishedGame(gameId);
    const progress = await dataSource
      .getRepository(GameProgress)
      .findOneBy({ userId, gameId });
    return progress ? toDto(progress) : null;
  }

  async saveNotes(
    userId: string,
    gameId: string,
    notes: string,
  ): Promise<GameProgressDto> {
    await this.requirePublishedGame(gameId);
    const rows = await dataSource.query<GameProgressRow[]>(
      `
        INSERT INTO "game_progresses"
          ("id", "user_id", "game_id", "times_completed", "notes")
        VALUES ($1, $2, $3, 0, NULLIF($4, ''))
        ON CONFLICT ("user_id", "game_id")
        DO UPDATE SET
          "notes" = EXCLUDED."notes",
          "updated_at" = now()
        RETURNING
          "game_id" AS "gameId",
          "times_completed" AS "timesCompleted",
          "last_completed_at" AS "lastCompletedAt",
          "notes"
      `,
      [randomUUID(), userId, gameId, notes],
    );
    return toDto(rows[0]);
  }

  async complete(
    userId: string,
    gameId: string,
    runId: string,
  ): Promise<GameProgressDto> {
    await this.requirePublishedGame(gameId);
    const rows = await dataSource.query<GameProgressRow[]>(
      `
        INSERT INTO "game_progresses"
          ("id", "user_id", "game_id", "times_completed", "last_completed_at", "last_run_id")
        VALUES ($1, $2, $3, 1, now(), $4)
        ON CONFLICT ("user_id", "game_id")
        DO UPDATE SET
          "times_completed" = "game_progresses"."times_completed" + 1,
          "last_completed_at" = now(),
          "last_run_id" = EXCLUDED."last_run_id",
          "updated_at" = now()
        WHERE "game_progresses"."last_run_id" IS DISTINCT FROM EXCLUDED."last_run_id"
        RETURNING
          "game_id" AS "gameId",
          "times_completed" AS "timesCompleted",
          "last_completed_at" AS "lastCompletedAt",
          "notes"
      `,
      [randomUUID(), userId, gameId, runId],
    );

    if (rows[0]) return toDto(rows[0]);

    const existing = await dataSource
      .getRepository(GameProgress)
      .findOneBy({ userId, gameId });
    if (!existing) {
      throw new HttpError(
        404,
        'GAME_PROGRESS_NOT_FOUND',
        'No se encontró el progreso del juego',
      );
    }
    return toDto(existing);
  }

  async deleteOwn(userId: string, gameId: string): Promise<{ deleted: boolean }> {
    await this.requirePublishedGame(gameId);
    const result = await dataSource
      .getRepository(GameProgress)
      .delete({ userId, gameId });
    return { deleted: (result.affected ?? 0) > 0 };
  }

  private async requirePublishedGame(gameId: string): Promise<void> {
    const game = await dataSource.getRepository(Game).findOne({
      where: { id: gameId, status: ContentStatus.PUBLISHED },
      select: ['id'],
    });
    if (!game) {
      throw new HttpError(
        404,
        'GAME_NOT_FOUND',
        'No se encontró un juego publicado',
      );
    }
  }
}

export const gameProgressService = new GameProgressService();
