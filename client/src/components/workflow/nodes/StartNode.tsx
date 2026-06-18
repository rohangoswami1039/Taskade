import { Handle, Position, NodeProps } from 'reactflow';

export function StartNode({ data }: NodeProps) {
  return (
    <div className="workflow-node start-node">
      {data.label || 'Start'}
      <Handle type="source" position={Position.Right} />
    </div>
  );
}
