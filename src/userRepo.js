export function createUserRepo(db) {
  return {
    async create({ name, email }) {
      const res = await db.run('INSERT INTO users(name, email) VALUES(?, ?)', [name, email]);
      const id = res.lastID;
      return { id, name, email };
    },
    async findByEmail(email) {
      return db.get('SELECT * FROM users WHERE email = ?', [email]);
    },
    async findById(id) {
      return db.get('SELECT * FROM users WHERE id = ?', [id]);
    }
  };
}
