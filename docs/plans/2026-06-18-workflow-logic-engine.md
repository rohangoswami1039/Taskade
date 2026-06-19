# Workflow Logic Engine & Flowchart Builder — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a visual flowchart builder (react-flow) with boolean logic gates that control task status transitions, persisted to Firestore.

**Architecture:** Graph-Walk Engine — the react-flow graph is serialized to Firestore and evaluated server-side. When a task requests valid transitions, the engine walks outgoing paths from the current status node, evaluating condition and gate nodes to determine which status nodes are reachable.

**Tech Stack:** React 18, react-flow (reactflow), Apollo Client/Server 4, GraphQL, Firebase Firestore, TypeScript, Webpack 5

**Spec:** `docs/specs/2026-06-18-workflow-logic-engine-design.md`

---

## File Structure

### Server — New Files
| File | Responsibility |
|------|---------------|
| `server/src/engine/WorkflowEngine.ts` | Graph walker, gate evaluation, condition evaluation, cycle protection |
| `server/src/engine/index.ts` | Re-exports |

### Server — Modified Files
| File | Changes |
|------|---------|
| `server/src/types/index.ts` | Add Workflow*, update Task (status→string, add workflowId/fields) |
| `server/src/graphql/typeDefs.ts` | Add Workflow types, JSON scalar, update Task type |
| `server/src/graphql/resolvers.ts` | Add workflow CRUD resolvers, validTransitions, update createTask/updateTask |

### Client — New Files
| File | Responsibility |
|------|---------------|
| `client/src/pages/TasksPage.tsx` | Task list extracted from current App.tsx |
| `client/src/pages/WorkflowListPage.tsx` | List, create, delete workflows |
| `client/src/pages/WorkflowEditorPage.tsx` | Wrapper for react-flow editor with load/save |
| `client/src/components/workflow/WorkflowEditor.tsx` | React-flow canvas, drop handler, node/edge state |
| `client/src/components/workflow/WorkflowToolbar.tsx` | Name/description inputs, save/back buttons |
| `client/src/components/workflow/NodePalette.tsx` | Left sidebar with draggable node types |
| `client/src/components/workflow/NodeConfigPanel.tsx` | Right panel to configure selected node |
| `client/src/components/workflow/nodes/StartNode.tsx` | Green circle, 1 output handle |
| `client/src/components/workflow/nodes/EndNode.tsx` | Red double circle, 1 input handle |
| `client/src/components/workflow/nodes/StatusNode.tsx` | Blue rectangle, editable label, 1 in + 1 out |
| `client/src/components/workflow/nodes/ConditionNode.tsx` | Yellow diamond, 1 in + 2 out (true/false) |
| `client/src/components/workflow/nodes/GateNode.tsx` | Shared component for all 7 gate types (AND/OR/NOT/XOR/NAND/NOR/XNOR) |
| `client/src/components/workflow/edges/BooleanEdge.tsx` | Colored edge (green=connected, animated) |
| `client/src/styles/workflow.css` | All workflow editor styles |

### Client — Modified Files
| File | Changes |
|------|---------|
| `client/src/types/index.ts` | Add Workflow types, update Task (status→string, add workflowId/fields) |
| `client/src/graphql/queries.ts` | Add workflow queries/mutations, validTransitions, update task queries |
| `client/src/App.tsx` | Hash router for /tasks, /workflows, /workflows/:id |
| `client/src/components/TaskForm.tsx` | Add workflow selector, dynamic status from workflow |
| `client/src/components/TaskItem.tsx` | Dynamic status dropdown from validTransitions query |

---

## Task 1: Install Dependencies

**Files:**
- Modify: `server/package.json`
- Modify: `client/package.json`

- [ ] **Step 1: Install server dependency**

```bash
npm install graphql-type-json -w server
npm install -D @types/graphql-type-json -w server
```

- [ ] **Step 2: Install client dependency**

```bash
npm install reactflow -w client
```

- [ ] **Step 3: Verify install**

```bash
ls node_modules/graphql-type-json && ls node_modules/reactflow && echo "OK"
```

Expected: Both directories exist, prints "OK"

- [ ] **Step 4: Commit**

```bash
git add package.json package-lock.json server/package.json client/package.json
git commit -m "chore: add reactflow and graphql-type-json dependencies"
```

---

## Task 2: Update Server Types

**Files:**
- Modify: `server/src/types/index.ts`

- [ ] **Step 1: Replace server/src/types/index.ts**

```typescript
import { IRepository } from '../repositories/IRepository';

export interface Context {
  db: IRepository;
}

// Legacy statuses for tasks without a workflow
export const LEGACY_STATUSES = ['TODO', 'IN_PROGRESS', 'DONE'];

export interface Task {
  id: string;
  title: string;
  description: string;
  status: string;
  workflowId?: string;
  fields?: Record<string, string>;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTaskInput {
  title: string;
  description?: string;
  status?: string;
  workflowId?: string;
  fields?: Record<string, string>;
}

export interface UpdateTaskInput {
  title?: string;
  description?: string;
  status?: string;
  workflowId?: string;
  fields?: Record<string, string>;
}

export interface QueryCondition {
  field: string;
  operator: string;
  value: unknown;
}

// Workflow types
export type WorkflowNodeType =
  | 'start' | 'end' | 'status' | 'condition'
  | 'and' | 'or' | 'not' | 'xor' | 'nand' | 'nor' | 'xnor';

export const GATE_TYPES: WorkflowNodeType[] = ['and', 'or', 'not', 'xor', 'nand', 'nor', 'xnor'];

export interface WorkflowNodeData {
  label: string;
  conditionType?: 'field' | 'taskStatus';
  field?: string;
  operator?: '==' | '!=' | '>' | '<' | '>=' | '<=';
  value?: string;
  targetTaskId?: string;
  targetStatus?: string;
}

export interface WorkflowNode {
  id: string;
  type: WorkflowNodeType;
  position: { x: number; y: number };
  data: WorkflowNodeData;
}

export interface WorkflowEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
  targetHandle?: string;
}

export interface Workflow {
  id: string;
  name: string;
  description: string;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  statuses: string[];
  initialStatus: string;
  terminalStatuses: string[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateWorkflowInput {
  name: string;
  description?: string;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
}

export interface UpdateWorkflowInput {
  name?: string;
  description?: string;
  nodes?: WorkflowNode[];
  edges?: WorkflowEdge[];
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd server && npx tsc --noEmit
```

Expected: Errors in resolvers.ts (references to old TaskStatus enum) — that's expected, we fix it in Task 4.

- [ ] **Step 3: Commit**

```bash
git add server/src/types/index.ts
git commit -m "feat: update server types for workflow support"
```

---

## Task 3: Build the Workflow Engine

**Files:**
- Create: `server/src/engine/WorkflowEngine.ts`
- Create: `server/src/engine/index.ts`

- [ ] **Step 1: Create server/src/engine/WorkflowEngine.ts**

