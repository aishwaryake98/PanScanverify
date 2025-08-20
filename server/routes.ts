import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertVerificationRecordSchema, updateVerificationRecordSchema } from "@shared/schema";
import { extractPANCardData, verifyFaceMatch } from "./services/openai";
import multer from "multer";
import path from "path";
import fs from "fs";

// Configure multer for file uploads
const upload = multer({
  dest: "uploads/",
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB limit
  },
  fileFilter: (req, file, cb) => {
    const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png'];
    if (allowedMimes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only JPEG and PNG images are allowed.'));
    }
  }
});

export async function registerRoutes(app: Express): Promise<Server> {
  
  // Create verification record
  app.post("/api/verification", upload.fields([
    { name: 'panCard', maxCount: 1 },
    { name: 'selfie', maxCount: 1 }
  ]), async (req, res) => {
    try {
      const files = req.files as { panCard?: Express.Multer.File[], selfie?: Express.Multer.File[] };
      
      if (!files?.panCard?.[0] || !files?.selfie?.[0]) {
        return res.status(400).json({ 
          message: "Both PAN card and selfie images are required" 
        });
      }

      const panCardFile = files.panCard[0];
      const selfieFile = files.selfie[0];

      // Create initial record
      const record = await storage.createVerificationRecord({
        panCardUrl: panCardFile.path,
        selfieUrl: selfieFile.path,
        verificationStatus: "processing",
        extractedData: {},
        confidenceScores: {},
        aiInsights: {}
      });

      res.json({ id: record.id, status: "processing" });

      // Process in background
      processVerification(record.id, panCardFile.path, selfieFile.path);

    } catch (error) {
      console.error("Error creating verification record:", error);
      res.status(500).json({ 
        message: "Failed to create verification record",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Get verification record
  app.get("/api/verification/:id", async (req, res) => {
    try {
      const record = await storage.getVerificationRecord(req.params.id);
      if (!record) {
        return res.status(404).json({ message: "Verification record not found" });
      }
      res.json(record);
    } catch (error) {
      console.error("Error fetching verification record:", error);
      res.status(500).json({ 
        message: "Failed to fetch verification record",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Update verification status
  app.patch("/api/verification/:id", async (req, res) => {
    try {
      const updates = updateVerificationRecordSchema.parse(req.body);
      const record = await storage.updateVerificationRecord(req.params.id, updates);
      
      if (!record) {
        return res.status(404).json({ message: "Verification record not found" });
      }
      
      res.json(record);
    } catch (error) {
      console.error("Error updating verification record:", error);
      res.status(500).json({ 
        message: "Failed to update verification record",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Get all verification records
  app.get("/api/verification", async (req, res) => {
    try {
      const records = await storage.getAllVerificationRecords();
      res.json(records);
    } catch (error) {
      console.error("Error fetching verification records:", error);
      res.status(500).json({ 
        message: "Failed to fetch verification records",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Serve uploaded images
  app.get("/api/uploads/:filename", (req, res) => {
    const filename = req.params.filename;
    const filepath = path.join("uploads", filename);
    
    if (fs.existsSync(filepath)) {
      res.sendFile(path.resolve(filepath));
    } else {
      res.status(404).json({ message: "File not found" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}

// Background processing function
async function processVerification(recordId: string, panCardPath: string, selfiePath: string) {
  try {
    // Extract PAN card data
    const panResult = await extractPANCardData(panCardPath);
    
    // Verify face match
    const faceResult = await verifyFaceMatch(panCardPath, selfiePath);
    
    // Combine results
    const confidenceScores = {
      ...panResult.confidenceScores,
      face: faceResult.faceMatchScore
    };
    
    // Calculate overall score
    const validScores = Object.values(confidenceScores).filter((score): score is number => typeof score === 'number');
    const overall = validScores.length > 0 
      ? Math.round(validScores.reduce((sum, score) => sum + score, 0) / validScores.length)
      : 0;
    
    confidenceScores.overall = overall;
    
    // Determine verification status
    let verificationStatus: "verified" | "review_required" | "failed" = "verified";
    
    if (overall < 70) {
      verificationStatus = "failed";
    } else if (overall < 85 || faceResult.faceMatchScore < 80) {
      verificationStatus = "review_required";
    }
    
    // Combine insights
    const allInsights = [
      ...(panResult.aiInsights.notes || []),
      ...(faceResult.insights.notes || []),
      `Document quality: ${panResult.aiInsights.documentQuality || 'Unknown'}`,
      `Face match score: ${faceResult.faceMatchScore}%`,
      `Processing time: ${panResult.aiInsights.processingTime || 0}ms`
    ];
    
    if (panResult.aiInsights.tamperingDetected) {
      allInsights.push("⚠️ Potential document tampering detected");
      verificationStatus = "review_required";
    }

    // Update record with results
    await storage.updateVerificationRecord(recordId, {
      extractedData: panResult.extractedData,
      confidenceScores,
      verificationStatus,
      aiInsights: {
        documentQuality: panResult.aiInsights.documentQuality || "Unknown",
        tamperingDetected: panResult.aiInsights.tamperingDetected || false,
        processingTime: panResult.aiInsights.processingTime || 0,
        notes: allInsights
      }
    });

  } catch (error) {
    console.error("Error processing verification:", error);
    
    // Update record with error status
    await storage.updateVerificationRecord(recordId, {
      verificationStatus: "failed",
      aiInsights: {
        documentQuality: "Poor",
        tamperingDetected: false,
        processingTime: 0,
        notes: [`Processing failed: ${error instanceof Error ? error.message : 'Unknown error'}`]
      }
    });
  }
}
