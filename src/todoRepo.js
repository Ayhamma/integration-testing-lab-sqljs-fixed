export function createTodoRepo(db) {
  return {
    async create(userId, title) {
      const res = await db.run('INSERT INTO todos(user_id, title, done) VALUES(?, ?, 0)', [userId, title]);
      const row = await this.findById(res.lastID);
      return row;
    },
    async findById(id) {
      const row = await db.get('SELECT id, user_id as userId, title, done, created_at as createdAt FROM todos WHERE id = ?', [id]);
      return row;
    },
    async findByUser(userId) {
      const rows = await db.all('SELECT id, user_id as userId, title, done, created_at as createdAt FROM todos WHERE user_id = ? ORDER BY id', [userId]);
      return rows;
    }
  };
}
