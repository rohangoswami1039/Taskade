import { useState, useEffect, FormEvent } from 'react';
import { Task, CreateTaskInput, TaskStatus } from '../types';

interface TaskFormProps {
  onSubmit: (input: CreateTaskInput) => Promise<void>;
  initialData: Task | null;
  onCancel?: () => void;
}

export function TaskForm({ onSubmit, initialData, onCancel }: TaskFormProps): JSX.Element {
  const [title, setTitle] = useState<string>('');
  const [description, setDescription] = useState<string>('');
  const [status, setStatus] = useState<TaskStatus>(TaskStatus.TODO);

  useEffect(() => {
    if (initialData) {
      setTitle(initialData.title);
      setDescription(initialData.description || '');
      setStatus(initialData.status);
    } else {
      setTitle('');
      setDescription('');
      setStatus(TaskStatus.TODO);
    }
  }, [initialData]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>): void => {
    e.preventDefault();
    if (!title.trim()) return;
    onSubmit({ title: title.trim(), description: description.trim(), status });
    if (!initialData) {
      setTitle('');
      setDescription('');
      setStatus(TaskStatus.TODO);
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
      <select value={status} onChange={(e) => setStatus(e.target.value as TaskStatus)}>
        <option value={TaskStatus.TODO}>To Do</option>
        <option value={TaskStatus.IN_PROGRESS}>In Progress</option>
        <option value={TaskStatus.DONE}>Done</option>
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