```typescript
import { WorkflowNode, WorkflowEdge, Task, GATE_TYPES } from '../types';

const MAX_DEPTH = 50;

interface GraphContext {
  nodes: Map<string, WorkflowNode>;
  edges: WorkflowEdge[];
  task: Task;
  allTasks: Task[];
}

export function getValidTransitions(
  workflowNodes: WorkflowNode[],
  workflowEdges: WorkflowEdge[],
  task: Task,
  allTasks: Task[]
): string[] {
  const nodes = new Map(workflowNodes.map(n => [n.id, n]));
  const ctx: GraphContext = { nodes, edges: workflowEdges, task, allTasks };

  // Find the status node matching the task's current status
  const currentStatusNode = workflowNodes.find(
    n => n.type === 'status' && n.data.label === task.status
  );
  if (!currentStatusNode) return [];

  // Find all outgoing edges from current status node
  const outgoing = workflowEdges.filter(e => e.source === currentStatusNode.id);
  const validStatuses: string[] = [];

  for (const edge of outgoing) {
    const targetNode = nodes.get(edge.target);
    if (!targetNode) continue;

    const result = evaluateNode(targetNode, ctx, new Set(), 0);
    if (result.reachableStatuses.length > 0) {
      validStatuses.push(...result.reachableStatuses);
    }
  }

  return [...new Set(validStatuses)];
}

interface EvalResult {
  booleanValue: boolean;
  reachableStatuses: string[];
}

function evaluateNode(
  node: WorkflowNode,
  ctx: GraphContext,
  visited: Set<string>,
  depth: number
): EvalResult {
  if (depth > MAX_DEPTH || visited.has(node.id)) {
    return { booleanValue: false, reachableStatuses: [] };
  }
  visited.add(node.id);

  switch (node.type) {
    case 'status':
      return { booleanValue: true, reachableStatuses: [node.data.label] };

    case 'end':
      return { booleanValue: true, reachableStatuses: [] };

    case 'condition':
      return evaluateConditionNode(node, ctx, visited, depth);

    default:
      if (GATE_TYPES.includes(node.type)) {
        return evaluateGateNode(node, ctx, visited, depth);
      }
      return { booleanValue: false, reachableStatuses: [] };
  }
}

function evaluateConditionNode(
  node: WorkflowNode,
  ctx: GraphContext,
  visited: Set<string>,
  depth: number
): EvalResult {
  const result = evaluateCondition(node, ctx.task, ctx.allTasks);
  const outgoing = ctx.edges.filter(e => e.source === node.id);

  const reachableStatuses: string[] = [];

  for (const edge of outgoing) {
    const isTrue = edge.sourceHandle === 'true' || edge.sourceHandle === null || edge.sourceHandle === undefined;
    const isFalse = edge.sourceHandle === 'false';

    if ((result && isTrue && !isFalse) || (!result && isFalse)) {
      const target = ctx.nodes.get(edge.target);
      if (target) {
        const sub = evaluateNode(target, ctx, new Set(visited), depth + 1);
        reachableStatuses.push(...sub.reachableStatuses);
      }
    }
  }

  return { booleanValue: result, reachableStatuses };
}

function evaluateGateNode(
  node: WorkflowNode,
  ctx: GraphContext,
  visited: Set<string>,
  depth: number
): EvalResult {
  // Collect all incoming edges to this gate
  const incoming = ctx.edges.filter(e => e.target === node.id);
  const inputs: boolean[] = [];

  for (const edge of incoming) {
    const sourceNode = ctx.nodes.get(edge.source);
    if (!sourceNode) continue;
    const result = evaluateNode(sourceNode, ctx, new Set(visited), depth + 1);
    inputs.push(result.booleanValue);
  }

  const gateResult = evaluateGate(node.type, inputs);

  if (!gateResult) {
    return { booleanValue: false, reachableStatuses: [] };
  }

  // Gate passed — follow outgoing edges
  const outgoing = ctx.edges.filter(e => e.source === node.id);
  const reachableStatuses: string[] = [];

  for (const edge of outgoing) {
    const target = ctx.nodes.get(edge.target);
    if (target) {
      const sub = evaluateNode(target, ctx, new Set(visited), depth + 1);
      reachableStatuses.push(...sub.reachableStatuses);
    }
  }

  return { booleanValue: true, reachableStatuses };
}

function evaluateGate(type: string, inputs: boolean[]): boolean {
  if (inputs.length === 0) return false;
  switch (type) {
    case 'and':  return inputs.every(Boolean);
    case 'or':   return inputs.some(Boolean);
    case 'not':  return !inputs[0];
    case 'xor':  return inputs.filter(Boolean).length === 1;
    case 'nand': return !inputs.every(Boolean);
    case 'nor':  return !inputs.some(Boolean);
    case 'xnor': return inputs.filter(Boolean).length !== 1;
    default:     return false;
  }
}

function evaluateCondition(
  node: WorkflowNode,
  task: Task,
  allTasks: Task[]
): boolean {
  const { conditionType, field, operator, value, targetTaskId, targetStatus } = node.data;

  if (conditionType === 'field') {
    const fieldValue = task.fields?.[field!] ?? '';
    return compare(fieldValue, operator!, value!);
  }

  if (conditionType === 'taskStatus') {
    const target = allTasks.find(t => t.id === targetTaskId);
    return target?.status === targetStatus;
  }

  return false;
}

function compare(a: string, op: string, b: string): boolean {
  switch (op) {
    case '==': return a === b;
    case '!=': return a !== b;
    case '>':  return a > b;
    case '<':  return a < b;
    case '>=': return a >= b;
    case '<=': return a <= b;
    default:   return false;
  }
}

export function deriveWorkflowMetadata(
  nodes: WorkflowNode[],
  edges: WorkflowEdge[]
): { statuses: string[]; initialStatus: string; terminalStatuses: string[] } {
  const statusNodes = nodes.filter(n => n.type === 'status');
  const statuses = statusNodes.map(n => n.data.label);

  const startNode = nodes.find(n => n.type === 'start');
  let initialStatus = statuses[0] || '';
  if (startNode) {
    const startEdge = edges.find(e => e.source === startNode.id);
    if (startEdge) {
      const target = nodes.find(n => n.id === startEdge.target);
      if (target && target.type === 'status') {
        initialStatus = target.data.label;
      }
    }
  }

  const endNodes = nodes.filter(n => n.type === 'end');
  const endNodeIds = new Set(endNodes.map(n => n.id));
  const terminalStatuses: string[] = [];
  for (const sn of statusNodes) {
    const outEdges = edges.filter(e => e.source === sn.id);
    for (const edge of outEdges) {
      if (endNodeIds.has(edge.target)) {
        terminalStatuses.push(sn.data.label);
      }
    }
  }

  return { statuses, initialStatus, terminalStatuses: [...new Set(terminalStatuses)] };
}
```

- [ ] **Step 2: Create server/src/engine/index.ts**

```typescript
export { getValidTransitions, deriveWorkflowMetadata } from './WorkflowEngine';
```

- [ ] **Step 3: Verify compile**

```bash
cd server && npx tsc --noEmit 2>&1 | grep -v "resolvers.ts"
```

Expected: No errors from engine files.

- [ ] **Step 4: Commit**

```bash
git add server/src/engine/
git commit -m "feat: add workflow graph-walk engine with all logic gates"
```

---

## Task 4: Update GraphQL Schema & Resolvers

**Files:**
- Modify: `server/src/graphql/typeDefs.ts`
- Modify: `server/src/graphql/resolvers.ts`

- [ ] **Step 1: Replace server/src/graphql/typeDefs.ts**

