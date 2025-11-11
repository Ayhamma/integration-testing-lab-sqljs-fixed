import request from 'supertest';
import { createApp } from '../../src/app.js';

let app, db;

beforeAll(async () => {
  const created = await createApp();
  app = created.app;
  db = created.db;
});

afterAll(async () => {
  await db.close();
});

describe('Integration tests (sql.js)', () => {
  test('Health returns ok', async () => {
    const res = await request(app).get('/health');
    expect(res.statusCode).toBe(200);
    expect(res.body.ok).toBe(true);
  });

  test('Create user (201) and persisted in DB', async () => {
    const res = await request(app).post('/users').send({ name: 'John', email: 'john@example.com' });
    expect(res.statusCode).toBe(201);
    expect(res.body).toHaveProperty('id');

    const row = await db.get('SELECT * FROM users WHERE email=?', ['john@example.com']);
    expect(row).toBeTruthy();
    expect(row.name).toBe('John');
  });

  test('Duplicate email -> 409', async () => {
    await request(app).post('/users').send({ name: 'Anna', email: 'dup@example.com' });
    const res = await request(app).post('/users').send({ name: 'Ann2', email: 'dup@example.com' });
    expect(res.statusCode).toBe(409);
  });

  test('Validation error on bad email -> 400', async () => {
    const res = await request(app).post('/users').send({ name: 'Bad', email: 'not-an-email' });
    expect(res.statusCode).toBe(400);
  });

  test('Add todo for user and fetch with todos', async () => {
    const create = await request(app).post('/users').send({ name: 'Kate', email: 'kate@example.com' });
    const userId = create.body.id;

    const todoRes = await request(app).post('/todos').send({ userId, title: 'Buy milk' });
    expect(todoRes.statusCode).toBe(201);
    expect(todoRes.body.title).toBe('Buy milk');

    const getRes = await request(app).get(`/users/${userId}`);
    expect(getRes.statusCode).toBe(200);
    expect(Array.isArray(getRes.body.todos)).toBe(true);
    expect(getRes.body.todos.length).toBe(1);
    expect(getRes.body.todos[0].title).toBe('Buy milk');
  });

  test('Add todo for missing user -> 404', async () => {
    const res = await request(app).post('/todos').send({ userId: 9999, title: 'Ghost' });
    expect(res.statusCode).toBe(404);
  });

  test('Login success and failure', async () => {
    await request(app).post('/users').send({ name: 'Liam', email: 'liam@example.com' });
    const ok = await request(app).post('/auth/login').send({ email: 'liam@example.com' });
    expect(ok.statusCode).toBe(200);
    const bad = await request(app).post('/auth/login').send({ email: 'unknown@example.com' });
    expect(bad.statusCode).toBe(401);
  });
});
