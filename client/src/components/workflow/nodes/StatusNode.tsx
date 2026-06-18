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
