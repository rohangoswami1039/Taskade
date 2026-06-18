import { useState, useEffect, FormEvent } from 'react';
import { useQuery } from '@apollo/client';
import { Task, CreateTaskInput, Workflow, LEGACY_STATUSES } from '../types';
import { GET_WORKFLOWS } from '../graphql/queries';

interface TaskFormProps {
  onSubmit: (input: CreateTaskInput) => Promise<void>;
  initialData: Task | null;
  onCancel?: () => void;
}

interface WorkflowsData {
  workflows: Workflow[];
}

export function TaskForm({ onSubmit, initialData, onCancel }: TaskFormProps): JSX.Element {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState('TODO');
  const [workflowId, setWorkflowId] = useState('');

  const { data: wfData } = useQuery<WorkflowsData>(GET_WORKFLOWS);
  const workflows = wfData?.workflows || [];

  const selectedWorkflow = workflows.find(w => w.id === workflowId);
  const availableStatuses = selectedWorkflow ? selectedWorkflow.statuses : LEGACY_STATUSES;

  useEffect(() => {
    if (initialData) {
      setTitle(initialData.title);
      setDescription(initialData.description || '');
      setStatus(initialData.status);
      setWorkflowId(initialData.workflowId || '');
    } else {
      setTitle('');
      setDescription('');
      setStatus('TODO');
      setWorkflowId('');
    }
  }, [initialData]);

  useEffect(() => {
    if (selectedWorkflow && !initialData) {
      setStatus(selectedWorkflow.initialStatus);
    }
  }, [selectedWorkflow, initialData]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    if (!title.trim()) return;
    const input: CreateTaskInput = {
      title: title.trim(),
      description: description.trim(),
      status,
    };
    if (workflowId) input.workflowId = workflowId;
    onSubmit(input);
    if (!initialData) {
      setTitle('');
      setDescription('');
      setStatus(selectedWorkflow?.initialStatus || 'TODO');
    }
  };

  return (
    <form className="task-form" onSubmit={handleSubmit}>
      <input
        type="text"
        placeholder="Task title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        required
      />
      <textarea
        placeholder="Description (optional)"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
      <select value={workflowId} onChange={(e) => setWorkflowId(e.target.value)}>
        <option value="">No Workflow (legacy)</option>
        {workflows.map(w => (
          <option key={w.id} value={w.id}>{w.name}</option>
        ))}
      </select>
      <select value={status} onChange={(e) => setStatus(e.target.value)}>
        {availableStatuses.map(s => (
          <option key={s} value={s}>{s}</option>
        ))}
      </select>
      <button type="submit">{initialData ? 'Update Task' : 'Add Task'}</button>
      {onCancel && (
        <button type="button" onClick={onCancel} style={{ marginLeft: 10, background: '#95a5a6' }}>
          Cancel
        </button>
      )}
    </form>
  );
}
