import { Test, TestingModule } from '@nestjs/testing';
import { PROTOCOL_VERSION } from '@tapdeck/shared';
import { AppController } from './app.controller';
import { AppService } from './app.service';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [AppService],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('root', () => {
    it('should return server information', () => {
      expect(appController.getInfo()).toEqual({
        name: 'Tapdeck',
        protocolVersion: PROTOCOL_VERSION,
      });
    });
  });
});
