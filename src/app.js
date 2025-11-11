import express from 'express';
import { initDb } from './db.js';
import { createUserRepo } from './userRepo.js';
import { createTodoRepo } from './todoRepo.js';
import { createUserService } from './userService.js';

export async function createApp() {
  const app = express();
  app.use(express.json());

  const db = await initDb();

  const userRepo = createUserRepo(db);
  const todoRepo = createTodoRepo(db);
  const userService = createUserService(userRepo, todoRepo);

  // Routes
  app.get('/health', async (req, res) => {
    try {
      await db.get('SELECT 1 as ok');
      res.json({ ok: true });
    } catch (e) {
      res.status(500).json({ ok: false, error: e.message });
    }
  });

  app.post('/users', async (req, res) => {
    const { name, email } = req.body || {};
    if (!name || !email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      return res.status(400).json({ error: 'Invalid name or email' });
    }
    try {
      const user = await userService.registerUser({ name, email });
      res.status(201).json(user);
    } catch (e) {
      if (String(e.message || '').includes('UNIQUE constraint failed: users.email')) {
        return res.status(409).json({ error: 'Email already exists' });
      }
      res.status(500).json({ error: e.message });
    }
  });

  app.get('/users/:id', async (req, res) => {
    const id = Number(req.params.id);
    const user = await userService.getUserWithTodos(id);
    if (!user) return res.status(404).json({ error: 'User not found' });
    res.json(user);
  });

  app.post('/todos', async (req, res) => {
    const { userId, title } = req.body || {};
    if (!userId || !title) return res.status(400).json({ error: 'userId and title required' });
    try {
      const todo = await userService.addTodo(userId, title);
      res.status(201).json(todo);
    } catch (e) {
      if (e.message === 'USER_NOT_FOUND') {
        return res.status(404).json({ error: 'User not found' });
      }
      res.status(500).json({ error: e.message });
    }
  });

  app.post('/auth/login', async (req, res) => {
    const { email } = req.body || {};
    if (!email) return res.status(400).json({ error: 'email required' });
    const ok = await userService.loginByEmail(email);
    if (!ok) return res.status(401).json({ error: 'invalid credentials' });
    res.json({ ok: true, token: 'fake-jwt-token' });
  });

  return { app, db };
}
