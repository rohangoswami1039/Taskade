# Workflow Logic Engine & Flowchart Builder — Design Spec

**Date:** 2026-06-18
**Status:** Approved

## Context

Taskade currently has 3 hardcoded task statuses (TODO, IN_PROGRESS, DONE) with free-form cycling. Users need the ability to define custom workflows with boolean logic gates that control how tasks transition between statuses. The system must support multiple named workflows, drag-and-drop flowchart creation using react-flow, and persist everything to Firestore.

## Architecture Overview

**Approach: Graph-Walk Engine** — The react-flow graph is both the visual representation AND the execution model. What the user draws is what the engine evaluates. No translation layer.

### System Flow

```
User creates workflow in react-flow editor
  → Serialized (nodes + edges) → GraphQL mutation → Firestore

Task requests status change
  → Server loads workflow graph
  → Engine walks graph from current status node
  → Evaluates conditions and gates along each path
  → Returns valid next statuses (or rejects invalid transition)
```

## 1. Firestore Data Model

### 1.1 Workflows Collection (`workflows`)

```typescript
interface Workflow {
  id: string;
  name: string;                // "Bug Workflow", "Feature Workflow"
  description: string;
  nodes: WorkflowNode[];       // react-flow nodes serialized
  edges: WorkflowEdge[];       // react-flow edges serialized
  statuses: string[];          // derived: all Status node labels
  initialStatus: string;       // status connected to Start node
  terminalStatuses: string[];  // statuses connected to End nodes
  createdAt: string;
  updatedAt: string;
}
```

### 1.2 Workflow Node

```typescript
interface WorkflowNode {
  id: string;
  type: 'start' | 'end' | 'status' | 'condition'
      | 'and' | 'or' | 'not' | 'xor' | 'nand' | 'nor' | 'xnor';
  position: { x: number; y: number };
  data: {
    label: string;
    // Condition nodes only:
    conditionType?: 'field' | 'taskStatus';
    field?: string;             // e.g., "priority", "assignee"
    operator?: '==' | '!=' | '>' | '<' | '>=' | '<=';
    value?: string;             // e.g., "high"
    targetTaskId?: string;      // for cross-task status checks
    targetStatus?: string;      // e.g., "Done"
  };
}
```

### 1.3 Workflow Edge

```typescript
interface WorkflowEdge {
  id: string;
  source: string;
  target: string;
  sourceHandle?: string;
  targetHandle?: string;
}
```

### 1.4 Updated Task

```typescript
interface Task {
  id: string;
  title: string;
  description: string;
  status: string;                      // dynamic — from workflow
  workflowId: string;                  // which workflow governs this task
  fields: Record<string, string>;      // custom fields for condition evaluation
  createdAt: string;
  updatedAt: string;
}
```

## 2. Graph-Walk Logic Engine

### 2.1 Execution Flow

1. Load the task's workflow (nodes + edges) from Firestore
2. Find the Status node matching the task's current status
3. Follow all outgoing edges from that Status node
4. For each path, evaluate gates/conditions encountered:
   - **Condition node** → evaluate against task fields or other task statuses
   - **Gate node** → collect all incoming edge results, apply boolean logic
5. If a path resolves to `true`, the Status node at the end is a valid transition
6. Return all valid next statuses

### 2.2 Gate Evaluation

| Gate | Logic | Example |
|------|-------|---------|
| AND | All inputs true | Code Review Done AND QA Done → Deploy |
| OR | Any input true | Priority High OR SLA Breached → Escalated |
| NOT | Invert single input | NOT Approved → Rejected |
| XOR | Exactly one input true | Either A or B but not both |
| NAND | NOT AND | At least one input false |
| NOR | NOT OR | No inputs true |
| XNOR | Inputs are same | Both true or both false |

```typescript
function evaluateGate(type: string, inputs: boolean[]): boolean {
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
```

### 2.3 Condition Evaluation

```typescript
function evaluateCondition(
  node: WorkflowNode,
  task: Task,
  allTasks: Task[]
): boolean {
  if (node.data.conditionType === 'field') {
    const fieldValue = task.fields[node.data.field!];
    return compare(fieldValue, node.data.operator!, node.data.value!);
  }
  if (node.data.conditionType === 'taskStatus') {
    const target = allTasks.find(t => t.id === node.data.targetTaskId);
    return target?.status === node.data.targetStatus;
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
```

### 2.4 Cycle Protection

