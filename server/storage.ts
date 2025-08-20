import { type VerificationRecord, type InsertVerificationRecord, type UpdateVerificationRecord } from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getVerificationRecord(id: string): Promise<VerificationRecord | undefined>;
  createVerificationRecord(record: InsertVerificationRecord): Promise<VerificationRecord>;
  updateVerificationRecord(id: string, updates: UpdateVerificationRecord): Promise<VerificationRecord | undefined>;
  getAllVerificationRecords(): Promise<VerificationRecord[]>;
}

export class MemStorage implements IStorage {
  private verificationRecords: Map<string, VerificationRecord>;

  constructor() {
    this.verificationRecords = new Map();
  }

  async getVerificationRecord(id: string): Promise<VerificationRecord | undefined> {
    return this.verificationRecords.get(id);
  }

  async createVerificationRecord(insertRecord: InsertVerificationRecord): Promise<VerificationRecord> {
    const id = randomUUID();
    const now = new Date();
    const record: VerificationRecord = { 
      id,
      panCardUrl: insertRecord.panCardUrl,
      selfieUrl: insertRecord.selfieUrl,
      extractedData: insertRecord.extractedData as any || null,
      confidenceScores: insertRecord.confidenceScores as any || null,
      verificationStatus: (insertRecord.verificationStatus as any) || "processing",
      aiInsights: insertRecord.aiInsights as any || null,
      createdAt: now,
      updatedAt: now
    };
    this.verificationRecords.set(id, record);
    return record;
  }

  async updateVerificationRecord(id: string, updates: UpdateVerificationRecord): Promise<VerificationRecord | undefined> {
    const existing = this.verificationRecords.get(id);
    if (!existing) return undefined;

    const updated: VerificationRecord = {
      ...existing,
      ...(updates as any),
      updatedAt: new Date()
    };
    
    this.verificationRecords.set(id, updated);
    return updated;
  }

  async getAllVerificationRecords(): Promise<VerificationRecord[]> {
    return Array.from(this.verificationRecords.values()).sort(
      (a, b) => b.createdAt!.getTime() - a.createdAt!.getTime()
    );
  }
}

export const storage = new MemStorage();
