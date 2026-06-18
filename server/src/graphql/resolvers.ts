import { Context, CreateTaskInput, UpdateTaskInput } from '../types';

const COLLECTION = 'tasks';

export const resolvers = {
  Query: {
    tasks: async (_: unknown, __: unknown, { db }: Context) => {
      return db.findAll(COLLECTION);
    },
    task: async (_: unknown, { id }: { id: string }, { db }: Context) => {
      return db.findById(COLLECTION, id);
    },
  },

  Mutation: {
    createTask: async (_: unknown, { input }: { input: CreateTaskInput }, { db }: Context) => {
      const data = {
        title: input.title,
        description: input.description || '',
        status: input.status || 'TODO',
      };
      return db.create(COLLECTION, data);
    },

    updateTask: async (
      _: unknown,
      { id, input }: { id: string; input: UpdateTaskInput },
      { db }: Context
    ) => {
      const updateData: Record<string, unknown> = {};
      if (input.title !== undefined) updateData.title = input.title;
      if (input.description !== undefined) updateData.description = input.description;
      if (input.status !== undefined) updateData.status = input.status;
      return db.update(COLLECTION, id, updateData);
    },

    deleteTask: async (_: unknown, { id }: { id: string }, { db }: Context) => {
      return db.delete(COLLECTION, id);
    },
  },
};
