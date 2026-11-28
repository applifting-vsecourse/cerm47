import { PrismaService } from '@/core/prisma/prisma.service';
import { LikeSummary, summarizeLikes } from '@/modules/quack/domain/like';
import { Injectable } from '@nestjs/common';

@Injectable()
export class LikeRepository {
  constructor(private readonly prisma: PrismaService) {}

  /** True when a like was created, false when this user already had one. */
  async add(quackId: string, userId: string): Promise<boolean> {
    // ON CONFLICT DO NOTHING on the unique key: of two simultaneous likes
    // exactly one inserts a row, and no error has to be caught.
    const { count } = await this.prisma.quackLike.createMany({
      data: [{ quackId, userId }],
      skipDuplicates: true,
    });
    return count > 0;
  }

  /** True when a like was removed, false when there was none. */
  async remove(quackId: string, userId: string): Promise<boolean> {
    const { count } = await this.prisma.quackLike.deleteMany({
      where: { quackId, userId },
    });
    return count > 0;
  }

  async getSummary(quackId: string, viewerId: string): Promise<LikeSummary> {
    const likes = await this.prisma.quackLike.findMany({
      where: { quackId },
      select: { userId: true },
    });
    return summarizeLikes(
      likes.map((like) => like.userId),
      viewerId,
    );
  }
}