- Max traversal depth: 50 nodes per path
- Visited-node set per traversal to prevent infinite loops
- Cycle detection returns `false` for that path

### 2.5 Server Integration

- **`getValidTransitions(taskId)`** — new query. Walks the graph, returns valid next statuses.
- **`updateTask` mutation** — enhanced to validate the requested status is a valid transition before allowing it. Rejects invalid moves with descriptive error.

## 3. GraphQL Schema Changes

### 3.1 New Workflow Types

```graphql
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
```

Note: `nodes` and `edges` use GraphQL `JSON` scalar (via `graphql-type-json`) because they are deeply nested dynamic structures. Parsing them into individual GraphQL types adds complexity with no benefit since they are always read/written as a whole.

### 3.2 New Queries & Mutations

```graphql
extend type Query {
  workflows: [Workflow!]!
  workflow(id: ID!): Workflow
  validTransitions(taskId: ID!): [String!]!
}

extend type Mutation {
  createWorkflow(input: CreateWorkflowInput!): Workflow!
  updateWorkflow(id: ID!, input: UpdateWorkflowInput!): Workflow!
  deleteWorkflow(id: ID!): Boolean!
}
```

### 3.3 Updated Task Type

```graphql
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
```

**Breaking change:** `status` changes from `TaskStatus` enum to `String`. Tasks without a workflow default to the legacy 3-status behavior.

## 4. Frontend Architecture

### 4.1 New Dependencies

- `reactflow` — flowchart canvas, drag-and-drop, node/edge management
- `graphql-type-json` — JSON scalar for GraphQL (server-side)

### 4.2 File Structure

```
client/src/
├── App.tsx                          # router: /tasks, /workflows, /workflows/:id
├── pages/
│   ├── TasksPage.tsx                # task list (extracted from current App.tsx)
│   ├── WorkflowListPage.tsx         # list all workflows
│   └── WorkflowEditorPage.tsx       # react-flow editor wrapper
├── components/
│   ├── TaskForm.tsx                 # updated: workflow picker + dynamic status
│   ├── TaskItem.tsx                 # updated: dynamic status dropdown from validTransitions
│   └── workflow/
│       ├── WorkflowEditor.tsx       # react-flow canvas + event handlers
│       ├── WorkflowToolbar.tsx      # name, description, save/delete buttons
│       ├── NodePalette.tsx          # left sidebar, draggable node types
│       ├── NodeConfigPanel.tsx      # right panel: edit selected node's properties
│       ├── nodes/
│       │   ├── StartNode.tsx
│       │   ├── EndNode.tsx
│       │   ├── StatusNode.tsx
│       │   ├── ConditionNode.tsx
│       │   ├── AndGateNode.tsx
│       │   ├── OrGateNode.tsx
│       │   ├── NotGateNode.tsx
│       │   ├── XorGateNode.tsx
│       │   ├── NandGateNode.tsx
│       │   ├── NorGateNode.tsx
│       │   └── XnorGateNode.tsx
│       └── edges/
│           └── BooleanEdge.tsx
├── graphql/
│   ├── client.ts                    # unchanged
│   └── queries.ts                   # add workflow queries/mutations
├── types/
│   └── index.ts                     # add Workflow, WorkflowNode, WorkflowEdge types
└── styles/
    ├── global.css                   # unchanged
    └── workflow.css                 # workflow editor styles
```

### 4.3 Node Types & Visual Design

