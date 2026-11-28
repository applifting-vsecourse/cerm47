import { LikeSummary } from '@/modules/quack/domain/like';
import { LikeRepository } from '@/modules/quack/repositories/like.repository';
import { QuackRepository } from '@/modules/quack/repositories/quack.repository';
import { Identity } from '@/shared/auth/domain/identity';
import { Injectable } from '@nestjs/common';

/** Stub: filled in when the feature is built. */
@Injectable()
export class LikesService {
  constructor(
    private readonly quackRepository: QuackRepository,
    private readonly likeRepository: LikeRepository,
  ) {
    void this.quackRepository;
    void this.likeRepository;
  }

  like(user: Identity, quackId: string): Promise<LikeSummary> {
    void user;
    void quackId;
    throw new Error('not implemented');
  }

  unlike(user: Identity, quackId: string): Promise<LikeSummary> {
    void user;
    void quackId;
    throw new Error('not implemented');
  }
}
