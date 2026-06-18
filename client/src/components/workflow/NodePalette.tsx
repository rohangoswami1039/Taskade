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
