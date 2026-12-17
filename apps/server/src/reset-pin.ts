import { eq } from 'drizzle-orm';
import { loadConfig } from './config/config';
import { openDatabase } from './database/database';
import { adminSessions, settings } from './database/schema';

// `pnpm reset:pin`: para quem esqueceu o PIN. Quem roda comandos neste PC já o controla.
const db = openDatabase(loadConfig().dataDir);
db.transaction((tx) => {
  tx.delete(settings).where(eq(settings.key, 'admin_pin_hash')).run();
  tx.delete(adminSessions).run();
});
db.$client.close();
console.log(
  'PIN apagado. Abra a central web neste PC para criar outro. O deck e os aparelhos continuam salvos.',
);
