interface Props {
  name: string;
  description: string;
  onNameChange: (name: string) => void;
  onDescriptionChange: (desc: string) => void;
  onSave: () => void;
  saving: boolean;
}

export function WorkflowToolbar({ name, description, onNameChange, onDescriptionChange, onSave, saving }: Props) {
  return (
    <div className="workflow-toolbar">
      <input
        placeholder="Workflow name"
        value={name}
        onChange={(e) => onNameChange(e.target.value)}
      />
      <input
        placeholder="Description (optional)"
        value={description}
        onChange={(e) => onDescriptionChange(e.target.value)}
        style={{ flex: 1 }}
      />
      <button className="save-btn" onClick={onSave} disabled={saving || !name.trim()}>
        {saving ? 'Saving...' : 'Save'}
      </button>
      <button className="back-btn" onClick={() => (window.location.hash = '#/workflows')}>
        Back
      </button>
    </div>
  );
}