| Node | Shape | Color | Handles |
|------|-------|-------|---------|
| Start | Circle | Green (#10b981) | 1 output |
| End | Double circle | Red (#ef4444) | 1 input |
| Status | Rounded rectangle | Blue (#3b82f6) | 1 input, 1 output |
| Condition | Diamond | Yellow (#f59e0b) | 1 input, 2 outputs (true/false) |
| AND | Standard AND gate SVG | Purple (#8b5cf6) | 2+ inputs, 1 output |
| OR | Standard OR gate SVG | Purple (#8b5cf6) | 2+ inputs, 1 output |
| NOT | Triangle | Orange (#f97316) | 1 input, 1 output |
| XOR | XOR gate SVG | Purple (#8b5cf6) | 2+ inputs, 1 output |
| NAND | AND gate + bubble | Purple (#8b5cf6) | 2+ inputs, 1 output |
| NOR | OR gate + bubble | Purple (#8b5cf6) | 2+ inputs, 1 output |
| XNOR | XOR gate + bubble | Purple (#8b5cf6) | 2+ inputs, 1 output |

### 4.4 Drag & Drop Flow

1. **NodePalette** (left sidebar) shows all node types as draggable cards
2. User drags a card onto the react-flow canvas
3. `onDrop` handler: reads node type from drag data, creates node at drop position
4. User connects nodes by dragging from output handle to input handle
5. Clicking a node opens **NodeConfigPanel** (right panel):
   - Status nodes → edit label (status name)
   - Condition nodes → pick conditionType, field/operator/value or taskStatus check
   - Gate nodes → display only (logic is implicit from connections)
6. **Save** button: calls `reactFlowInstance.toObject()` → extracts nodes/edges → GraphQL `createWorkflow` or `updateWorkflow` mutation

### 4.5 Workflow Validation (Client-Side)

Before saving, validate:
- Exactly 1 Start node exists
- At least 1 End node exists
- At least 1 Status node exists
- Start node has an outgoing edge to a Status node
- All End nodes have an incoming edge from a Status node
- No orphan nodes (every node must be connected)
- All Condition nodes have their config filled in
- No duplicate status names

### 4.6 Dynamic Status Dropdown on Tasks

When rendering a TaskItem:
1. Query `validTransitions(taskId)` via Apollo
2. Populate a `<select>` dropdown with only the valid next statuses
3. Current status shown as selected (disabled option)
4. If no valid transitions → dropdown disabled, tooltip: "No available transitions"
5. Selecting a new status fires `updateTask` mutation

### 4.7 Routing

```
/tasks                 → TasksPage (task list + CRUD)
/workflows             → WorkflowListPage (list, create, delete workflows)
/workflows/new         → WorkflowEditorPage (blank canvas)
/workflows/:id         → WorkflowEditorPage (load existing workflow)
```

Simple hash-based routing (no react-router needed for this scope — use window.location.hash).

## 5. Backward Compatibility

- Tasks without `workflowId` use legacy behavior: free-form status with TODO/IN_PROGRESS/DONE
- `status` field changes from enum to string — existing tasks keep their current status values
- The `validTransitions` query returns `["TODO", "IN_PROGRESS", "DONE"]` for tasks without a workflow (preserving existing cycling behavior)

## 6. Files to Modify

### Server (modify)
- `server/src/types/index.ts` — add Workflow types, update Task type
- `server/src/graphql/typeDefs.ts` — add Workflow schema, update Task, add JSON scalar
- `server/src/graphql/resolvers.ts` — add workflow resolvers, validTransitions resolver, update task resolvers

### Server (create)
- `server/src/engine/WorkflowEngine.ts` — graph-walk engine, gate evaluation, condition evaluation
- `server/src/engine/index.ts` — engine exports

### Client (modify)
- `client/src/App.tsx` — add routing, extract task list to TasksPage
- `client/src/components/TaskForm.tsx` — add workflow selector, dynamic status
- `client/src/components/TaskItem.tsx` — dynamic status dropdown via validTransitions
- `client/src/graphql/queries.ts` — add workflow queries/mutations
- `client/src/types/index.ts` — add Workflow types

### Client (create)
- `client/src/pages/TasksPage.tsx`
- `client/src/pages/WorkflowListPage.tsx`
- `client/src/pages/WorkflowEditorPage.tsx`
- `client/src/components/workflow/WorkflowEditor.tsx`
- `client/src/components/workflow/WorkflowToolbar.tsx`
- `client/src/components/workflow/NodePalette.tsx`
- `client/src/components/workflow/NodeConfigPanel.tsx`
- `client/src/components/workflow/nodes/` — 11 node components
- `client/src/components/workflow/edges/BooleanEdge.tsx`
- `client/src/styles/workflow.css`

### Dependencies to Add
- `reactflow` — client
- `graphql-type-json` + `@types/graphql-type-json` — server

## 7. Verification

1. Create a workflow with Start → Status("Open") → Condition(priority == high) → AND gate → Status("Escalated") → End
2. Create a task assigned to this workflow — verify it starts at "Open"
3. Set task priority to "high" — verify "Escalated" appears in status dropdown
4. Set task priority to "low" — verify "Escalated" does NOT appear
5. Change task to "Escalated" — verify it shows as terminal (or next statuses)
6. Test all 7 gate types with simple 2-input configurations
7. Test cross-task condition: Task A can move to "Deploy" only if Task B status == "Done"
8. Test backward compatibility: tasks without workflow still cycle through TODO/IN_PROGRESS/DONE
