import { MongoMemoryServer } from 'mongodb-memory-server-core';
import mongoose from 'mongoose';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.ts';
import { loadConfig, type Config } from '../src/config.ts';
import { Book, Note, User } from '../src/models.ts';

const config: Config = {
  jwtSecret: 'test-only-secret-that-is-long-enough',
  corsOrigins: ['https://notes.example'],
  secureCookies: false,
  trustProxy: 0,
  loginLimit: 100,
  registerLimit: 100,
};
const password = 'correct horse battery';
let database: MongoMemoryServer;
let app: ReturnType<typeof createApp>;

beforeAll(async () => {
  database = await MongoMemoryServer.create();
  await mongoose.connect(database.getUri());
  await User.init();
}, 180_000);

afterAll(async () => {
  await mongoose.disconnect();
  await database.stop();
});

beforeEach(async () => {
  await Promise.all([User.deleteMany(), Book.deleteMany(), Note.deleteMany()]);
  app = createApp(config);
});

async function signUp(email: string) {
  const agent = request.agent(app);
  await agent
    .post('/api/auth/register')
    .send({ firstName: 'Ada', lastName: 'Lovelace', email, password })
    .expect(201);
  return agent;
}

async function withBookAndNote(email: string) {
  const agent = await signUp(email);
  const book = await agent.post('/api/books').send({ name: 'JavaScript' }).expect(201);
  const note = await agent
    .post(`/api/books/${book.body.id}/notes`)
    .send({ name: 'Closures', content: [{ language: 'javascript', text: 'let a = 1 < 2;' }] })
    .expect(201);
  return { agent, bookId: book.body.id as string, noteId: note.body.id as string };
}

describe('configuration', () => {
  it('refuses to start without a strong secret', () => {
    expect(() => loadConfig({})).toThrow(/JWT_SECRET/);
    expect(() => loadConfig({ JWT_SECRET: 'short' })).toThrow(/JWT_SECRET/);
  });
});

describe('accounts', () => {
  it('registers, logs out and logs back in', async () => {
    const agent = await signUp('Ada@Example.com');
    const session = await agent.get('/api/auth/session').expect(200);
    expect(session.body.user).toMatchObject({ email: 'ada@example.com', firstName: 'Ada' });

    await agent.post('/api/auth/logout').expect(204);
    expect((await agent.get('/api/auth/session')).body.user).toBeNull();
    await agent.get('/api/books').expect(401);

    await agent.post('/api/auth/login').send({ email: 'ada@example.com', password }).expect(200);
    await agent.get('/api/books').expect(200);
  });

  it('stores a hash and never returns it', async () => {
    const agent = await signUp('ada@example.com');
    const stored = await User.findOne().select('+passwordHash');
    expect(stored?.passwordHash).toMatch(/^\$2[aby]\$12\$/);
    const session = await agent.get('/api/auth/session');
    expect(JSON.stringify(session.body)).not.toMatch(/password|\$2/i);
  });

  it('puts the session in an HttpOnly, same-site cookie', async () => {
    await signUp('ada@example.com');
    const login = await request(app).post('/api/auth/login').send({ email: 'ada@example.com', password });
    expect(login.headers['set-cookie']?.[0]).toMatch(/HttpOnly.*SameSite=Strict/i);
  });

  it('rejects wrong passwords, unknown emails and operator objects', async () => {
    await signUp('ada@example.com');
    const login = (body: object) => request(app).post('/api/auth/login').send(body);
    const wrong = await login({ email: 'ada@example.com', password: 'wrong password' }).expect(401);
    const unknown = await login({ email: 'bob@example.com', password }).expect(401);
    expect(wrong.body).toEqual(unknown.body);
    await login({ email: { $ne: null }, password: { $ne: null } }).expect(400);
  });

  it('rejects duplicate emails and weak passwords', async () => {
    await signUp('ada@example.com');
    const register = (body: object) =>
      request(app).post('/api/auth/register').send({ firstName: 'A', lastName: 'B', ...body });
    await register({ email: 'ADA@example.com', password }).expect(409);
    await register({ email: 'new@example.com', password: 'short' }).expect(400);
    await register({ email: 'not-an-email', password }).expect(400);
  });

  it('rejects a forged session', async () => {
    await request(app).get('/api/books').set('Cookie', 'notes_session=a.b.c').expect(401);
  });

  it('limits failed logins', async () => {
    app = createApp({ ...config, loginLimit: 3 });
    const attempt = () =>
      request(app).post('/api/auth/login').send({ email: 'ada@example.com', password: 'nope' });
    for (let i = 0; i < 3; i++) await attempt().expect(401);
    await attempt().expect(429);
  });

  it('updates the name but not the email or password', async () => {
    const agent = await signUp('ada@example.com');
    const updated = await agent
      .put('/api/user')
      .send({ firstName: 'Augusta', lastName: 'King', email: 'x@example.com', passwordHash: 'x' })
      .expect(200);
    expect(updated.body.user).toMatchObject({ firstName: 'Augusta', email: 'ada@example.com' });
    await request(app).post('/api/auth/login').send({ email: 'ada@example.com', password }).expect(200);
  });

  it('deletes only the account that asked, with its books and notes', async () => {
    const ada = await withBookAndNote('ada@example.com');
    const bob = await withBookAndNote('bob@example.com');
    await ada.agent.delete('/api/user').send({ password: 'wrong' }).expect(403);
    await ada.agent.delete('/api/user').send({ password }).expect(204);
    expect(await User.countDocuments()).toBe(1);
    expect(await Book.countDocuments()).toBe(1);
    await bob.agent.get(`/api/notes/${bob.noteId}`).expect(200);
  });
});

