import { useQuery } from '@apollo/client';
import { Task, LEGACY_STATUSES } from '../types';
import { GET_VALID_TRANSITIONS } from '../graphql/queries';

interface TaskItemProps {
  task: Task;
  onEdit: () => void;
  onDelete: () => void;
  onStatusChange: (status: string) => void;
}

export function TaskItem({ task, onEdit, onDelete, onStatusChange }: TaskItemProps): JSX.Element {
  const { data } = useQuery<{ validTransitions: string[] }>(GET_VALID_TRANSITIONS, {
    variables: { taskId: task.id },
  });

  const transitions = data?.validTransitions || LEGACY_STATUSES;

  return (
    <li className="task-item">
      <div>
        <h3>{task.title}</h3>
        {task.description && <p>{task.description}</p>}
        <span className={`status ${task.status.toLowerCase().replace(/ /g, '_')}`}>
          {task.status}
        </span>
      </div>
      <div className="task-actions">
        <select
          value={task.status}
          onChange={(e) => onStatusChange(e.target.value)}
          disabled={transitions.length === 0}
          title={transitions.length === 0 ? 'No available transitions' : ''}
        >
          <option value={task.status} disabled>{task.status}</option>
          {transitions
            .filter(s => s !== task.status)
            .map(s => <option key={s} value={s}>{s}</option>)
          }
        </select>
        <button onClick={onEdit}>Edit</button>
        <button className="delete" onClick={onDelete}>Delete</button>
      </div>
    </li>
  );
}
