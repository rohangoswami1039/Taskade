import { useState, useEffect } from 'react';
import { useQuery, useMutation } from '@apollo/client';
import { Node, Edge } from 'reactflow';
import { WorkflowNodeData } from '../types';
import { GET_WORKFLOW, CREATE_WORKFLOW, UPDATE_WORKFLOW, GET_WORKFLOWS } from '../graphql/queries';
import { WorkflowToolbar } from '../components/workflow/WorkflowToolbar';
import { WorkflowEditor } from '../components/workflow/WorkflowEditor';
import '../styles/workflow.css';

interface Props {
  workflowId?: string;
}

export function WorkflowEditorPage({ workflowId }: Props): JSX.Element {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [nodes, setNodes] = useState<Node<WorkflowNodeData>[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [loaded, setLoaded] = useState(!workflowId);

  const { data } = useQuery(GET_WORKFLOW, {
    variables: { id: workflowId },
    skip: !workflowId,
  });

  const [createWorkflow, { loading: creating }] = useMutation(CREATE_WORKFLOW, {
    refetchQueries: [{ query: GET_WORKFLOWS }],
  });

  const [updateWorkflow, { loading: updating }] = useMutation(UPDATE_WORKFLOW, {
    refetchQueries: [{ query: GET_WORKFLOWS }],
  });

  useEffect(() => {
    if (data?.workflow && !loaded) {
      const wf = data.workflow;
      setName(wf.name);
      setDescription(wf.description || '');
      setNodes(
        wf.nodes.map((n: any) => ({
          id: n.id,
          type: n.type,
          position: n.position,
          data: n.data || { label: n.type },
        }))
      );
      setEdges(wf.edges);
      setLoaded(true);
    }
  }, [data, loaded]);

  const handleSave = async () => {
    const serializedNodes = nodes.map(n => ({
      id: n.id,
      type: n.type,
      position: n.position,
      data: n.data,
    }));
    const serializedEdges = edges.map(e => ({
      id: e.id,
      source: e.source,
      target: e.target,
      sourceHandle: e.sourceHandle || null,
      targetHandle: e.targetHandle || null,
    }));

    const input = {
      name,
      description,
      nodes: serializedNodes,
      edges: serializedEdges,
    };

    if (workflowId) {
      await updateWorkflow({ variables: { id: workflowId, input } });
    } else {
      const result = await createWorkflow({ variables: { input } });
      window.location.hash = `#/workflows/${result.data.createWorkflow.id}`;
    }
  };

  return (
    <div className="workflow-editor-page">
      <WorkflowToolbar
        name={name}
        description={description}
        onNameChange={setName}
        onDescriptionChange={setDescription}
        onSave={handleSave}
        saving={creating || updating}
      />
      <WorkflowEditor
        initialNodes={nodes}
        initialEdges={edges}
        onNodesChange={setNodes}
        onEdgesChange={setEdges}
      />
    </div>
  );
}
