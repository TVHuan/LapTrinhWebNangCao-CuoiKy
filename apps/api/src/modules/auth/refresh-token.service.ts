import { Inject, Injectable, Logger } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { ErrorCode } from '@ltwnc/shared';
import { randomUUID } from 'node:crypto';
import { DataSource, EntityManager, LessThan, Repository } from 'typeorm';
import { AppException } from '../../common/exceptions/app.exception';
import { jwtConfig } from '../../config/jwt.config';
import { RefreshToken } from './entities/refresh-token.entity';
import { User } from '../users/entities/user.entity';
import { decideRefresh, generateRefreshToken, hashRefreshToken } from './refresh-token.policy';

/** Thông tin thiết bị gửi kèm, chỉ để tra cứu phiên đăng nhập. */
export interface ClientInfo {
  userAgent: string | null;
  ip: string | null;
}

export interface IssuedRefreshToken {
  id: string;
  userId: string;
  refreshToken: string;
  refreshTokenExpiresAt: Date;
}

type RotateResult =
  { ok: true; issued: IssuedRefreshToken } | { ok: false; code: ErrorCode; userId?: string };

@Injectable()
export class RefreshTokenService {
  private readonly logger = new Logger(RefreshTokenService.name);

  constructor(
    @InjectRepository(RefreshToken) private readonly tokens: Repository<RefreshToken>,
    @InjectDataSource() private readonly dataSource: DataSource,
    @Inject(jwtConfig.KEY) private readonly config: ConfigType<typeof jwtConfig>,
  ) {}

  /** Cấp refresh token cho phiên đăng nhập mới (family mới). */
  issueForNewSession(userId: string, client: ClientInfo): Promise<IssuedRefreshToken> {
    return this.issue(this.tokens.manager, userId, randomUUID(), client);
  }

  /**
   * Đổi refresh token lấy token mới (xoay vòng). Khóa dòng token trong transaction nên hai request
   * đổi cùng một token chạy lần lượt: request sau rơi vào nhánh ân hạn thay vì bị coi là dùng lại.
   * Không ném lỗi trong transaction, vì lệnh thu hồi family khi phát hiện dùng lại phải được commit.
   */
  async rotate(token: string, client: ClientInfo): Promise<IssuedRefreshToken> {
    const result = await this.dataSource.transaction(async (manager): Promise<RotateResult> => {
      const owner = await manager.findOneBy(RefreshToken, { tokenHash: hashRefreshToken(token) });
      if (!owner) return { ok: false, code: ErrorCode.AUTH_REFRESH_INVALID };
      // Serialize refresh and revocation for this user before locking token rows.
      await this.lockUser(manager, owner.userId);
      const now = new Date();
      const current = await manager.findOne(RefreshToken, {
        where: { tokenHash: hashRefreshToken(token) },
        lock: { mode: 'pessimistic_write' },
      });
      const decision = decideRefresh(current, now, this.config.refreshGraceSeconds);

      if (!current || decision === 'invalid') {
        return { ok: false, code: ErrorCode.AUTH_REFRESH_INVALID };
      }
      if (decision === 'reuse') {
        await this.revokeFamilyWith(manager, current.familyId, now);
        return { ok: false, code: ErrorCode.AUTH_REFRESH_REUSED, userId: current.userId };
      }

      const issued = await this.issue(manager, current.userId, current.familyId, client);
      if (decision === 'rotate') {
        await manager.update(RefreshToken, current.id, { revokedAt: now, replacedById: issued.id });
      }
      return { ok: true, issued };
    });

    if (result.ok) return result.issued;
    if (result.code === ErrorCode.AUTH_REFRESH_REUSED) {
      this.logger.warn(`Refresh token bị dùng lại, đã thu hồi cả phiên của user ${result.userId}`);
    }
    throw new AppException(result.code);
  }

  /** Đăng xuất phiên hiện tại: thu hồi cả family của token, chỉ khi token thuộc user này. */
  async revokeSession(token: string, userId: string): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      await this.lockUser(manager, userId);
      const current = await manager.findOneBy(RefreshToken, {
        tokenHash: hashRefreshToken(token),
        userId,
      });
      if (current) await this.revokeFamilyWith(manager, current.familyId, new Date());
    });
  }

  /** Đăng xuất mọi thiết bị; cũng dùng khi đổi mật khẩu hoặc bị admin khóa. */
  async revokeAllForUser(userId: string, manager?: EntityManager): Promise<void> {
    const revoke = async (transaction: EntityManager) => {
      await this.lockUser(transaction, userId);
      // Clear rotation markers on ancestors too: they must no longer qualify for grace.
      await transaction.update(
        RefreshToken,
        { userId },
        {
          revokedAt: new Date(),
          replacedById: null,
        },
      );
    };
    if (manager) await revoke(manager);
    else await this.dataSource.transaction(revoke);
  }

  /** Xóa token đã hết hạn quá `olderThanSeconds`; cron chạy hằng ngày. Trả số dòng đã xóa. */
  async deleteExpired(olderThanSeconds: number): Promise<number> {
    const cutoff = new Date(Date.now() - olderThanSeconds * 1000);
    const result = await this.tokens.delete({ expiresAt: LessThan(cutoff) });
    return result.affected ?? 0;
  }

  private async issue(
    manager: EntityManager,
    userId: string,
    familyId: string,
    client: ClientInfo,
  ): Promise<IssuedRefreshToken> {
    const id = randomUUID();
    const refreshToken = generateRefreshToken();
    const expiresAt = new Date(Date.now() + this.config.refreshTtlSeconds * 1000);
    await manager.insert(RefreshToken, {
      id,
      userId,
      familyId,
      tokenHash: hashRefreshToken(refreshToken),
      expiresAt,
      userAgent: client.userAgent?.slice(0, 512) ?? null,
      ip: client.ip?.slice(0, 64) ?? null,
    });
    return { id, userId, refreshToken, refreshTokenExpiresAt: expiresAt };
  }

  private async revokeFamilyWith(
    manager: EntityManager,
    familyId: string,
    now: Date,
  ): Promise<void> {
    await manager.update(RefreshToken, { familyId }, { revokedAt: now, replacedById: null });
  }

  private async lockUser(manager: EntityManager, userId: string): Promise<void> {
    await manager.findOne(User, {
      where: { id: userId },
      select: { id: true },
      lock: { mode: 'pessimistic_write' },
    });
  }
}