```typescript
import gql from 'graphql-tag';

export const typeDefs = gql`
  scalar JSON

  type Task {
    id: ID!
    title: String!
    description: String
    status: String!
    workflowId: ID
    fields: JSON
    createdAt: String!
    updatedAt: String!
  }

  input CreateTaskInput {
    title: String!
    description: String
    status: String
    workflowId: ID
    fields: JSON
  }

  input UpdateTaskInput {
    title: String
    description: String
    status: String
    workflowId: ID
    fields: JSON
  }

  type Workflow {
    id: ID!
    name: String!
    description: String
    nodes: JSON!
    edges: JSON!
    statuses: [String!]!
    initialStatus: String!
    terminalStatuses: [String!]!
    createdAt: String!
    updatedAt: String!
  }

  input CreateWorkflowInput {
    name: String!
    description: String
    nodes: JSON!
    edges: JSON!
  }

  input UpdateWorkflowInput {
    name: String
    description: String
    nodes: JSON
    edges: JSON
  }

  type Query {
    tasks: [Task!]!
    task(id: ID!): Task
    workflows: [Workflow!]!
    workflow(id: ID!): Workflow
    validTransitions(taskId: ID!): [String!]!
  }

  type Mutation {
    createTask(input: CreateTaskInput!): Task!
    updateTask(id: ID!, input: UpdateTaskInput!): Task!
    deleteTask(id: ID!): Boolean!
    createWorkflow(input: CreateWorkflowInput!): Workflow!
    updateWorkflow(id: ID!, input: UpdateWorkflowInput!): Workflow!
    deleteWorkflow(id: ID!): Boolean!
  }
`;
```

- [ ] **Step 2: Replace server/src/graphql/resolvers.ts**

```typescript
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
      // If status is being changed and task has a workflow, validate the transition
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
```

- [ ] **Step 3: Verify server compiles**

```bash
cd server && npx tsc --noEmit
```

Expected: 0 errors

- [ ] **Step 4: Commit**

```bash
git add server/src/graphql/
git commit -m "feat: add workflow GraphQL schema, resolvers, and transition validation"
```

---

## Task 5: Update Client Types & GraphQL Queries

**Files:**
- Modify: `client/src/types/index.ts`
- Modify: `client/src/graphql/queries.ts`

- [ ] **Step 1: Replace client/src/types/index.ts**

```typescript
export const LEGACY_STATUSES = ['TODO', 'IN_PROGRESS', 'DONE'];

export interface Task {
  id: string;
  title: string;
  description: string;
  status: string;
  workflowId?: string;
  fields?: Record<string, string>;
  createdAt: string;
  updatedAt: string;
}

export interface CreateTaskInput {
  title: string;
  description: string;
  status: string;
  workflowId?: string;
  fields?: Record<string, string>;
}

export interface UpdateTaskInput {
  title?: string;
  description?: string;
  status?: string;
  workflowId?: string;
  fields?: Record<string, string>;
}

export type WorkflowNodeType =
  | 'start' | 'end' | 'status' | 'condition'
  | 'and' | 'or' | 'not' | 'xor' | 'nand' | 'nor' | 'xnor';

export interface WorkflowNodeData {
  label: string;
  conditionType?: 'field' | 'taskStatus';
  field?: string;
  operator?: string;
  value?: string;
  targetTaskId?: string;
  targetStatus?: string;
}

export interface WorkflowNode {
  id: string;
  type: WorkflowNodeType;
  position: { x: number; y: number };
  data: WorkflowNodeData;
}

export interface WorkflowEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
  targetHandle?: string;
}

export interface Workflow {
  id: string;
  name: string;
  description: string;
  nodes: WorkflowNode[];
  edges: WorkflowEdge[];
  statuses: string[];
  initialStatus: string;
  terminalStatuses: string[];
  createdAt: string;
  updatedAt: string;
}
```

- [ ] **Step 2: Replace client/src/graphql/queries.ts**

```typescript
import { gql } from '@apollo/client';

// --- Task Queries ---

export const GET_TASKS = gql`
  query GetTasks {
    tasks {
      id
      title
      description
      status
      workflowId
      fields
      createdAt
      updatedAt
    }
  }
`;

export const GET_TASK = gql`
  query GetTask($id: ID!) {
    task(id: $id) {
      id
      title
      description
      status
      workflowId
      fields
      createdAt
      updatedAt
    }
  }
`;

export const CREATE_TASK = gql`
  mutation CreateTask($input: CreateTaskInput!) {
    createTask(input: $input) {
      id
      title
      description
      status
      workflowId
      fields
      createdAt
      updatedAt
    }
  }
`;

export const UPDATE_TASK = gql`
  mutation UpdateTask($id: ID!, $input: UpdateTaskInput!) {
    updateTask(id: $id, input: $input) {
      id
      title
      description
      status
      workflowId
      fields
      createdAt
      updatedAt
    }
  }
`;

export const DELETE_TASK = gql`
  mutation DeleteTask($id: ID!) {
    deleteTask(id: $id)
  }
`;

export const GET_VALID_TRANSITIONS = gql`
  query GetValidTransitions($taskId: ID!) {
    validTransitions(taskId: $taskId)
  }
`;

// --- Workflow Queries ---

export const GET_WORKFLOWS = gql`
  query GetWorkflows {
    workflows {
      id
      name
      description
      statuses
      initialStatus
      terminalStatuses
      createdAt
      updatedAt
    }
  }
`;

export const GET_WORKFLOW = gql`
  query GetWorkflow($id: ID!) {
    workflow(id: $id) {
      id
      name
      description
      nodes
      edges
      statuses
      initialStatus
      terminalStatuses
      createdAt
      updatedAt
    }
  }
`;

export const CREATE_WORKFLOW = gql`
  mutation CreateWorkflow($input: CreateWorkflowInput!) {
    createWorkflow(input: $input) {
      id
      name
      description
      nodes
      edges
      statuses
      initialStatus
      terminalStatuses
      createdAt
      updatedAt
    }
  }
`;

export const UPDATE_WORKFLOW = gql`
  mutation UpdateWorkflow($id: ID!, $input: UpdateWorkflowInput!) {
    updateWorkflow(id: $id, input: $input) {
      id
      name
      description
      nodes
      edges
      statuses
      initialStatus
      terminalStatuses
      createdAt
      updatedAt
    }
  }
`;

export const DELETE_WORKFLOW = gql`
  mutation DeleteWorkflow($id: ID!) {
    deleteWorkflow(id: $id)
  }
`;
```

- [ ] **Step 3: Verify client compiles** (expect errors in components — fixed in later tasks)

```bash
cd client && npx tsc --noEmit 2>&1 | head -20
```

Expected: Errors only in App.tsx, TaskForm.tsx, TaskItem.tsx (they still reference old TaskStatus enum).

- [ ] **Step 4: Commit**

```bash
git add client/src/types/index.ts client/src/graphql/queries.ts
git commit -m "feat: update client types and queries for workflow support"
```

---

## Task 6: Extract TasksPage & Add Hash Router

**Files:**
- Create: `client/src/pages/TasksPage.tsx`
- Modify: `client/src/App.tsx`

- [ ] **Step 1: Create client/src/pages/TasksPage.tsx**

