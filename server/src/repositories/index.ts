import { IRepository } from './IRepository';
import { FirebaseRepository } from './FirebaseRepository';
import { MongoRepository } from './MongoRepository';

const repositories: Record<string, new () => IRepository> = {
  firebase: FirebaseRepository,
  mongo: MongoRepository,
};

export function createRepository(provider: string = 'firebase'): IRepository {
  const Repository = repositories[provider];
  if (!Repository) {
    throw new Error(
      `Unknown DB provider: "${provider}". Available: ${Object.keys(repositories).join(', ')}`
    );
  }
  return new Repository();
}
