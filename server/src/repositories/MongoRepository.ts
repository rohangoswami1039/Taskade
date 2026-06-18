import { IRepository } from './IRepository';
import { QueryCondition } from '../types';

/**
 * MongoDB Repository Implementation (Template)
 *
 * To activate:
 * 1. npm install mongoose @types/mongoose
 * 2. Set DB_PROVIDER=mongo in .env
 * 3. Set MONGO_URI in .env
 * 4. Uncomment the implementation below and remove the placeholder class
 */

/*
import mongoose, { Schema, Model } from 'mongoose';

export class MongoRepository implements IRepository {
  private models: Map<string, Model<Record<string, unknown>>> = new Map();

  constructor() {
    mongoose.connect(process.env.MONGO_URI!);
  }

  private getModel(collection: string): Model<Record<string, unknown>> {
    if (!this.models.has(collection)) {
      const schema = new Schema({}, { strict: false, timestamps: true });
      this.models.set(collection, mongoose.model(collection, schema));
    }
    return this.models.get(collection)!;
  }

  async findAll(collection: string): Promise<Record<string, unknown>[]> {
    const Model = this.getModel(collection);
    const docs = await Model.find().sort({ createdAt: -1 });
    return docs.map((doc) => ({ id: doc._id.toString(), ...doc.toObject() }));
  }

  async findById(collection: string, id: string): Promise<Record<string, unknown> | null> {
    const Model = this.getModel(collection);
    const doc = await Model.findById(id);
    if (!doc) return null;
    return { id: doc._id.toString(), ...doc.toObject() };
  }

  async create(collection: string, data: Record<string, unknown>): Promise<Record<string, unknown>> {
    const Model = this.getModel(collection);
    const doc = await Model.create(data);
    return { id: doc._id.toString(), ...doc.toObject() };
  }

  async update(collection: string, id: string, data: Record<string, unknown>): Promise<Record<string, unknown>> {
    const Model = this.getModel(collection);
    const doc = await Model.findByIdAndUpdate(id, data, { new: true });
    return { id: doc!._id.toString(), ...doc!.toObject() };
  }

  async delete(collection: string, id: string): Promise<boolean> {
    const Model = this.getModel(collection);
    await Model.findByIdAndDelete(id);
    return true;
  }

  async query(collection: string, conditions: QueryCondition[]): Promise<Record<string, unknown>[]> {
    const Model = this.getModel(collection);
    const filter: Record<string, unknown> = {};
    const mongoOps: Record<string, string> = {
      '==': '$eq', '>': '$gt', '<': '$lt', '>=': '$gte', '<=': '$lte',
    };
    for (const { field, operator, value } of conditions) {
      filter[field] = { [mongoOps[operator] || '$eq']: value };
    }
    const docs = await Model.find(filter);
    return docs.map((doc) => ({ id: doc._id.toString(), ...doc.toObject() }));
  }
}
*/

export class MongoRepository implements IRepository {
  constructor() {
    console.warn('MongoRepository: Install mongoose and uncomment implementation to use MongoDB');
  }

  async findAll(): Promise<Record<string, unknown>[]> { throw new Error('Not implemented'); }
  async findById(): Promise<Record<string, unknown> | null> { throw new Error('Not implemented'); }
  async create(): Promise<Record<string, unknown>> { throw new Error('Not implemented'); }
  async update(): Promise<Record<string, unknown>> { throw new Error('Not implemented'); }
  async delete(): Promise<boolean> { throw new Error('Not implemented'); }
  async query(): Promise<Record<string, unknown>[]> { throw new Error('Not implemented'); }
}