```tsx
import { useState } from 'react';
import { useQuery, useMutation } from '@apollo/client';
import { GET_TASKS, CREATE_TASK, UPDATE_TASK, DELETE_TASK } from '../graphql/queries';
import { TaskForm } from '../components/TaskForm';
import { TaskItem } from '../components/TaskItem';
import { Task, CreateTaskInput, UpdateTaskInput } from '../types';

interface TasksData {
  tasks: Task[];
}

export function TasksPage(): JSX.Element {
  const { loading, error, data } = useQuery<TasksData>(GET_TASKS);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const [createTask] = useMutation(CREATE_TASK, {
    refetchQueries: [{ query: GET_TASKS }],
  });

  const [updateTask] = useMutation(UPDATE_TASK, {
    refetchQueries: [{ query: GET_TASKS }],
  });

  const [deleteTask] = useMutation(DELETE_TASK, {
    refetchQueries: [{ query: GET_TASKS }],
  });

  const handleCreate = async (input: CreateTaskInput): Promise<void> => {
    await createTask({ variables: { input } });
  };

  const handleUpdate = async (id: string, input: UpdateTaskInput): Promise<void> => {
    await updateTask({ variables: { id, input } });
    setEditingTask(null);
  };

  const handleDelete = async (id: string): Promise<void> => {
    await deleteTask({ variables: { id } });
  };

  const handleStatusChange = async (id: string, status: string): Promise<void> => {
    await updateTask({ variables: { id, input: { status } } });
  };

  return (
    <>
      <TaskForm
        onSubmit={
          editingTask
            ? (input: CreateTaskInput) => handleUpdate(editingTask.id, input)
            : handleCreate
        }
        initialData={editingTask}
        onCancel={editingTask ? () => setEditingTask(null) : undefined}
      />

      {loading && <p className="loading">Loading tasks...</p>}
      {error && <p className="error">Error: {error.message}</p>}

      {data && (
        <ul className="task-list">
          {data.tasks.map((task) => (
            <TaskItem
              key={task.id}
              task={task}
              onEdit={() => setEditingTask(task)}
              onDelete={() => handleDelete(task.id)}
              onStatusChange={(status: string) => handleStatusChange(task.id, status)}
            />
          ))}
        </ul>
      )}
    </>
  );
}
```

- [ ] **Step 2: Replace client/src/App.tsx with hash router**

```tsx
import { useState, useEffect } from 'react';
import { TasksPage } from './pages/TasksPage';
import { WorkflowListPage } from './pages/WorkflowListPage';
import { WorkflowEditorPage } from './pages/WorkflowEditorPage';

function getRoute(): { page: string; id?: string } {
  const hash = window.location.hash.slice(1) || '/tasks';
  if (hash === '/tasks') return { page: 'tasks' };
  if (hash === '/workflows') return { page: 'workflows' };
  if (hash === '/workflows/new') return { page: 'workflow-editor' };
  if (hash.startsWith('/workflows/')) return { page: 'workflow-editor', id: hash.split('/')[2] };
  return { page: 'tasks' };
}

export function App(): JSX.Element {
  const [route, setRoute] = useState(getRoute);

  useEffect(() => {
    const onHashChange = () => setRoute(getRoute());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  return (
    <div className="container">
      <nav style={{ display: 'flex', gap: 16, marginBottom: 20 }}>
        <a href="#/tasks" style={{ fontWeight: route.page === 'tasks' ? 'bold' : 'normal' }}>Tasks</a>
        <a href="#/workflows" style={{ fontWeight: route.page === 'workflows' ? 'bold' : 'normal' }}>Workflows</a>
      </nav>

      <h1>Taskade</h1>

      {route.page === 'tasks' && <TasksPage />}
      {route.page === 'workflows' && <WorkflowListPage />}
      {route.page === 'workflow-editor' && <WorkflowEditorPage workflowId={route.id} />}
    </div>
  );
}
```

Note: WorkflowListPage and WorkflowEditorPage don't exist yet — created in Tasks 11-12. For now, create stubs so the app compiles.

- [ ] **Step 3: Create stub pages (will be replaced in later tasks)**

Create `client/src/pages/WorkflowListPage.tsx`:

```tsx
export function WorkflowListPage(): JSX.Element {
  return <p>Workflow list — coming soon</p>;
}
```

Create `client/src/pages/WorkflowEditorPage.tsx`:

```tsx
interface Props {
  workflowId?: string;
}

export function WorkflowEditorPage({ workflowId }: Props): JSX.Element {
  return <p>Workflow editor for {workflowId || 'new'} — coming soon</p>;
}
```

- [ ] **Step 4: Commit**

```bash
git add client/src/pages/ client/src/App.tsx
git commit -m "feat: extract TasksPage, add hash router with workflow page stubs"
```

---

## Task 7: Update TaskForm & TaskItem for Dynamic Statuses

**Files:**
- Modify: `client/src/components/TaskForm.tsx`
- Modify: `client/src/components/TaskItem.tsx`

- [ ] **Step 1: Replace client/src/components/TaskForm.tsx**

```tsx
import { useState, useEffect, FormEvent } from 'react';
import { useQuery } from '@apollo/client';
import { Task, CreateTaskInput, Workflow, LEGACY_STATUSES } from '../types';
import { GET_WORKFLOWS } from '../graphql/queries';

interface TaskFormProps {
  onSubmit: (input: CreateTaskInput) => Promise<void>;
  initialData: Task | null;
  onCancel?: () => void;
}

interface WorkflowsData {
  workflows: Workflow[];
}

export function TaskForm({ onSubmit, initialData, onCancel }: TaskFormProps): JSX.Element {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('TODO');
  const [workflowId, setWorkflowId] = useState('');

  const { data: wfData } = useQuery<WorkflowsData>(GET_WORKFLOWS);
  const workflows = wfData?.workflows || [];

  const selectedWorkflow = workflows.find(w => w.id === workflowId);
  const availableStatuses = selectedWorkflow ? selectedWorkflow.statuses : LEGACY_STATUSES;

  useEffect(() => {
    if (initialData) {
      setTitle(initialData.title);
      setDescription(initialData.description || '');
      setStatus(initialData.status);
      setWorkflowId(initialData.workflowId || '');
    } else {
      setTitle('');
      setDescription('');
      setStatus('TODO');
      setWorkflowId('');
    }
  }, [initialData]);

  useEffect(() => {
    if (selectedWorkflow && !initialData) {
      setStatus(selectedWorkflow.initialStatus);
    }
  }, [selectedWorkflow, initialData]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    if (!title.trim()) return;
    const input: CreateTaskInput = {
      title: title.trim(),
      description: description.trim(),
      status,
    };
    if (workflowId) input.workflowId = workflowId;
    onSubmit(input);
    if (!initialData) {
      setTitle('');
      setDescription('');
      setStatus(selectedWorkflow?.initialStatus || 'TODO');
    }
  };

  return (
    <form className="task-form" onSubmit={handleSubmit}>
      <input
        type="text"
        placeholder="Task title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        required
      />
      <textarea
        placeholder="Description (optional)"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      <select value={workflowId} onChange={(e) => setWorkflowId(e.target.value)}>
        <option value="">No Workflow (legacy)</option>
        {workflows.map(w => (
          <option key={w.id} value={w.id}>{w.name}</option>
        ))}
      </select>
      <select value={status} onChange={(e) => setStatus(e.target.value)}>
        {availableStatuses.map(s => (
          <option key={s} value={s}>{s}</option>
        ))}
      </select>
      <button type="submit">{initialData ? 'Update Task' : 'Add Task'}</button>
      {onCancel && (
        <button type="button" onClick={onCancel} style={{ marginLeft: 10, background: '#95a5a6' }}>
          Cancel
        </button>
      )}
    </form>
  );
}
```

- [ ] **Step 2: Replace client/src/components/TaskItem.tsx**

