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

  const currentStatusNode = workflowNodes.find(
    n => n.type === 'status' && n.data.label === task.status
  );
  if (!currentStatusNode) return [];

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

function evaluateCondition(node: WorkflowNode, task: Task, allTasks: Task[]): boolean {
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
