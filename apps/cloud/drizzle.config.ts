import { defineConfig } from 'drizzle-kit';

// Só gera as migrations. Quem aplica é a nuvem, ao iniciar.
export default defineConfig({
  dialect: 'turso',
  schema: './src/database/schema.ts',
  out: './src/database/migrations',
});
