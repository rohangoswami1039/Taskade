import express from 'express';
import { ApolloServer } from '@apollo/server';
import { expressMiddleware } from '@apollo/server/express4';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { typeDefs } from './graphql/typeDefs';
import { resolvers } from './graphql/resolvers';
import { createRepository } from './repositories';
import { Context } from './types';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

async function startServer(): Promise<void> {
  const app = express();
  const port = process.env.PORT || 4000;

  const db = createRepository(process.env.DB_PROVIDER || 'firebase');

  const server = new ApolloServer<Context>({
    typeDefs,
    resolvers,
  });

  await server.start();

  app.use(
    '/graphql',
    cors({
      origin: ['http://localhost:3000', 'http://localhost:8080'],
      credentials: true,
    }),
    express.json(),
    expressMiddleware(server, {
      context: async (): Promise<Context> => ({ db }),
    })
  );

  app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}/graphql`);
  });
}

startServer().catch(console.error);
