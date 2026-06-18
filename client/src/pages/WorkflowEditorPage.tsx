interface Props {
  workflowId?: string;
}

export function WorkflowEditorPage({ workflowId }: Props): JSX.Element {
  return <p>Workflow editor for {workflowId || 'new'} — coming soon</p>;
}
