import gql from 'graphql-tag';

export const typeDefs = gql`
  scalar JSON

  type Task {
    id: ID!
    title: String!
    description: String
    status: String!
    workflowId: ID
    fields: JSON
    createdAt: String!
    updatedAt: String!
  }

  input CreateTaskInput {
    title: String!
    description: String
    status: String
    workflowId: ID
    fields: JSON
  }

  input UpdateTaskInput {
    title: String
    description: String
    status: String
    workflowId: ID
    fields: JSON
  }

  type Workflow {
    id: ID!
    name: String!
    description: String
    nodes: JSON!
    edges: JSON!
    statuses: [String!]!
    initialStatus: String!
    terminalStatuses: [String!]!
    createdAt: String!
    updatedAt: String!
  }

  input CreateWorkflowInput {
    name: String!
    description: String
    nodes: JSON!
    edges: JSON!
  }

  input UpdateWorkflowInput {
    name: String
    description: String
    nodes: JSON
    edges: JSON
  }

  type Query {
    tasks: [Task!]!
    task(id: ID!): Task
    workflows: [Workflow!]!
    workflow(id: ID!): Workflow
    validTransitions(taskId: ID!): [String!]!
  }

  type Mutation {
    createTask(input: CreateTaskInput!): Task!
    updateTask(id: ID!, input: UpdateTaskInput!): Task!
    deleteTask(id: ID!): Boolean!
    createWorkflow(input: CreateWorkflowInput!): Workflow!
    updateWorkflow(id: ID!, input: UpdateWorkflowInput!): Workflow!
    deleteWorkflow(id: ID!): Boolean!
  }
`;
