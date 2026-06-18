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
