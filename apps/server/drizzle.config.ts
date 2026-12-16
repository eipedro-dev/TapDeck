import { defineConfig } from 'drizzle-kit';

// Só gera as migrations. Quem aplica é o servidor, ao abrir o banco.
export default defineConfig({
  dialect: 'sqlite',
  schema: './src/database/schema.ts',
  out: './src/database/migrations',
});
