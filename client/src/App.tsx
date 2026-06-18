import { useState, useEffect } from 'react';
import { TasksPage } from './pages/TasksPage';
import { WorkflowListPage } from './pages/WorkflowListPage';
import { WorkflowEditorPage } from './pages/WorkflowEditorPage';

function getRoute(): { page: string; id?: string } {
  const hash = window.location.hash.slice(1) || '/tasks';
  if (hash === '/tasks') return { page: 'tasks' };
  if (hash === '/workflows') return { page: 'workflows' };
  if (hash === '/workflows/new') return { page: 'workflow-editor' };
  if (hash.startsWith('/workflows/')) return { page: 'workflow-editor', id: hash.split('/')[2] };
  return { page: 'tasks' };
}

export function App(): JSX.Element {
  const [route, setRoute] = useState(getRoute);

  useEffect(() => {
    const onHashChange = () => setRoute(getRoute());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  return (
    <div className="container">
      <nav style={{ display: 'flex', gap: 16, marginBottom: 20 }}>
        <a href="#/tasks" style={{ fontWeight: route.page === 'tasks' ? 'bold' : 'normal' }}>Tasks</a>
        <a href="#/workflows" style={{ fontWeight: route.page === 'workflows' ? 'bold' : 'normal' }}>Workflows</a>
      </nav>

      <h1>Taskade</h1>

      {route.page === 'tasks' && <TasksPage />}
      {route.page === 'workflows' && <WorkflowListPage />}
      {route.page === 'workflow-editor' && <WorkflowEditorPage workflowId={route.id} />}
    </div>
  );
}
