import { GoogleGenAI } from "@google/genai";
import * as fs from "fs";

const ai = new GoogleGenAI({ 
  apiKey: process.env.GEMINI_API_KEY || "AIzaSyAyBhZPAt1FuOtUhsTNnc0YyfReACq4gFY" 
});

export interface ExtractedPANData {
  fullName?: string;
  panNumber?: string;
  dateOfBirth?: string;
  fatherName?: string;
}

export interface ConfidenceScores {
  name?: number;
  pan?: number;
  dob?: number;
  father?: number;
  face?: number;
  overall?: number;
}

export interface AIInsights {
  documentQuality?: string;
  tamperingDetected?: boolean;
  processingTime?: number;
  notes?: string[];
}

export async function extractPANCardData(imagePath: string): Promise<{
  extractedData: ExtractedPANData;
  confidenceScores: ConfidenceScores;
  insights: AIInsights;
}> {
  const startTime = Date.now();
  
  try {
    const imageBytes = fs.readFileSync(imagePath);
    
    const systemPrompt = `You are an expert OCR system for Indian PAN cards. 
    Extract the following information from the PAN card image:
    - Full Name (as written on the card)
    - PAN Number (10-character alphanumeric)
    - Date of Birth (in DD/MM/YYYY format)
    - Father's Name (if visible)
    
    Also assess:
    - Document quality (Poor/Fair/Good/Excellent)
    - Whether tampering is detected (boolean)
    - Confidence scores for each field (0-100)
    - Any notes about image quality or extraction issues
    
    Respond with JSON in the specified format.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-pro",
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
        responseSchema: {
          type: "object",
          properties: {
            extractedData: {
              type: "object",
              properties: {
                fullName: { type: "string" },
                panNumber: { type: "string" },
                dateOfBirth: { type: "string" },
                fatherName: { type: "string" }
              }
            },
            confidenceScores: {
              type: "object",
              properties: {
                name: { type: "number" },
                pan: { type: "number" },
                dob: { type: "number" },
                father: { type: "number" }
              }
            },
            insights: {
              type: "object",
              properties: {
                documentQuality: { type: "string" },
                tamperingDetected: { type: "boolean" },
                notes: {
                  type: "array",
                  items: { type: "string" }
                }
              }
            }
          }
        }
      },
      contents: [
        {
          inlineData: {
            data: imageBytes.toString("base64"),
            mimeType: "image/jpeg",
          },
        },
        "Extract PAN card information according to the system instructions."
      ],
    });

    const processingTime = Date.now() - startTime;
    const rawJson = response.text;

    if (rawJson) {
      const result = JSON.parse(rawJson);
      
      // Calculate overall confidence score
      const scores = result.confidenceScores || {};
      const validScores = Object.values(scores).filter((score): score is number => typeof score === 'number');
      const overall = validScores.length > 0 
        ? Math.round(validScores.reduce((sum, score) => sum + score, 0) / validScores.length)
        : 0;

      return {
        extractedData: result.extractedData || {},
        confidenceScores: { ...scores, overall },
        insights: {
          ...result.insights,
          processingTime: Math.round(processingTime / 1000 * 10) / 10 // Convert to seconds with 1 decimal
        }
      };
    } else {
      throw new Error("Empty response from Gemini AI");
    }
  } catch (error) {
    console.error("Error extracting PAN card data:", error);
    throw new Error(`Failed to extract PAN card data: ${error}`);
  }
}

export async function verifyFaceMatch(panCardPath: string, selfiePath: string): Promise<{
  faceMatchScore: number;
  isMatch: boolean;
  insights: string[];
}> {
  try {
    const panCardBytes = fs.readFileSync(panCardPath);
    const selfieBytes = fs.readFileSync(selfiePath);
    
    const systemPrompt = `You are an expert face verification system. 
    Compare the face in the PAN card photo with the selfie photo.
    
    Provide:
    - Face match score (0-100, where 100 is perfect match)
    - Whether faces match (true/false) - consider 70+ as a match
    - Insights about the comparison (lighting, angle, quality issues, etc.)
    
    Respond with JSON in the specified format.`;

    const response = await ai.models.generateContent({
      model: "gemini-2.5-pro",
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
        responseSchema: {
          type: "object",
          properties: {
            faceMatchScore: { type: "number" },
            isMatch: { type: "boolean" },
            insights: {
              type: "array",
              items: { type: "string" }
            }
          }
        }
      },
      contents: [
        {
          inlineData: {
            data: panCardBytes.toString("base64"),
            mimeType: "image/jpeg",
          },
        },
        {
          inlineData: {
            data: selfieBytes.toString("base64"),
            mimeType: "image/jpeg",
          },
        },
        "Compare these two images for face verification according to the system instructions."
      ],
    });

    const rawJson = response.text;

    if (rawJson) {
      return JSON.parse(rawJson);
    } else {
      throw new Error("Empty response from Gemini AI");
    }
  } catch (error) {
    console.error("Error verifying face match:", error);
    throw new Error(`Failed to verify face match: ${error}`);
  }
}
