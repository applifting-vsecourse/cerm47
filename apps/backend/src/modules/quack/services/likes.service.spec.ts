// Rules R5 to R9 of cases.md. Repositories are mocked.
import { Quack } from '@/modules/quack/domain/quack';
import { LikeRepository } from '@/modules/quack/repositories/like.repository';
import { QuackRepository } from '@/modules/quack/repositories/quack.repository';
import { Identity } from '@/shared/auth/domain/identity';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { mock } from 'jest-mock-extended';
import { LikesService } from './likes.service';

const aQuack = (overrides: Partial<Quack> = {}): Quack => ({
  id: 'q1',
  text: 'quack quack',
  mood: null,
  userId: 'author',
  createdAt: new Date('2026-01-01T12:00:00Z'),
  updatedAt: new Date('2026-01-01T12:00:00Z'),
  user: { id: 'author', name: 'Duck', username: 'Duck' },
  isDeleted: false,
  replyCount: 0,
  ...overrides,
});

const setup = (
  quack: Quack | null,
): {
  likes: ReturnType<typeof mock<LikeRepository>>;
  service: LikesService;
} => {
  const quacks = mock<QuackRepository>();
  quacks.getQuackById.mockResolvedValue(quack);
  const likes = mock<LikeRepository>();
  return { likes, service: new LikesService(quacks, likes) };
};

describe('LikesService', () => {
  const me = { id: 'me' } as Identity;

  it('R5: authors can like their own quack', async () => {
    const { service, likes } = setup(aQuack({ userId: 'me' }));
    likes.add.mockResolvedValue(true);
    likes.getSummary.mockResolvedValue({ likeCount: 1, isLikedByMe: true });

    await expect(service.like(me, 'q1')).resolves.toEqual({
      likeCount: 1,
      isLikedByMe: true,
    });
    expect(likes.add).toHaveBeenCalledWith('q1', 'me');
  });

  it('R6: one like per person', async () => {
    const { service, likes } = setup(aQuack());
    likes.add.mockResolvedValue(false);

    await expect(service.like(me, 'q1')).rejects.toThrow(ConflictException);
  });

  it('R7: nothing to take back', async () => {
    const { service, likes } = setup(aQuack());
    likes.remove.mockResolvedValue(false);

    await expect(service.unlike(me, 'q1')).rejects.toThrow(NotFoundException);
  });

  it('R8: unknown quack, for like and unlike', async () => {
    const { service, likes } = setup(null);

    await expect(service.like(me, 'nope')).rejects.toThrow(NotFoundException);
    await expect(service.unlike(me, 'nope')).rejects.toThrow(NotFoundException);
    expect(likes.add).not.toHaveBeenCalled();
    expect(likes.remove).not.toHaveBeenCalled();
  });

  it('R9: a deleted quack takes no like and no unlike', async () => {
    const { service, likes } = setup(
      aQuack({ isDeleted: true, userId: null, text: '', user: undefined }),
    );

    await expect(service.like(me, 'q1')).rejects.toThrow(ConflictException);
    await expect(service.unlike(me, 'q1')).rejects.toThrow(ConflictException);
    expect(likes.add).not.toHaveBeenCalled();
    expect(likes.remove).not.toHaveBeenCalled();
  });

  it('returns the new state after taking a like back', async () => {
    const { service, likes } = setup(aQuack());
    likes.remove.mockResolvedValue(true);
    likes.getSummary.mockResolvedValue({ likeCount: 0, isLikedByMe: false });

    await expect(service.unlike(me, 'q1')).resolves.toEqual({
      likeCount: 0,
      isLikedByMe: false,
    });
  });
});
