import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { createTestApp, resetDatabase, signUp } from './app';

describe('GET /api/quacks', () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  beforeEach(async () => {
    await resetDatabase(app);
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns 401 for a signed-out visitor', async () => {
    await request(app.getHttpServer()).get('/api/quacks').expect(401);
  });

  it('returns 200 and the feed for a signed-in user', async () => {
    const cookie = await signUp(app);

    const response = await request(app.getHttpServer())
      .get('/api/quacks')
      .set('Cookie', cookie)
      .expect(200);

    expect(response.body).toEqual([]);
  });
});
