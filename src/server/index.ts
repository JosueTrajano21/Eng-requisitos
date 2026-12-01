import { createApp } from './app.js';
import { createDatabase } from './db/database.js';

const PORT = Number(process.env.PORT ?? 3001);
const HOST = process.env.HOST ?? '127.0.0.1';

const db = createDatabase();
const app = createApp(db);

const server = app.listen(PORT, HOST, () => {
  console.log(`Servidor local do Armazém rodando em http://${HOST}:${PORT}`);
});

function shutdown(signal: string): void {
  console.log(`Recebido ${signal}. Encerrando servidor e fechando banco local...`);
  server.close(() => {
    db.close();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
