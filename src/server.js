import { createApp } from './app.js';

const PORT = process.env.PORT || 3000;

const { app, db } = await createApp();

app.listen(PORT, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});

process.on('SIGINT', () => {
  db.close?.();
  process.exit(0);
});