```tsx
import { useQuery } from '@apollo/client';
import { Task, LEGACY_STATUSES } from '../types';
import { GET_VALID_TRANSITIONS } from '../graphql/queries';

interface TaskItemProps {
  task: Task;
  onEdit: () => void;
  onDelete: () => void;
  onStatusChange: (status: string) => void;
}

export function TaskItem({ task, onEdit, onDelete, onStatusChange }: TaskItemProps): JSX.Element {
  const { data } = useQuery<{ validTransitions: string[] }>(GET_VALID_TRANSITIONS, {
    variables: { taskId: task.id },
  });

  const transitions = data?.validTransitions || LEGACY_STATUSES;

  return (
    <li className="task-item">
      <div>
        <h3>{task.title}</h3>
        {task.description && <p>{task.description}</p>}
        <span className={`status ${task.status.toLowerCase().replace(/ /g, '_')}`}>
          {task.status}
        </span>
      </div>
      <div className="task-actions">
        <select
          value={task.status}
          onChange={(e) => onStatusChange(e.target.value)}
          disabled={transitions.length === 0}
          title={transitions.length === 0 ? 'No available transitions' : ''}
        >
          <option value={task.status} disabled>{task.status}</option>
          {transitions
            .filter(s => s !== task.status)
            .map(s => <option key={s} value={s}>{s}</option>)
          }
        </select>
        <button onClick={onEdit}>Edit</button>
        <button className="delete" onClick={onDelete}>Delete</button>
      </div>
    </li>
  );
}
```

- [ ] **Step 3: Verify client compiles**

```bash
cd client && npx tsc --noEmit
```

Expected: 0 errors

- [ ] **Step 4: Commit**

```bash
git add client/src/components/TaskForm.tsx client/src/components/TaskItem.tsx
git commit -m "feat: dynamic status dropdown from workflow validTransitions"
```

---

## Task 8: Workflow CSS

**Files:**
- Create: `client/src/styles/workflow.css`

- [ ] **Step 1: Create client/src/styles/workflow.css**

```css
/* Workflow Editor Layout */
.workflow-editor-page {
  display: flex;
  flex-direction: column;
  height: calc(100vh - 120px);
}

.workflow-toolbar {
  display: flex;
  gap: 10px;
  align-items: center;
  padding: 10px 0;
  border-bottom: 1px solid #ddd;
  margin-bottom: 10px;
}

.workflow-toolbar input {
  padding: 8px 12px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 14px;
}

.workflow-toolbar input:first-of-type {
  font-weight: 600;
  font-size: 16px;
  width: 250px;
}

.workflow-toolbar button {
  padding: 8px 16px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
}

.workflow-toolbar .save-btn {
  background: #10b981;
  color: #fff;
}

.workflow-toolbar .back-btn {
  background: #6b7280;
  color: #fff;
}

.workflow-canvas-container {
  display: flex;
  flex: 1;
  gap: 0;
  border: 1px solid #ddd;
  border-radius: 8px;
  overflow: hidden;
}

/* Node Palette (Left Sidebar) */
.node-palette {
  width: 180px;
  background: #f9fafb;
  border-right: 1px solid #ddd;
  padding: 12px;
  overflow-y: auto;
}

.node-palette h3 {
  font-size: 13px;
  color: #6b7280;
  text-transform: uppercase;
  margin-bottom: 10px;
}

.palette-item {
  padding: 8px 12px;
  margin-bottom: 6px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 500;
  cursor: grab;
  text-align: center;
  border: 1px solid #e5e7eb;
  user-select: none;
}

.palette-item:active {
  cursor: grabbing;
}

.palette-item.start { background: #d1fae5; color: #065f46; border-color: #10b981; }
.palette-item.end { background: #fee2e2; color: #991b1b; border-color: #ef4444; }
.palette-item.status { background: #dbeafe; color: #1e40af; border-color: #3b82f6; }
.palette-item.condition { background: #fef3c7; color: #92400e; border-color: #f59e0b; }
.palette-item.gate { background: #ede9fe; color: #5b21b6; border-color: #8b5cf6; }

/* React Flow Canvas */
.react-flow-canvas {
  flex: 1;
}

/* Config Panel (Right Sidebar) */
.node-config-panel {
  width: 240px;
  background: #f9fafb;
  border-left: 1px solid #ddd;
  padding: 12px;
  overflow-y: auto;
}

.node-config-panel h3 {
  font-size: 14px;
  margin-bottom: 12px;
}

.node-config-panel label {
  display: block;
  font-size: 12px;
  font-weight: 600;
  color: #6b7280;
  margin-bottom: 4px;
  margin-top: 10px;
}

.node-config-panel input,
.node-config-panel select {
  width: 100%;
  padding: 6px 8px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 13px;
}

/* Custom Node Styles */
.workflow-node {
  padding: 10px 16px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 500;
  min-width: 80px;
  text-align: center;
  box-shadow: 0 1px 3px rgba(0,0,0,0.1);
}

.workflow-node.start-node {
  background: #10b981;
  color: #fff;
  border-radius: 50%;
  width: 60px;
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.workflow-node.end-node {
  background: #ef4444;
  color: #fff;
  border-radius: 50%;
  width: 60px;
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 3px double #fff;
  outline: 2px solid #ef4444;
}

.workflow-node.status-node {
  background: #3b82f6;
  color: #fff;
  border-radius: 8px;
}

.workflow-node.condition-node {
  background: #f59e0b;
  color: #fff;
  transform: rotate(45deg);
  width: 70px;
  height: 70px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.workflow-node.condition-node .label {
  transform: rotate(-45deg);
  font-size: 11px;
}

.workflow-node.gate-node {
  background: #8b5cf6;
  color: #fff;
  border-radius: 6px;
  font-weight: 700;
  font-size: 14px;
}

/* Workflow List Page */
.workflow-list {
  list-style: none;
}

.workflow-list-item {
  background: #fff;
  padding: 15px 20px;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  margin-bottom: 10px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.workflow-list-item h3 {
  margin-bottom: 4px;
}

.workflow-list-item .statuses {
  font-size: 13px;
  color: #6b7280;
}

.workflow-list-item .actions button {
  background: none;
  border: 1px solid #ddd;
  padding: 6px 12px;
  margin-left: 8px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 13px;
}
```

- [ ] **Step 2: Import in client/src/index.tsx** — add `import './styles/workflow.css';` after the global.css import.

- [ ] **Step 3: Commit**

```bash
git add client/src/styles/workflow.css client/src/index.tsx
git commit -m "feat: add workflow editor CSS styles"
```

---

## Task 9: Custom React Flow Nodes

**Files:**
- Create: `client/src/components/workflow/nodes/StartNode.tsx`
- Create: `client/src/components/workflow/nodes/EndNode.tsx`
- Create: `client/src/components/workflow/nodes/StatusNode.tsx`
- Create: `client/src/components/workflow/nodes/ConditionNode.tsx`
- Create: `client/src/components/workflow/nodes/GateNode.tsx`
- Create: `client/src/components/workflow/edges/BooleanEdge.tsx`

- [ ] **Step 1: Create client/src/components/workflow/nodes/StartNode.tsx**

```tsx
import { Handle, Position, NodeProps } from 'reactflow';

export function StartNode({ data }: NodeProps) {
  return (
    <div className="workflow-node start-node">
      {data.label || 'Start'}
      <Handle type="source" position={Position.Right} />
    </div>
  );
}
```

- [ ] **Step 2: Create client/src/components/workflow/nodes/EndNode.tsx**

```tsx
import { Handle, Position, NodeProps } from 'reactflow';

export function EndNode({ data }: NodeProps) {
  return (
    <div className="workflow-node end-node">
      {data.label || 'End'}
      <Handle type="target" position={Position.Left} />
    </div>
  );
}
```

- [ ] **Step 3: Create client/src/components/workflow/nodes/StatusNode.tsx**

