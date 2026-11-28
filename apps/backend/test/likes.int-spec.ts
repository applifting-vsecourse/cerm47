// API behaviour A1 to A16 of cases.md, against the real app and the test database.
// Contract used (proposed in cases.md):
//   POST   /api/quacks/:id/like  -> 201 { likeCount, isLikedByMe }
//   DELETE /api/quacks/:id/like  -> 200 { likeCount, isLikedByMe }
//   every quack in GET /api/quacks has likeCount and isLikedByMe
//   likes live in table "quack_like" ("quackId", "userId")
import { PrismaService } from '@/core/prisma/prisma.service';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { createTestApp, resetDatabase, signUp } from './app';

type FeedQuack = {
  id: string;
  text: string;
  isDeleted: boolean;
  likeCount?: number;
  isLikedByMe?: boolean;
};

describe('likes', () => {
  let app: INestApplication;
  let duck: string; // cookies
  let deep: string;
  let admin: string;

  const server = () => app.getHttpServer();
  const prisma = () => app.get(PrismaService);

  const postQuack = async (cookie: string, text = 'a likable quack') => {
    const response = await request(server())
      .post('/api/quacks')
      .set('Cookie', cookie)
      .send({ text })
      .expect(201);
    return response.body.id as string;
  };
  const like = (cookie: string, id: string) =>
    request(server()).post(`/api/quacks/${id}/like`).set('Cookie', cookie);
  const unlike = (cookie: string, id: string) =>
    request(server()).delete(`/api/quacks/${id}/like`).set('Cookie', cookie);
  const feed = async (cookie: string, query = ''): Promise<FeedQuack[]> =>
    (
      await request(server())
        .get(`/api/quacks${query}`)
        .set('Cookie', cookie)
        .expect(200)
    ).body;
  const inFeed = async (cookie: string, id: string, query = '') =>
    (await feed(cookie, query)).find((quack) => quack.id === id)!;
  const likeRows = async (quackId: string): Promise<number> => {
    const rows = await prisma().$queryRaw<
      { n: number }[]
    >`SELECT COUNT(*)::int AS n FROM quack_like WHERE "quackId" = ${quackId}`;
    return rows[0].n;
  };
  const userId = async (email: string) =>
    (await prisma().user.findUniqueOrThrow({ where: { email } })).id;

  beforeAll(async () => {
    app = await createTestApp();
  });

  beforeEach(async () => {
    await resetDatabase(app);
    duck = await signUp(app, 'duck@example.com');
    deep = await signUp(app, 'deep@example.com');
    admin = await signUp(app, 'admin@example.com');
  });

  afterAll(async () => {
    await app.close();
  });

  it('A1: signed out gets 401 on like and unlike, and nothing changes', async () => {
    const id = await postQuack(duck);

    await request(server()).post(`/api/quacks/${id}/like`).expect(401);
    await request(server()).delete(`/api/quacks/${id}/like`).expect(401);
    expect((await inFeed(duck, id)).likeCount).toBe(0);
  });

  it('A2: a like returns the new state', async () => {
    const id = await postQuack(duck);

    const response = await like(deep, id).expect(201);

    expect(response.body).toEqual({ likeCount: 1, isLikedByMe: true });
  });

  it('A3: the feed shows my like, and only that quack', async () => {
    const liked = await postQuack(duck, 'liked one');
    const other = await postQuack(duck, 'other one');
    await like(deep, liked).expect(201);

    const quacks = await feed(deep);

    expect(quacks.find((quack) => quack.id === liked)).toMatchObject({
      likeCount: 1,
      isLikedByMe: true,
    });
    expect(quacks.find((quack) => quack.id === other)).toMatchObject({
      likeCount: 0,
      isLikedByMe: false,
    });
  });

  it("A4: likes are per person: someone else's like is not mine", async () => {
    const id = await postQuack(admin);
    await like(duck, id).expect(201);

    expect(await inFeed(deep, id)).toMatchObject({
      likeCount: 1,
      isLikedByMe: false,
    });
  });

  it('A5: search and "mine" carry likes too', async () => {
    const found = await postQuack(deep, 'a pond with ducks');
    const mine = await postQuack(duck, 'my own words');
    await like(duck, found).expect(201);
    await like(duck, mine).expect(201);

    expect(await inFeed(duck, found, '?q=pond')).toMatchObject({
      likeCount: 1,
      isLikedByMe: true,
    });
    expect(await inFeed(duck, mine, '?mine=true')).toMatchObject({
      likeCount: 1,
      isLikedByMe: true,
    });
  });

  it('A6: taking back returns the new state and the feed agrees', async () => {
    const id = await postQuack(duck);
    await like(deep, id).expect(201);

    const response = await unlike(deep, id).expect(200);

    expect(response.body).toEqual({ likeCount: 0, isLikedByMe: false });
    expect(await inFeed(deep, id)).toMatchObject({
      likeCount: 0,
      isLikedByMe: false,
    });
  });

  it('A7: liking twice is 409 and the count stays 1', async () => {
    const id = await postQuack(duck);
    await like(deep, id).expect(201);

    await like(deep, id).expect(409);

    expect((await inFeed(deep, id)).likeCount).toBe(1);
  });

  it('A8: two likes at the same moment: one wins, one is 409, count is 1', async () => {
    const id = await postQuack(duck);

    const results = await Promise.all([like(deep, id), like(deep, id)]);

    expect(results.map((result) => result.status).sort()).toEqual([201, 409]);
    expect((await inFeed(deep, id)).likeCount).toBe(1);
  });

  it('A9: taking back a like I never gave is 404', async () => {
    const id = await postQuack(duck);
    await like(duck, id).expect(201);

    await unlike(deep, id).expect(404);

    expect((await inFeed(deep, id)).likeCount).toBe(1);
  });

  it('A10: an unknown quack is 404 for like and unlike', async () => {
    await like(duck, 'does-not-exist').expect(404);
    await unlike(duck, 'does-not-exist').expect(404);
  });

  it('A11: an author can like their own quack', async () => {
    const id = await postQuack(duck);

    const response = await like(duck, id).expect(201);

    expect(response.body).toEqual({ likeCount: 1, isLikedByMe: true });
  });

  it('A12: a tombstone is 409 for like and unlike and shows no likes', async () => {
    const id = await postQuack(duck);
    await like(deep, id).expect(201);
    await request(server())
      .post(`/api/quacks/${id}/replies`)
      .set('Cookie', deep)
      .send({ text: 'a reply keeps the row' })
      .expect(201);
    await request(server())
      .delete(`/api/quacks/${id}`)
      .set('Cookie', duck)
      .expect(204);

    await like(admin, id).expect(409);
    await unlike(deep, id).expect(409);

    const tombstone = await inFeed(admin, id);
    expect(tombstone.isDeleted).toBe(true);
    expect(tombstone.likeCount).toBe(0);
  });

  it('A13: deleting a quack drops its likes, tombstone or not', async () => {
    const plain = await postQuack(duck, 'no replies');
    const withReply = await postQuack(duck, 'has a reply');
    for (const id of [plain, withReply]) {
      await like(deep, id).expect(201);
      await like(admin, id).expect(201);
    }
    await request(server())
      .post(`/api/quacks/${withReply}/replies`)
      .set('Cookie', deep)
      .send({ text: 'a reply' })
      .expect(201);

    for (const id of [plain, withReply]) {
      await request(server())
        .delete(`/api/quacks/${id}`)
        .set('Cookie', duck)
        .expect(204);
    }

    expect(await likeRows(plain)).toBe(0);
    expect(await likeRows(withReply)).toBe(0);
  });

  it("A14: deleting a user drops that user's likes", async () => {
    const id = await postQuack(duck);
    await like(deep, id).expect(201);

    await prisma().user.delete({
      where: { id: await userId('deep@example.com') },
    });

    expect((await inFeed(duck, id)).likeCount).toBe(0);
  });

  it('A15: the count is derived: a row removed in the database is gone from it', async () => {
    const id = await postQuack(duck);
    for (const cookie of [duck, deep, admin])
      await like(cookie, id).expect(201);
    expect((await inFeed(duck, id)).likeCount).toBe(3);

    await prisma()
      .$executeRaw`DELETE FROM quack_like WHERE "quackId" = ${id} AND "userId" = ${await userId('deep@example.com')}`;

    expect((await inFeed(duck, id)).likeCount).toBe(2);
  });

  it('A16: an id that is not a quack id is 404, never 500', async () => {
    await like(duck, '%20').expect(404);
    await like(duck, 'x'.repeat(500)).expect(404);
  });
});
