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