```tsx
import { Handle, Position, NodeProps } from 'reactflow';

export function StatusNode({ data }: NodeProps) {
  return (
    <div className="workflow-node status-node">
      <Handle type="target" position={Position.Left} />
      {data.label || 'Status'}
      <Handle type="source" position={Position.Right} />
    </div>
  );
}
```

- [ ] **Step 4: Create client/src/components/workflow/nodes/ConditionNode.tsx**

```tsx
import { Handle, Position, NodeProps } from 'reactflow';

export function ConditionNode({ data }: NodeProps) {
  const label = data.field
    ? `${data.field} ${data.operator} ${data.value}`
    : data.label || 'Condition';

  return (
    <div className="workflow-node condition-node">
      <Handle type="target" position={Position.Left} />
      <div className="label">{label}</div>
      <Handle type="source" position={Position.Right} id="true" style={{ top: '30%' }} />
      <Handle type="source" position={Position.Right} id="false" style={{ top: '70%' }} />
    </div>
  );
}
```

- [ ] **Step 5: Create client/src/components/workflow/nodes/GateNode.tsx**

This single component handles all 7 gate types (AND, OR, NOT, XOR, NAND, NOR, XNOR).

```tsx
import { Handle, Position, NodeProps } from 'reactflow';

const GATE_LABELS: Record<string, string> = {
  and: 'AND',
  or: 'OR',
  not: 'NOT',
  xor: 'XOR',
  nand: 'NAND',
  nor: 'NOR',
  xnor: 'XNOR',
};

export function GateNode({ data, type }: NodeProps) {
  const gateType = (type || 'and').replace('Gate', '');
  const label = GATE_LABELS[gateType] || data.label || gateType.toUpperCase();
  const isSingleInput = gateType === 'not';

  return (
    <div className="workflow-node gate-node">
      <Handle type="target" position={Position.Left} id="in-0" style={{ top: isSingleInput ? '50%' : '30%' }} />
      {!isSingleInput && (
        <Handle type="target" position={Position.Left} id="in-1" style={{ top: '70%' }} />
      )}
      {label}
      <Handle type="source" position={Position.Right} />
    </div>
  );
}
```

- [ ] **Step 6: Create client/src/components/workflow/edges/BooleanEdge.tsx**

```tsx
import { BaseEdge, EdgeProps, getBezierPath } from 'reactflow';

export function BooleanEdge(props: EdgeProps) {
  const { sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition } = props;
  const [edgePath] = getBezierPath({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition });

  return (
    <BaseEdge
      path={edgePath}
      style={{ stroke: '#6b7280', strokeWidth: 2 }}
      {...props}
    />
  );
}
```

- [ ] **Step 7: Commit**

```bash
git add client/src/components/workflow/
git commit -m "feat: add custom react-flow node and edge components"
```

---

## Task 10: NodePalette & NodeConfigPanel

**Files:**
- Create: `client/src/components/workflow/NodePalette.tsx`
- Create: `client/src/components/workflow/NodeConfigPanel.tsx`

- [ ] **Step 1: Create client/src/components/workflow/NodePalette.tsx**

```tsx
import { DragEvent } from 'react';

const NODE_TYPES = [
  { type: 'start', label: 'Start', className: 'start' },
  { type: 'end', label: 'End', className: 'end' },
  { type: 'status', label: 'Status', className: 'status' },
  { type: 'condition', label: 'Condition', className: 'condition' },
  { type: 'and', label: 'AND Gate', className: 'gate' },
  { type: 'or', label: 'OR Gate', className: 'gate' },
  { type: 'not', label: 'NOT Gate', className: 'gate' },
  { type: 'xor', label: 'XOR Gate', className: 'gate' },
  { type: 'nand', label: 'NAND Gate', className: 'gate' },
  { type: 'nor', label: 'NOR Gate', className: 'gate' },
  { type: 'xnor', label: 'XNOR Gate', className: 'gate' },
];

export function NodePalette() {
  const onDragStart = (e: DragEvent, nodeType: string) => {
    e.dataTransfer.setData('application/reactflow-type', nodeType);
    e.dataTransfer.effectAllowed = 'move';
  };

  return (
    <div className="node-palette">
      <h3>Nodes</h3>
      {NODE_TYPES.map(({ type, label, className }) => (
        <div
          key={type}
          className={`palette-item ${className}`}
          draggable
          onDragStart={(e) => onDragStart(e, type)}
        >
          {label}
        </div>
      ))}
    </div>
  );
}
```

- [ ] **Step 2: Create client/src/components/workflow/NodeConfigPanel.tsx**

```tsx
import { Node } from 'reactflow';
import { WorkflowNodeData } from '../../types';

interface Props {
  node: Node<WorkflowNodeData> | null;
  onUpdate: (id: string, data: Partial<WorkflowNodeData>) => void;
}

export function NodeConfigPanel({ node, onUpdate }: Props) {
  if (!node) {
    return (
      <div className="node-config-panel">
        <p style={{ color: '#9ca3af', fontSize: 13 }}>Select a node to configure</p>
      </div>
    );
  }

  const { id, type, data } = node;

  return (
    <div className="node-config-panel">
      <h3>{type?.toUpperCase()} Node</h3>

      {(type === 'status' || type === 'start' || type === 'end') && (
        <>
          <label>Label</label>
          <input
            value={data.label || ''}
            onChange={(e) => onUpdate(id, { label: e.target.value })}
          />
        </>
      )}

      {type === 'condition' && (
        <>
          <label>Condition Type</label>
          <select
            value={data.conditionType || ''}
            onChange={(e) => onUpdate(id, { conditionType: e.target.value as 'field' | 'taskStatus' })}
          >
            <option value="">Select...</option>
            <option value="field">Task Field</option>
            <option value="taskStatus">Other Task Status</option>
          </select>

          {data.conditionType === 'field' && (
            <>
              <label>Field Name</label>
              <input
                value={data.field || ''}
                onChange={(e) => onUpdate(id, { field: e.target.value })}
                placeholder="e.g. priority"
              />
              <label>Operator</label>
              <select
                value={data.operator || '=='}
                onChange={(e) => onUpdate(id, { operator: e.target.value })}
              >
                <option value="==">==</option>
                <option value="!=">!=</option>
                <option value=">">&gt;</option>
                <option value="<">&lt;</option>
                <option value=">=">&gt;=</option>
                <option value="<=">&lt;=</option>
              </select>
              <label>Value</label>
              <input
                value={data.value || ''}
                onChange={(e) => onUpdate(id, { value: e.target.value })}
                placeholder="e.g. high"
              />
            </>
          )}

          {data.conditionType === 'taskStatus' && (
            <>
              <label>Target Task ID</label>
              <input
                value={data.targetTaskId || ''}
                onChange={(e) => onUpdate(id, { targetTaskId: e.target.value })}
                placeholder="Task ID"
              />
              <label>Expected Status</label>
              <input
                value={data.targetStatus || ''}
                onChange={(e) => onUpdate(id, { targetStatus: e.target.value })}
                placeholder="e.g. Done"
              />
            </>
          )}
        </>
      )}

      {['and', 'or', 'not', 'xor', 'nand', 'nor', 'xnor'].includes(type || '') && (
        <p style={{ color: '#9ca3af', fontSize: 13, marginTop: 10 }}>
          Logic is determined by connections. Connect condition or gate outputs to this gate's inputs.
        </p>
      )}
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add client/src/components/workflow/NodePalette.tsx client/src/components/workflow/NodeConfigPanel.tsx
git commit -m "feat: add NodePalette drag source and NodeConfigPanel"
```

