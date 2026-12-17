import { Logger } from '@nestjs/common';
import request from 'supertest';
import { type AppDatabase, DATABASE } from '../src/database/database';
import { ORIGIN, PASSWORD, startCloud } from './test-cloud';

it('never logs who was signing in when the database fails', async () => {
  const cloud = await startCloud();
  const log = jest.spyOn(Logger.prototype, 'error').mockImplementation();
  cloud.app.get<AppDatabase>(DATABASE).$client.close();

  await request(cloud.url)
    .post('/api/auth/login')
    .set('Origin', ORIGIN)
    .send({ email: 'ana@example.com', password: PASSWORD })
    .expect(500, { code: 'INTERNAL_ERROR', message: 'Internal error' });

  const logged = JSON.stringify(log.mock.calls);
  expect(logged).toContain('Failed query');
  expect(logged).not.toContain('ana@example.com');
  await cloud.stop();
});
