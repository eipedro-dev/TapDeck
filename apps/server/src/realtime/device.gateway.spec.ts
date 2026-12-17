import { PHONE } from '../../test/fake-cloud';
import {
  createTempDatabase,
  linkedStore,
  type TempDatabase,
} from '../../test/temp-database';
import { ActionDispatcher } from '../actions/action-dispatcher';
import { ActivityOutbox } from '../activity/activity-outbox';
import { DevicesService } from '../devices/devices.service';
import { LayoutService } from '../layout/layout.service';
import { FakePlatformAdapter } from '../platform/fake-platform-adapter';
import { ButtonPressService } from './button-press.service';
import { DeviceGateway } from './device.gateway';
import { TogglesService } from './toggles.service';

let temp: TempDatabase;
beforeEach(() => {
  temp = createTempDatabase();
});
afterEach(() => temp.remove());

it('runs nothing for a phone that left the account, even while still connected', async () => {
  const store = linkedStore(temp.db);
  const adapter = new FakePlatformAdapter();
  const layout = new LayoutService(store);
  const toggles = new TogglesService(adapter);
  const gateway = new DeviceGateway(
    store,
    new DevicesService(store),
    layout,
    new ButtonPressService(
      layout,
      new ActionDispatcher(adapter),
      new ActivityOutbox(temp.db),
      toggles,
    ),
    toggles,
  );
  const disconnect = jest.fn();
  const socket = { data: { device: PHONE }, disconnect };
  const press = (requestId: string) =>
    gateway.press(socket as never, { requestId, buttonId: 'main-10' });

  expect(await press('request-1')).toMatchObject({ ok: true });
  store.clear();

  expect(await press('request-2')).toMatchObject({ errorCode: 'UNAUTHORIZED' });
  expect(disconnect).toHaveBeenCalledWith(true);
  expect(adapter.calls).toHaveLength(1);
});