---

## Task 11: WorkflowEditor & WorkflowToolbar

**Files:**
- Create: `client/src/components/workflow/WorkflowEditor.tsx`
- Create: `client/src/components/workflow/WorkflowToolbar.tsx`

- [ ] **Step 1: Create client/src/components/workflow/WorkflowToolbar.tsx**

```tsx
interface Props {
  name: string;
  description: string;
  onNameChange: (name: string) => void;
  onDescriptionChange: (desc: string) => void;
  onSave: () => void;
  saving: boolean;
}

export function WorkflowToolbar({ name, description, onNameChange, onDescriptionChange, onSave, saving }: Props) {
  return (
    <div className="workflow-toolbar">
      <input
        placeholder="Workflow name"
        value={name}
        onChange={(e) => onNameChange(e.target.value)}
      />
      <input
        placeholder="Description (optional)"
        value={description}
        onChange={(e) => onDescriptionChange(e.target.value)}
        style={{ flex: 1 }}
      />
      <button className="save-btn" onClick={onSave} disabled={saving || !name.trim()}>
        {saving ? 'Saving...' : 'Save'}
      </button>
      <button className="back-btn" onClick={() => (window.location.hash = '#/workflows')}>
        Back
      </button>
    </div>
  );
}
```

- [ ] **Step 2: Create client/src/components/workflow/WorkflowEditor.tsx**

```tsx
import { useCallback, useRef, useState, DragEvent } from 'react';
import ReactFlow, {
  Node,
  Edge,
  addEdge,
  Connection,
  useNodesState,
  useEdgesState,
  Controls,
  Background,
  ReactFlowProvider,
  ReactFlowInstance,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { WorkflowNodeData } from '../../types';
import { NodePalette } from './NodePalette';
import { NodeConfigPanel } from './NodeConfigPanel';
import { StartNode } from './nodes/StartNode';
import { EndNode } from './nodes/EndNode';
import { StatusNode } from './nodes/StatusNode';
import { ConditionNode } from './nodes/ConditionNode';
import { GateNode } from './nodes/GateNode';
import { BooleanEdge } from './edges/BooleanEdge';

const nodeTypes = {
  start: StartNode,
  end: EndNode,
  status: StatusNode,
  condition: ConditionNode,
  and: GateNode,
  or: GateNode,
  not: GateNode,
  xor: GateNode,
  nand: GateNode,
  nor: GateNode,
  xnor: GateNode,
};

const edgeTypes = {
  boolean: BooleanEdge,
};

const DEFAULT_LABELS: Record<string, string> = {
  start: 'Start',
  end: 'End',
  status: 'New Status',
  condition: 'Condition',
  and: 'AND',
  or: 'OR',
  not: 'NOT',
  xor: 'XOR',
  nand: 'NAND',
  nor: 'NOR',
  xnor: 'XNOR',
};

interface Props {
  initialNodes: Node<WorkflowNodeData>[];
  initialEdges: Edge[];
  onNodesChange: (nodes: Node<WorkflowNodeData>[]) => void;
  onEdgesChange: (edges: Edge[]) => void;
}

let nodeId = 0;
function getNextId() {
  return `node_${++nodeId}_${Date.now()}`;
}

export function WorkflowEditor({ initialNodes, initialEdges, onNodesChange, onEdgesChange }: Props) {
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const [rfInstance, setRfInstance] = useState<ReactFlowInstance | null>(null);
  const [nodes, setNodes, onNodesStateChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesStateChange] = useEdgesState(initialEdges);
  const [selectedNode, setSelectedNode] = useState<Node<WorkflowNodeData> | null>(null);

  const onConnect = useCallback(
    (params: Connection) => {
      setEdges((eds) => {
        const newEdges = addEdge({ ...params, type: 'boolean' }, eds);
        onEdgesChange(newEdges);
        return newEdges;
      });
    },
    [setEdges, onEdgesChange]
  );

  const onDragOver = useCallback((e: DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (e: DragEvent) => {
      e.preventDefault();
      const type = e.dataTransfer.getData('application/reactflow-type');
      if (!type || !rfInstance || !reactFlowWrapper.current) return;

      const bounds = reactFlowWrapper.current.getBoundingClientRect();
      const position = rfInstance.screenToFlowPosition({
        x: e.clientX - bounds.left,
        y: e.clientY - bounds.top,
      });

      const newNode: Node<WorkflowNodeData> = {
        id: getNextId(),
        type,
        position,
        data: { label: DEFAULT_LABELS[type] || type },
      };

      setNodes((nds) => {
        const updated = [...nds, newNode];
        onNodesChange(updated);
        return updated;
      });
    },
    [rfInstance, setNodes, onNodesChange]
  );

  const handleNodeClick = useCallback((_: unknown, node: Node) => {
    setSelectedNode(node as Node<WorkflowNodeData>);
  }, []);

  const handlePaneClick = useCallback(() => {
    setSelectedNode(null);
  }, []);

  const handleNodeDataUpdate = useCallback(
    (nodeId: string, dataUpdate: Partial<WorkflowNodeData>) => {
      setNodes((nds) => {
        const updated = nds.map((n) =>
          n.id === nodeId ? { ...n, data: { ...n.data, ...dataUpdate } } : n
        );
        onNodesChange(updated);
        // Update selectedNode to reflect changes
        const updatedNode = updated.find(n => n.id === nodeId);
        if (updatedNode) setSelectedNode(updatedNode as Node<WorkflowNodeData>);
        return updated;
      });
    },
    [setNodes, onNodesChange]
  );

  const handleNodesChange = useCallback(
    (changes: Parameters<typeof onNodesStateChange>[0]) => {
      onNodesStateChange(changes);
      // We sync via the setNodes callback above for adds; for moves/deletes, sync here
      setTimeout(() => {
        if (rfInstance) {
          const currentNodes = rfInstance.getNodes();
          onNodesChange(currentNodes as Node<WorkflowNodeData>[]);
        }
      }, 0);
    },
    [onNodesStateChange, rfInstance, onNodesChange]
  );

  const handleEdgesChange = useCallback(
    (changes: Parameters<typeof onEdgesStateChange>[0]) => {
      onEdgesStateChange(changes);
      setTimeout(() => {
        if (rfInstance) {
          onEdgesChange(rfInstance.getEdges());
        }
      }, 0);
    },
    [onEdgesStateChange, rfInstance, onEdgesChange]
  );

  return (
    <div className="workflow-canvas-container">
      <NodePalette />
      <div className="react-flow-canvas" ref={reactFlowWrapper}>
        <ReactFlowProvider>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={handleNodesChange}
            onEdgesChange={handleEdgesChange}
            onConnect={onConnect}
            onInit={setRfInstance}
            onDrop={onDrop}
            onDragOver={onDragOver}
            onNodeClick={handleNodeClick}
            onPaneClick={handlePaneClick}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            fitView
          >
            <Controls />
            <Background />
          </ReactFlow>
        </ReactFlowProvider>
      </div>
      <NodeConfigPanel node={selectedNode} onUpdate={handleNodeDataUpdate} />
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add client/src/components/workflow/WorkflowEditor.tsx client/src/components/workflow/WorkflowToolbar.tsx
git commit -m "feat: add WorkflowEditor canvas with drag-drop and WorkflowToolbar"
```

---

## Task 12: WorkflowEditorPage & WorkflowListPage

**Files:**
- Replace: `client/src/pages/WorkflowEditorPage.tsx`
- Replace: `client/src/pages/WorkflowListPage.tsx`

