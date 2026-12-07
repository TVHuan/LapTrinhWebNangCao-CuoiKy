import type { UnreadCount } from '@ltwnc/shared';
import { IsNull, type Repository } from 'typeorm';
import type { Notification } from './entities/notification.entity';

/** Both reads have matching indexes; do not aggregate all historical payload rows every poll. */
export async function notificationState(
  repository: Repository<Notification>,
  userId: string,
): Promise<UnreadCount> {
  const [count, latest] = await Promise.all([
    repository.countBy({ userId, readAt: IsNull() }),
    repository
      .createQueryBuilder('notification')
      .select("notification.updated_at::text || ':' || notification.id::text", 'revision')
      .where('notification.userId = :userId', { userId })
      .orderBy('notification.updatedAt', 'DESC')
      .addOrderBy('notification.id', 'DESC')
      .limit(1)
      .getRawOne<{ revision: string }>(),
  ]);
  return { count, revision: latest?.revision ?? '' };
}
