import { Node } from 'reactflow';
import { WorkflowNodeData } from '../../types';

interface Props {
  node: Node<WorkflowNodeData> | null;
  onUpdate: (id: string, data: Partial<WorkflowNodeData>) => void;
}

export function NodeConfigPanel({ node, onUpdate }: Props) {
  if (!node) {
    return (
      <div className="node-config-panel">
        <p style={{ color: '#9ca3af', fontSize: 13 }}>Select a node to configure</p>
      </div>
    );
  }

  const { id, type, data } = node;

  return (
    <div className="node-config-panel">
      <h3>{type?.toUpperCase()} Node</h3>

      {(type === 'status' || type === 'start' || type === 'end') && (
        <>
          <label>Label</label>
          <input
            value={data.label || ''}
            onChange={(e) => onUpdate(id, { label: e.target.value })}
          />
        </>
      )}

      {type === 'condition' && (
        <>
          <label>Condition Type</label>
          <select
            value={data.conditionType || ''}
            onChange={(e) => onUpdate(id, { conditionType: e.target.value as 'field' | 'taskStatus' })}
          >
            <option value="">Select...</option>
            <option value="field">Task Field</option>
            <option value="taskStatus">Other Task Status</option>
          </select>

          {data.conditionType === 'field' && (
            <>
              <label>Field Name</label>
              <input
                value={data.field || ''}
                onChange={(e) => onUpdate(id, { field: e.target.value })}
                placeholder="e.g. priority"
              />
              <label>Operator</label>
              <select
                value={data.operator || '=='}
                onChange={(e) => onUpdate(id, { operator: e.target.value })}
              >
                <option value="==">==</option>
                <option value="!=">!=</option>
                <option value=">">&gt;</option>
                <option value="<">&lt;</option>
                <option value=">=">&gt;=</option>
                <option value="<=">&lt;=</option>
              </select>
              <label>Value</label>
              <input
                value={data.value || ''}
                onChange={(e) => onUpdate(id, { value: e.target.value })}
                placeholder="e.g. high"
              />
            </>
          )}

          {data.conditionType === 'taskStatus' && (
            <>
              <label>Target Task ID</label>
              <input
                value={data.targetTaskId || ''}
                onChange={(e) => onUpdate(id, { targetTaskId: e.target.value })}
                placeholder="Task ID"
              />
              <label>Expected Status</label>
              <input
                value={data.targetStatus || ''}
                onChange={(e) => onUpdate(id, { targetStatus: e.target.value })}
                placeholder="e.g. Done"
              />
            </>
          )}
        </>
      )}

      {['and', 'or', 'not', 'xor', 'nand', 'nor', 'xnor'].includes(type || '') && (
        <p style={{ color: '#9ca3af', fontSize: 13, marginTop: 10 }}>
          Logic is determined by connections. Connect condition or gate outputs to this gate's inputs.
        </p>
      )}
    </div>
  );
}
