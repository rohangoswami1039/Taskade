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
