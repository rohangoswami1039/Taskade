import GraphQLJSON from 'graphql-type-json';
import {
  Context,
  CreateTaskInput,
  UpdateTaskInput,
  CreateWorkflowInput,
  UpdateWorkflowInput,
  Task,
  Workflow,
  LEGACY_STATUSES,
} from '../types';
import { getValidTransitions, deriveWorkflowMetadata } from '../engine';

const TASKS = 'tasks';
const WORKFLOWS = 'workflows';

export const resolvers = {
  JSON: GraphQLJSON,

  Query: {
    tasks: async (_: unknown, __: unknown, { db }: Context) => {
      return db.findAll(TASKS);
    },
    task: async (_: unknown, { id }: { id: string }, { db }: Context) => {
      return db.findById(TASKS, id);
    },
    workflows: async (_: unknown, __: unknown, { db }: Context) => {
      return db.findAll(WORKFLOWS);
    },
    workflow: async (_: unknown, { id }: { id: string }, { db }: Context) => {
      return db.findById(WORKFLOWS, id);
    },
    validTransitions: async (
      _: unknown,
      { taskId }: { taskId: string },
      { db }: Context
    ) => {
      const task = (await db.findById(TASKS, taskId)) as unknown as Task | null;
      if (!task) throw new Error(`Task ${taskId} not found`);

      if (!task.workflowId) {
        return LEGACY_STATUSES;
      }

      const workflow = (await db.findById(WORKFLOWS, task.workflowId)) as unknown as Workflow | null;
      if (!workflow) return LEGACY_STATUSES;

      const allTasks = (await db.findAll(TASKS)) as unknown as Task[];
      return getValidTransitions(workflow.nodes, workflow.edges, task, allTasks);
    },
  },

  Mutation: {
    createTask: async (_: unknown, { input }: { input: CreateTaskInput }, { db }: Context) => {
      let initialStatus = input.status || 'TODO';

      if (input.workflowId) {
        const workflow = (await db.findById(WORKFLOWS, input.workflowId)) as unknown as Workflow | null;
        if (workflow) {
          initialStatus = input.status || workflow.initialStatus;
        }
      }

      const data: Record<string, unknown> = {
        title: input.title,
        description: input.description || '',
        status: initialStatus,
      };
      if (input.workflowId) data.workflowId = input.workflowId;
      if (input.fields) data.fields = input.fields;

      return db.create(TASKS, data);
    },

    updateTask: async (
      _: unknown,
      { id, input }: { id: string; input: UpdateTaskInput },
      { db }: Context
    ) => {
      if (input.status !== undefined) {
        const task = (await db.findById(TASKS, id)) as unknown as Task | null;
        if (task && task.workflowId) {
          const workflow = (await db.findById(WORKFLOWS, task.workflowId)) as unknown as Workflow | null;
          if (workflow) {
            const allTasks = (await db.findAll(TASKS)) as unknown as Task[];
            const valid = getValidTransitions(workflow.nodes, workflow.edges, task, allTasks);
            if (!valid.includes(input.status)) {
              throw new Error(
                `Invalid transition: "${task.status}" → "${input.status}". Valid: ${valid.join(', ') || 'none'}`
              );
            }
          }
        }
      }

      const updateData: Record<string, unknown> = {};
      if (input.title !== undefined) updateData.title = input.title;
      if (input.description !== undefined) updateData.description = input.description;
      if (input.status !== undefined) updateData.status = input.status;
      if (input.workflowId !== undefined) updateData.workflowId = input.workflowId;
      if (input.fields !== undefined) updateData.fields = input.fields;
      return db.update(TASKS, id, updateData);
    },

    deleteTask: async (_: unknown, { id }: { id: string }, { db }: Context) => {
      return db.delete(TASKS, id);
    },

    createWorkflow: async (
      _: unknown,
      { input }: { input: CreateWorkflowInput },
      { db }: Context
    ) => {
      const meta = deriveWorkflowMetadata(input.nodes, input.edges);
      const data: Record<string, unknown> = {
        name: input.name,
        description: input.description || '',
        nodes: input.nodes,
        edges: input.edges,
        ...meta,
      };
      return db.create(WORKFLOWS, data);
    },

    updateWorkflow: async (
      _: unknown,
      { id, input }: { id: string; input: UpdateWorkflowInput },
      { db }: Context
    ) => {
      const updateData: Record<string, unknown> = {};
      if (input.name !== undefined) updateData.name = input.name;
      if (input.description !== undefined) updateData.description = input.description;
      if (input.nodes !== undefined && input.edges !== undefined) {
        updateData.nodes = input.nodes;
        updateData.edges = input.edges;
        const meta = deriveWorkflowMetadata(input.nodes, input.edges);
        Object.assign(updateData, meta);
      }
      return db.update(WORKFLOWS, id, updateData);
    },

    deleteWorkflow: async (_: unknown, { id }: { id: string }, { db }: Context) => {
      return db.delete(WORKFLOWS, id);
    },
  },
};