describe('books and notes', () => {
  it('creates, reads, updates and deletes', async () => {
    const { agent, bookId, noteId } = await withBookAndNote('ada@example.com');

    const books = await agent.get('/api/books').expect(200);
    expect(books.body).toMatchObject([{ id: bookId, name: 'JavaScript', noteCount: 1 }]);

    await agent.put(`/api/books/${bookId}`).send({ name: 'JS', topic: 'Code' }).expect(200);
    expect((await agent.get(`/api/books/${bookId}`)).body).toMatchObject({ name: 'JS', topic: 'Code' });

    await agent
      .put(`/api/notes/${noteId}`)
      .send({ name: 'Scope', tags: ['a', 'a', 'b'], content: [{ language: 'css', text: 'a > b {}' }] })
      .expect(200);
    expect((await agent.get(`/api/notes/${noteId}`)).body).toMatchObject({
      name: 'Scope',
      tags: ['a', 'b'],
      content: [{ language: 'css', text: 'a > b {}' }],
    });

    await agent.delete(`/api/notes/${noteId}`).expect(204);
    await agent.get(`/api/notes/${noteId}`).expect(404);
  });

  it('deletes the notes in a deleted book', async () => {
    const { agent, bookId, noteId } = await withBookAndNote('ada@example.com');
    await agent.delete(`/api/books/${bookId}`).expect(204);
    await agent.get(`/api/notes/${noteId}`).expect(404);
    expect(await Note.countDocuments()).toBe(0);
  });

  it("refuses every kind of access to another user's books and notes", async () => {
    const { agent: ada, bookId, noteId } = await withBookAndNote('ada@example.com');
    const bob = await signUp('bob@example.com');
    const note = { name: 'Taken', content: [] };

    expect((await bob.get('/api/books').expect(200)).body).toEqual([]);
    await bob.get(`/api/books/${bookId}`).expect(404);
    await bob.put(`/api/books/${bookId}`).send({ name: 'Taken' }).expect(404);
    await bob.delete(`/api/books/${bookId}`).expect(404);
    await bob.get(`/api/books/${bookId}/notes`).expect(404);
    await bob.post(`/api/books/${bookId}/notes`).send(note).expect(404);
    await bob.get(`/api/notes/${noteId}`).expect(404);
    await bob.put(`/api/notes/${noteId}`).send(note).expect(404);
    await bob.delete(`/api/notes/${noteId}`).expect(404);

    expect((await ada.get(`/api/books/${bookId}`)).body.name).toBe('JavaScript');
    expect((await ada.get(`/api/notes/${noteId}`)).body.name).toBe('Closures');
  });

  it('ignores an owner sent by the client', async () => {
    const { agent: ada } = await withBookAndNote('ada@example.com');
    const bob = await signUp('bob@example.com');
    const adaId = (await ada.get('/api/auth/session')).body.user.id;
    await bob.post('/api/books').send({ name: 'Planted', owner: adaId }).expect(201);
    expect((await ada.get('/api/books')).body).toHaveLength(1);
  });

  it('requires a session', async () => {
    const { bookId, noteId } = await withBookAndNote('ada@example.com');
    for (const path of ['/api/books', `/api/books/${bookId}`, `/api/notes/${noteId}`]) {
      await request(app).get(path).expect(401);
    }
    await request(app).delete(`/api/notes/${noteId}`).expect(401);
  });

  it('strips scripts from rich text and leaves code and formatting alone', async () => {
    const { agent, bookId } = await withBookAndNote('ada@example.com');
    const code = '<script>alert(1)</script>';
    const saved = await agent
      .post(`/api/books/${bookId}/notes`)
      .send({
        name: 'XSS',
        content: [
          {
            language: 'text',
            text:
              '<p style="text-align: center; position: fixed" onclick="x()">Hi <span style="color: #ff0000">red</span></p>' +
              '<script>alert(1)</script><img src=x onerror=alert(1)><a href="javascript:alert(1)">go</a>',
          },
          { language: 'html', text: code },
        ],
      })
      .expect(201);
    const [rich, snippet] = saved.body.content;
    expect(rich.text).toContain('<p style="text-align:center">Hi <span style="color:#ff0000">red</span></p>');
    expect(rich.text).not.toMatch(/script|onclick|onerror|img|position/);
    expect(snippet.text).toBe(code);
  });

  it('rejects invalid input', async () => {
    const { agent, bookId } = await withBookAndNote('ada@example.com');
    await agent.post('/api/books').send({ name: '   ' }).expect(400);
    await agent.post(`/api/books/${bookId}/notes`).send({ name: 'x', content: [{ language: 'php', text: '' }] }).expect(400);
    await agent.get('/api/books/not-an-id').expect(404);
    await agent.post('/api/books').set('Content-Type', 'application/json').send('{bad').expect(400);
  });
});

describe('cross-origin requests', () => {
  it('allows only the configured origins', async () => {
    const from = (origin: string) => request(app).get('/api/auth/session').set('Origin', origin);
    expect((await from('https://notes.example')).headers['access-control-allow-origin']).toBe('https://notes.example');
    expect((await from('https://evil.example')).headers['access-control-allow-origin']).toBeUndefined();
  });
});
