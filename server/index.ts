import { initDatabase } from './db.ts';
import { createApp } from './app.ts';

const PORT = Number(process.env.PORT ?? 3001);
const HOST = '127.0.0.1';
const db = initDatabase();
const app = createApp(db);

app.listen(PORT, HOST, () => {
  console.log(`BriefReady local API listening on http://${HOST}:${PORT}`);
});
