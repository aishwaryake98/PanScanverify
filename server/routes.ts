import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertVerificationRecordSchema, updateVerificationRecordSchema } from "@shared/schema";
import { extractPANCardData, verifyFaceMatch } from "./services/gemini";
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

  // Download verification report
  app.get("/api/verification/:id/report", async (req, res) => {
    try {
      const record = await storage.getVerificationRecord(req.params.id);
      if (!record) {
        return res.status(404).json({ message: "Verification record not found" });
      }

      const reportData = {
        verificationId: record.id,
        timestamp: record.createdAt,
        status: record.verificationStatus,
        extractedData: record.extractedData,
        confidenceScores: record.confidenceScores,
        insights: record.aiInsights,
        summary: {
          overallScore: record.confidenceScores?.overall || 0,
          recommendation: record.verificationStatus === 'verified' ? 'Approved' : 
                        record.verificationStatus === 'failed' ? 'Rejected' : 'Manual Review Required'
        }
      };

      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename="kyc-report-${record.id}.json"`);
      res.json(reportData);
    } catch (error) {
      console.error("Error generating report:", error);
      res.status(500).json({ message: "Failed to generate report" });
    }
  });

  // Reprocess verification
  app.post("/api/verification/:id/reprocess", async (req, res) => {
    try {
      const record = await storage.getVerificationRecord(req.params.id);
      if (!record) {
        return res.status(404).json({ message: "Verification record not found" });
      }

      await storage.updateVerificationRecord(req.params.id, {
        verificationStatus: "processing",
        extractedData: {},
        confidenceScores: {},
        aiInsights: {
          documentQuality: "Processing...",
          tamperingDetected: false,
          processingTime: 0,
          notes: ["Reprocessing verification..."]
        }
      });

      res.json({ message: "Reprocessing started", id: req.params.id });
      processVerification(req.params.id, record.panCardUrl, record.selfieUrl);

    } catch (error) {
      console.error("Error reprocessing verification:", error);
      res.status(500).json({ message: "Failed to start reprocessing" });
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
    } else if (overall < 85 || !faceResult.isMatch) {
      verificationStatus = "review_required";
    }
    
    // Combine insights
    const allInsights = [
      ...(panResult.insights.notes || []),
      ...faceResult.insights,
      `Document quality: ${panResult.insights.documentQuality || 'Unknown'}`,
      `Processing time: ${panResult.insights.processingTime || 0}ms`
    ];
    
    if (panResult.insights.tamperingDetected) {
      allInsights.push("⚠️ Potential document tampering detected");
      verificationStatus = "review_required";
    }

    // Update record with results
    await storage.updateVerificationRecord(recordId, {
      extractedData: panResult.extractedData,
      confidenceScores,
      verificationStatus,
      aiInsights: {
        documentQuality: panResult.insights.documentQuality || "Unknown",
        tamperingDetected: panResult.insights.tamperingDetected || false,
        processingTime: panResult.insights.processingTime || 0,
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
