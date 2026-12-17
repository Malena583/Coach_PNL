import { randomUUID } from 'node:crypto';
import { dataSource } from '../../../database/dataSource';
import { HttpError } from '../../../common/HttpError';
import { ContentStatus } from '../../../common/crud/ContentStatus';
import { Course } from '../entity/Course';
import { Enrollment, EnrollmentStatus } from '../entity/Enrollment';

type OwnEnrollmentDto = {
  courseId: string;
  title: string;
  slug: string;
  schedule: string;
  status: EnrollmentStatus;
  createdAt: Date;
};

type AdminEnrollmentDto = {
  name: string;
  email: string;
  createdAt: Date;
  status: EnrollmentStatus;
};

const enrollmentRepository = dataSource.getRepository(Enrollment);
const courseRepository = dataSource.getRepository(Course);

export const enrollmentService = {
  async listOwn(userId: string): Promise<OwnEnrollmentDto[]> {
    const records = await enrollmentRepository
      .createQueryBuilder('enrollment')
      .innerJoinAndSelect('enrollment.course', 'course')
      .where('enrollment.userId = :userId', { userId })
      .andWhere('enrollment.status = :status', {
        status: EnrollmentStatus.ACTIVE,
      })
      .andWhere('course.status = :published', {
        published: ContentStatus.PUBLISHED,
      })
      .andWhere('course.deletedAt IS NULL')
      .select([
        'enrollment.courseId',
        'enrollment.status',
        'enrollment.createdAt',
        'course.id',
        'course.title',
        'course.slug',
        'course.schedule',
      ])
      .orderBy('enrollment.createdAt', 'DESC')
      .getMany();

    return records.map((record) => ({
      courseId: record.courseId,
      title: record.course.title,
      slug: record.course.slug,
      schedule: record.course.schedule,
      status: record.status,
      createdAt: record.createdAt,
    }));
  },

  async enroll(userId: string, courseId: string): Promise<OwnEnrollmentDto> {
    const course = await courseRepository.findOneBy({
      id: courseId,
      status: ContentStatus.PUBLISHED,
    });
    if (!course) {
      throw new HttpError(404, 'COURSE_NOT_FOUND', 'Curso no encontrado');
    }

    await enrollmentRepository
      .createQueryBuilder()
      .insert()
      .into(Enrollment)
      .values({
        id: randomUUID(),
        userId,
        courseId,
        status: EnrollmentStatus.ACTIVE,
      })
      .orUpdate(['status'], ['user_id', 'course_id'])
      .execute();

    const record = await enrollmentRepository.findOne({
      where: { userId, courseId },
      relations: { course: true },
    });
    if (!record) {
      throw new Error('Enrollment upsert did not return the saved record');
    }
    return toOwnEnrollmentDto(record);
  },

  async cancel(userId: string, courseId: string): Promise<{ status: EnrollmentStatus }> {
    const result = await enrollmentRepository.update(
      { userId, courseId },
      { status: EnrollmentStatus.CANCELLED },
    );
    if (result.affected !== 1) {
      throw new HttpError(
        404,
        'ENROLLMENT_NOT_FOUND',
        'No encontramos una inscripción activa para este curso',
      );
    }
    return { status: EnrollmentStatus.CANCELLED };
  },

  async listForAdmin(courseId: string): Promise<AdminEnrollmentDto[]> {
    const course = await courseRepository.findOne({
      where: { id: courseId },
      withDeleted: true,
    });
    if (!course) {
      throw new HttpError(404, 'COURSE_NOT_FOUND', 'Curso no encontrado');
    }
    const records = await enrollmentRepository.find({
      where: { courseId },
      relations: { user: true },
      order: { createdAt: 'DESC' },
    });
    return records.map((record) => ({
      name: record.user.name,
      email: record.user.email,
      createdAt: record.createdAt,
      status: record.status,
    }));
  },
};

function toOwnEnrollmentDto(record: Enrollment): OwnEnrollmentDto {
  return {
    courseId: record.courseId,
    title: record.course.title,
    slug: record.course.slug,
    schedule: record.course.schedule,
    status: record.status,
    createdAt: record.createdAt,
  };
}
