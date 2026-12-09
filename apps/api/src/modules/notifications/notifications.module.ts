import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from '../users/entities/user.entity';
import { Notification } from './entities/notification.entity';
import { NotificationEmailService } from './notification-email.service';
import { NotificationsController } from './notifications.controller';
import { NotificationCommitSubscriber } from './notification-commit.subscriber';
import { NotificationStreamService } from './notification-stream.service';
import { NotificationsService } from './notifications.service';

/**
 * Module khác import để tạo thông báo trong transaction của mình (NotificationsService.create), hoặc
 * đóng stream SSE của một người (NotificationStreamService.close).
 */
@Module({
  imports: [TypeOrmModule.forFeature([Notification, User])],
  controllers: [NotificationsController],
  providers: [
    NotificationsService,
    NotificationStreamService,
    NotificationEmailService,
    NotificationCommitSubscriber,
  ],
  exports: [NotificationsService, NotificationStreamService],
})
export class NotificationsModule {}
