import { IRepository } from '../repositories/IRepository';

export interface Context {
  db: IRepository;
}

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
