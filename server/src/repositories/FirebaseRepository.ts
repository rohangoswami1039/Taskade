import admin from 'firebase-admin';
import { IRepository } from './IRepository';
import { QueryCondition } from '../types';

export class FirebaseRepository implements IRepository {
  private db: admin.firestore.Firestore;

  constructor() {
    if (!admin.apps.length) {
      admin.initializeApp({
        credential: admin.credential.cert({
          projectId: process.env.FIREBASE_PROJECT_ID,
          clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
          privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
        }),
      });
    }
    this.db = admin.firestore();
  }

  async findAll(collection: string): Promise<Record<string, unknown>[]> {
    const snapshot = await this.db.collection(collection).orderBy('createdAt', 'desc').get();
    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  }

  async findById(collection: string, id: string): Promise<Record<string, unknown> | null> {
    const doc = await this.db.collection(collection).doc(id).get();
    if (!doc.exists) return null;
    return { id: doc.id, ...doc.data() };
  }

  async create(collection: string, data: Record<string, unknown>): Promise<Record<string, unknown>> {
    const docRef = await this.db.collection(collection).add({
      ...data,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    const doc = await docRef.get();
    return { id: doc.id, ...doc.data() };
  }

  async update(collection: string, id: string, data: Record<string, unknown>): Promise<Record<string, unknown>> {
    const docRef = this.db.collection(collection).doc(id);
    await docRef.update({
      ...data,
      updatedAt: new Date().toISOString(),
    });
    const doc = await docRef.get();
    return { id: doc.id, ...doc.data() };
  }

  async delete(collection: string, id: string): Promise<boolean> {
    await this.db.collection(collection).doc(id).delete();
    return true;
  }

  async query(collection: string, conditions: QueryCondition[]): Promise<Record<string, unknown>[]> {
    let ref: admin.firestore.Query = this.db.collection(collection);
    for (const { field, operator, value } of conditions) {
      ref = ref.where(field, operator as admin.firestore.WhereFilterOp, value);
    }
    const snapshot = await ref.get();
    return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
  }
}
