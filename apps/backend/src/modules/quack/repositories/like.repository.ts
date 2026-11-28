import { LikeSummary } from '@/modules/quack/domain/like';
import { Injectable } from '@nestjs/common';

/** Stub: every method is filled in when the feature is built. */
@Injectable()
export class LikeRepository {
  /** True when a like was created, false when this user already had one. */
  add(quackId: string, userId: string): Promise<boolean> {
    void quackId;
    void userId;
    throw new Error('not implemented');
  }

  /** True when a like was removed, false when there was none. */
  remove(quackId: string, userId: string): Promise<boolean> {
    void quackId;
    void userId;
    throw new Error('not implemented');
  }

  getSummary(quackId: string, viewerId: string): Promise<LikeSummary> {
    void quackId;
    void viewerId;
    throw new Error('not implemented');
  }
}
