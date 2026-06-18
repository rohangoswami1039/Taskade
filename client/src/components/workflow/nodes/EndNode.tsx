import { Handle, Position, NodeProps } from 'reactflow';

export function EndNode({ data }: NodeProps) {
  return (
    <div className="workflow-node end-node">
      {data.label || 'End'}
      <Handle type="target" position={Position.Left} />
    </div>
  );
}
