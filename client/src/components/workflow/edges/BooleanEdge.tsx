import { BaseEdge, EdgeProps, getBezierPath } from 'reactflow';

export function BooleanEdge(props: EdgeProps) {
  const { sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition } = props;
  const [edgePath] = getBezierPath({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition });

  return (
    <BaseEdge
      path={edgePath}
      style={{ stroke: '#6b7280', strokeWidth: 2 }}
      {...props}
    />
  );
}
