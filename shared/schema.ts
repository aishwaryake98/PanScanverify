import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, json, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const verificationRecords = pgTable("verification_records", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  panCardUrl: text("pan_card_url").notNull(),
  selfieUrl: text("selfie_url").notNull(),
  extractedData: json("extracted_data").$type<{
    fullName?: string;
    panNumber?: string;
    dateOfBirth?: string;
    fatherName?: string;
  }>(),
  confidenceScores: json("confidence_scores").$type<{
    name?: number;
    pan?: number;
    dob?: number;
    father?: number;
    face?: number;
    overall?: number;
  }>(),
  verificationStatus: text("verification_status").$type<"processing" | "verified" | "review_required" | "failed">().default("processing"),
  aiInsights: json("ai_insights").$type<{
    documentQuality?: string;
    tamperingDetected?: boolean;
    processingTime?: number;
    notes?: string[];
  }>(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const insertVerificationRecordSchema = createInsertSchema(verificationRecords).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const updateVerificationRecordSchema = insertVerificationRecordSchema.partial();

export type InsertVerificationRecord = z.infer<typeof insertVerificationRecordSchema>;
export type VerificationRecord = typeof verificationRecords.$inferSelect;
export type UpdateVerificationRecord = z.infer<typeof updateVerificationRecordSchema>;

// File upload schema
export const fileUploadSchema = z.object({
  panCard: z.instanceof(File).optional(),
  selfie: z.instanceof(File).optional(),
});

export type FileUpload = z.infer<typeof fileUploadSchema>;