- [ ] **Step 1: Replace client/src/pages/WorkflowEditorPage.tsx**

```tsx
import { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@apollo/client';
import { Node, Edge } from 'reactflow';
import { WorkflowNodeData } from '../types';
import { GET_WORKFLOW, CREATE_WORKFLOW, UPDATE_WORKFLOW, GET_WORKFLOWS } from '../graphql/queries';
import { WorkflowToolbar } from '../components/workflow/WorkflowToolbar';
import { WorkflowEditor } from '../components/workflow/WorkflowEditor';
import '../styles/workflow.css';

interface Props {
  workflowId?: string;
}

export function WorkflowEditorPage({ workflowId }: Props): JSX.Element {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [nodes, setNodes] = useState<Node<WorkflowNodeData>[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [loaded, setLoaded] = useState(!workflowId);

  const { data } = useQuery(GET_WORKFLOW, {
    variables: { id: workflowId },
    skip: !workflowId,
  });

  const [createWorkflow, { loading: creating }] = useMutation(CREATE_WORKFLOW, {
    refetchQueries: [{ query: GET_WORKFLOWS }],
  });

  const [updateWorkflow, { loading: updating }] = useMutation(UPDATE_WORKFLOW, {
    refetchQueries: [{ query: GET_WORKFLOWS }],
  });

  useEffect(() => {
    if (data?.workflow && !loaded) {
      const wf = data.workflow;
      setName(wf.name);
      setDescription(wf.description || '');
      setNodes(
        wf.nodes.map((n: WorkflowNodeData & { id: string; type: string; position: { x: number; y: number } }) => ({
          id: n.id,
          type: n.type,
          position: n.position,
          data: n.data || { label: n.type },
        }))
      );
      setEdges(wf.edges);
      setLoaded(true);
    }
  }, [data, loaded]);

  const handleSave = async () => {
    const serializedNodes = nodes.map(n => ({
      id: n.id,
      type: n.type,
      position: n.position,
      data: n.data,
    }));
    const serializedEdges = edges.map(e => ({
      id: e.id,
      source: e.source,
      target: e.target,
      sourceHandle: e.sourceHandle || null,
      targetHandle: e.targetHandle || null,
    }));

    const input = {
      name,
      description,
      nodes: serializedNodes,
      edges: serializedEdges,
    };

    if (workflowId) {
      await updateWorkflow({ variables: { id: workflowId, input } });
    } else {
      const result = await createWorkflow({ variables: { input } });
      window.location.hash = `#/workflows/${result.data.createWorkflow.id}`;
    }
  };

  return (
    <div className="workflow-editor-page">
      <WorkflowToolbar
        name={name}
        description={description}
        onNameChange={setName}
        onDescriptionChange={setDescription}
        onSave={handleSave}
        saving={creating || updating}
      />
      <WorkflowEditor
        initialNodes={nodes}
        initialEdges={edges}
        onNodesChange={setNodes}
        onEdgesChange={setEdges}
      />
    </div>
  );
}
```

- [ ] **Step 2: Replace client/src/pages/WorkflowListPage.tsx**

```tsx
import { useQuery, useMutation } from '@apollo/client';
import { GET_WORKFLOWS, DELETE_WORKFLOW } from '../graphql/queries';
import { Workflow } from '../types';

interface WorkflowsData {
  workflows: Workflow[];
}

export function WorkflowListPage(): JSX.Element {
  const { loading, error, data } = useQuery<WorkflowsData>(GET_WORKFLOWS);
  const [deleteWorkflow] = useMutation(DELETE_WORKFLOW, {
    refetchQueries: [{ query: GET_WORKFLOWS }],
  });

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h2>Workflows</h2>
        <a
          href="#/workflows/new"
          style={{
            background: '#3498db',
            color: '#fff',
            padding: '8px 16px',
            borderRadius: 4,
            textDecoration: 'none',
            fontSize: 14,
          }}
        >
          + New Workflow
        </a>
      </div>

      {loading && <p className="loading">Loading workflows...</p>}
      {error && <p className="error">Error: {error.message}</p>}

      {data && (
        <ul className="workflow-list">
          {data.workflows.map((wf) => (
            <li key={wf.id} className="workflow-list-item">
              <div>
                <h3>
                  <a href={`#/workflows/${wf.id}`} style={{ textDecoration: 'none', color: '#2c3e50' }}>
                    {wf.name}
                  </a>
                </h3>
                {wf.description && <p style={{ color: '#666', fontSize: 14 }}>{wf.description}</p>}
                <p className="statuses">
                  Statuses: {wf.statuses.join(' → ')}
                </p>
              </div>
              <div className="actions">
                <a href={`#/workflows/${wf.id}`}>
                  <button>Edit</button>
                </a>
                <button
                  className="delete"
                  onClick={() => deleteWorkflow({ variables: { id: wf.id } })}
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
          {data.workflows.length === 0 && (
            <p style={{ color: '#888', textAlign: 'center', padding: 40 }}>
              No workflows yet. Create one to define custom task status flows.
            </p>
          )}
        </ul>
      )}
    </>
  );
}
```

- [ ] **Step 3: Verify full client compiles**

```bash
cd client && npx tsc --noEmit
```

Expected: 0 errors

- [ ] **Step 4: Test Webpack build**

```bash
cd client && npx webpack --mode production 2>&1 | tail -3
```

Expected: `compiled with N warnings` (no errors)

- [ ] **Step 5: Commit**

```bash
git add client/src/pages/
git commit -m "feat: implement WorkflowEditorPage and WorkflowListPage"
```

---

## Task 13: End-to-End Verification

- [ ] **Step 1: Verify server TypeScript compiles cleanly**

```bash
cd server && npx tsc --noEmit
```

Expected: 0 errors

- [ ] **Step 2: Verify client TypeScript compiles cleanly**

```bash
cd client && npx tsc --noEmit
```

Expected: 0 errors

- [ ] **Step 3: Verify client Webpack builds**

```bash
cd client && npx webpack --mode production 2>&1 | tail -3
```

Expected: compiled successfully

- [ ] **Step 4: Clean up build artifacts**

```bash
rm -rf client/dist
```

- [ ] **Step 5: Final commit**

```bash
git add -A
git commit -m "feat: complete workflow logic engine with react-flow editor

- Graph-walk engine evaluates AND/OR/NOT/XOR/NAND/NOR/XNOR gates
- Condition nodes check task fields or other tasks' statuses
- Drag-and-drop flowchart builder with react-flow
- Workflows saved to Firestore via GraphQL
- Dynamic status dropdown shows only valid transitions
- Backward compatible: tasks without workflow use legacy TODO/IN_PROGRESS/DONE"
```

---

## Manual Testing Checklist

After running `npm run dev`:

1. Navigate to `#/workflows` → see empty list
2. Click "+ New Workflow" → blank canvas loads
3. Drag Start, 2x Status ("Open", "Done"), End onto canvas
4. Connect: Start → Open → Done → End
5. Enter name "Simple Flow", save → redirects to edit page with ID
6. Navigate to `#/tasks` → create task with "Simple Flow" workflow
7. Task starts at "Open" (initialStatus)
8. Status dropdown shows "Done" as only option → select it → task moves to Done
9. Create a workflow with a Condition node (priority == high) and AND gate
10. Create a task with that workflow, set fields.priority = "high" → verify transitions
11. Create a legacy task (no workflow) → verify TODO/IN_PROGRESS/DONE still works
