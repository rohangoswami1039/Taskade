import { QueryCondition } from '../types';

export interface IRepository {
  findAll(collection: string): Promise<Record<string, unknown>[]>;
  findById(collection: string, id: string): Promise<Record<string, unknown> | null>;
  create(collection: string, data: Record<string, unknown>): Promise<Record<string, unknown>>;
  update(collection: string, id: string, data: Record<string, unknown>): Promise<Record<string, unknown>>;
  delete(collection: string, id: string): Promise<boolean>;
  query(collection: string, conditions: QueryCondition[]): Promise<Record<string, unknown>[]>;
}
