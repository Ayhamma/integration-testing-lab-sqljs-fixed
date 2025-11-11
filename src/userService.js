export function createUserService(userRepo, todoRepo) {
  return {
    async registerUser({ name, email }) {
      const user = await userRepo.create({ name: name.trim(), email: email.trim().toLowerCase() });
      return user;
    },
    async getUserWithTodos(id) {
      const user = await userRepo.findById(id);
      if (!user) return null;
      const todos = await todoRepo.findByUser(id);
      return { ...user, todos };
    },
    async addTodo(userId, title) {
      const user = await userRepo.findById(userId);
      if (!user) throw new Error('USER_NOT_FOUND');
      return todoRepo.create(userId, title);
    },
    async loginByEmail(email) {
      const user = await userRepo.findByEmail(email.trim().toLowerCase());
      return !!user;
    }
  };
}
