import { useState } from 'react';
import { useQuery, useMutation } from '@apollo/client';
import { GET_TASKS, CREATE_TASK, UPDATE_TASK, DELETE_TASK } from './graphql/queries';
import { TaskForm } from './components/TaskForm';
import { TaskItem } from './components/TaskItem';
import { Task, CreateTaskInput, UpdateTaskInput } from './types';

interface TasksData {
  tasks: Task[];
}

export function App(): JSX.Element {
  const { loading, error, data } = useQuery<TasksData>(GET_TASKS);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const [createTask] = useMutation(CREATE_TASK, {
    refetchQueries: [{ query: GET_TASKS }],
  });

  const [updateTask] = useMutation(UPDATE_TASK, {
    refetchQueries: [{ query: GET_TASKS }],
  });

  const [deleteTask] = useMutation(DELETE_TASK, {
    refetchQueries: [{ query: GET_TASKS }],
  });

  const handleCreate = async (input: CreateTaskInput): Promise<void> => {
    await createTask({ variables: { input } });
  };

  const handleUpdate = async (id: string, input: UpdateTaskInput): Promise<void> => {
    await updateTask({ variables: { id, input } });
    setEditingTask(null);
  };

  const handleDelete = async (id: string): Promise<void> => {
    await deleteTask({ variables: { id } });
  };

  const handleStatusChange = async (id: string, status: string): Promise<void> => {
    await updateTask({ variables: { id, input: { status } } });
  };

  return (
    <div className="container">
      <h1>Taskade</h1>

      <TaskForm
        onSubmit={
          editingTask
            ? (input: CreateTaskInput) => handleUpdate(editingTask.id, input)
            : handleCreate
        }
        initialData={editingTask}
        onCancel={editingTask ? () => setEditingTask(null) : undefined}
      />

      {loading && <p className="loading">Loading tasks...</p>}
      {error && <p className="error">Error: {error.message}</p>}

      {data && (
        <ul className="task-list">
          {data.tasks.map((task) => (
            <TaskItem
              key={task.id}
              task={task}
              onEdit={() => setEditingTask(task)}
              onDelete={() => handleDelete(task.id)}
              onStatusChange={(status: string) => handleStatusChange(task.id, status)}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
