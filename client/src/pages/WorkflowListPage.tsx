import { useQuery, useMutation } from '@apollo/client';
import { GET_WORKFLOWS, DELETE_WORKFLOW } from '../graphql/queries';
import { Workflow } from '../types';

interface WorkflowsData {
  workflows: Workflow[];
}

export function WorkflowListPage(): JSX.Element {
  const { loading, error, data } = useQuery<WorkflowsData>(GET_WORKFLOWS);
  const [deleteWorkflow] = useMutation(DELETE_WORKFLOW, {
    refetchQueries: [{ query: GET_WORKFLOWS }],
  });

  return (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h2>Workflows</h2>
        <a
          href="#/workflows/new"
          style={{
            background: '#3498db',
            color: '#fff',
            padding: '8px 16px',
            borderRadius: 4,
            textDecoration: 'none',
            fontSize: 14,
          }}
        >
          + New Workflow
        </a>
      </div>

      {loading && <p className="loading">Loading workflows...</p>}
      {error && <p className="error">Error: {error.message}</p>}

      {data && (
        <ul className="workflow-list">
          {data.workflows.map((wf) => (
            <li key={wf.id} className="workflow-list-item">
              <div>
                <h3>
                  <a href={`#/workflows/${wf.id}`} style={{ textDecoration: 'none', color: '#2c3e50' }}>
                    {wf.name}
                  </a>
                </h3>
                {wf.description && <p style={{ color: '#666', fontSize: 14 }}>{wf.description}</p>}
                <p className="statuses">
                  Statuses: {wf.statuses.join(' → ')}
                </p>
              </div>
              <div className="actions">
                <a href={`#/workflows/${wf.id}`}>
                  <button>Edit</button>
                </a>
                <button
                  className="delete"
                  onClick={() => deleteWorkflow({ variables: { id: wf.id } })}
                >
                  Delete
                </button>
              </div>
            </li>
          ))}
          {data.workflows.length === 0 && (
            <p style={{ color: '#888', textAlign: 'center', padding: 40 }}>
              No workflows yet. Create one to define custom task status flows.
            </p>
          )}
        </ul>
      )}
    </>
  );
}
