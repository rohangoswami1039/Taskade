import { Task, TaskStatus } from '../types';

interface TaskItemProps {
  task: Task;
  onEdit: () => void;
  onDelete: () => void;
  onStatusChange: (status: string) => void;
}

const STATUS_LABELS: Record<TaskStatus, string> = {
  [TaskStatus.TODO]: 'To Do',
  [TaskStatus.IN_PROGRESS]: 'In Progress',
  [TaskStatus.DONE]: 'Done',
};

const NEXT_STATUS: Record<TaskStatus, TaskStatus> = {
  [TaskStatus.TODO]: TaskStatus.IN_PROGRESS,
  [TaskStatus.IN_PROGRESS]: TaskStatus.DONE,
  [TaskStatus.DONE]: TaskStatus.TODO,
};

export function TaskItem({ task, onEdit, onDelete, onStatusChange }: TaskItemProps): JSX.Element {
  return (
    <li className="task-item">
      <div>
        <h3>{task.title}</h3>
        {task.description && <p>{task.description}</p>}
        <span className={`status ${task.status.toLowerCase()}`}>
          {STATUS_LABELS[task.status]}
        </span>
      </div>
      <div className="task-actions">
        <button onClick={() => onStatusChange(NEXT_STATUS[task.status])}>
          {task.status === TaskStatus.DONE ? 'Reopen' : 'Next'}
        </button>
        <button onClick={onEdit}>Edit</button>
        <button className="delete" onClick={onDelete}>
          Delete
        </button>
      </div>
    </li>
  );
}
