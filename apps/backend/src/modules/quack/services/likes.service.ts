import { LikeSummary } from '@/modules/quack/domain/like';
import { LikeRepository } from '@/modules/quack/repositories/like.repository';
import { QuackRepository } from '@/modules/quack/repositories/quack.repository';
import { Identity } from '@/shared/auth/domain/identity';
import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

@Injectable()
export class LikesService {
  constructor(
    private readonly quackRepository: QuackRepository,
    private readonly likeRepository: LikeRepository,
  ) {}

  async like(user: Identity, quackId: string): Promise<LikeSummary> {
    await this.assertLikable(quackId);
    if (!(await this.likeRepository.add(quackId, user.id))) {
      throw new ConflictException('You already liked this quack');
    }
    return this.likeRepository.getSummary(quackId, user.id);
  }

  async unlike(user: Identity, quackId: string): Promise<LikeSummary> {
    await this.assertLikable(quackId);
    if (!(await this.likeRepository.remove(quackId, user.id))) {
      throw new NotFoundException('You have not liked this quack');
    }
    return this.likeRepository.getSummary(quackId, user.id);
  }

  private async assertLikable(quackId: string): Promise<void> {
    const quack = await this.quackRepository.getQuackById(quackId);
    if (!quack) throw new NotFoundException('Quack not found');
    if (quack.isDeleted) throw new ConflictException('This quack was deleted');
  }
}
