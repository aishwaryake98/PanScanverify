import OpenAI from "openai";
import * as fs from "fs";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || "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"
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
  aiInsights: AIInsights;
}> {
  try {
    const startTime = Date.now();
    
    // Read and encode the image
    const imageBuffer = fs.readFileSync(imagePath);
    const base64Image = imageBuffer.toString('base64');

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `You are an expert OCR system specialized in extracting data from Indian PAN cards. 
          Analyze the PAN card image and extract the following information:
          - Full Name (as written on the card)
          - PAN Number (10-character alphanumeric code)
          - Date of Birth (format: DD/MM/YYYY)
          - Father's Name (as written on the card)
          
          Also assess:
          - Document quality (excellent/good/poor)
          - Any signs of tampering or forgery
          - Confidence scores for each extracted field (0-100)
          
          Respond with JSON in this exact format:
          {
            "extractedData": {
              "fullName": "extracted name or null",
              "panNumber": "extracted PAN or null", 
              "dateOfBirth": "DD/MM/YYYY or null",
              "fatherName": "extracted father name or null"
            },
            "confidenceScores": {
              "name": 85,
              "pan": 95,
              "dob": 80,
              "father": 75,
              "overall": 84
            },
            "aiInsights": {
              "documentQuality": "excellent/good/poor",
              "tamperingDetected": false,
              "notes": ["any observations about the document"]
            }
          }`
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "Please extract all information from this PAN card image and provide confidence scores."
            },
            {
              type: "image_url",
              image_url: {
                url: `data:image/jpeg;base64,${base64Image}`
              }
            }
          ]
        }
      ],
      response_format: { type: "json_object" },
      max_tokens: 1000,
    });

    const processingTime = Date.now() - startTime;
    const result = JSON.parse(response.choices[0].message.content || '{}');

    return {
      extractedData: result.extractedData || {},
      confidenceScores: result.confidenceScores || {},
      aiInsights: {
        ...result.aiInsights,
        processingTime
      }
    };

  } catch (error) {
    console.error("Error extracting PAN card data:", error);
    return {
      extractedData: {},
      confidenceScores: { overall: 0 },
      aiInsights: {
        documentQuality: "poor",
        tamperingDetected: false,
        processingTime: 0,
        notes: [`Error processing document: ${error instanceof Error ? error.message : 'Unknown error'}`]
      }
    };
  }
}

export async function verifyFaceMatch(panCardPath: string, selfiePath: string): Promise<{
  faceMatchScore: number;
  confidence: number;
  insights: AIInsights;
}> {
  try {
    const startTime = Date.now();

    // Read and encode both images
    const panCardBuffer = fs.readFileSync(panCardPath);
    const selfieBuffer = fs.readFileSync(selfiePath);
    const panCardBase64 = panCardBuffer.toString('base64');
    const selfieBase64 = selfieBuffer.toString('base64');

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `You are an expert face verification system. Compare the face in the PAN card with the face in the selfie photo.
          
          Analyze:
          - Facial features similarity (eyes, nose, mouth, face shape)
          - Age consistency
          - Image quality of both photos
          - Any signs of photo manipulation
          
          Provide a match score from 0-100 and confidence level.
          
          Respond with JSON in this exact format:
          {
            "faceMatchScore": 85,
            "confidence": 92,
            "insights": {
              "documentQuality": "good",
              "tamperingDetected": false,
              "notes": ["detailed analysis of the comparison"]
            }
          }`
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: "Please compare these two photos - the first is from a PAN card, the second is a selfie. Verify if they show the same person."
            },
            {
              type: "image_url",
              image_url: {
                url: `data:image/jpeg;base64,${panCardBase64}`
              }
            },
            {
              type: "image_url",
              image_url: {
                url: `data:image/jpeg;base64,${selfieBase64}`
              }
            }
          ]
        }
      ],
      response_format: { type: "json_object" },
      max_tokens: 800,
    });

    const processingTime = Date.now() - startTime;
    const result = JSON.parse(response.choices[0].message.content || '{}');

    return {
      faceMatchScore: result.faceMatchScore || 0,
      confidence: result.confidence || 0,
      insights: {
        ...result.insights,
        processingTime
      }
    };

  } catch (error) {
    console.error("Error verifying face match:", error);
    return {
      faceMatchScore: 0,
      confidence: 0,
      insights: {
        documentQuality: "poor",
        tamperingDetected: false,
        processingTime: 0,
        notes: [`Error processing face verification: ${error instanceof Error ? error.message : 'Unknown error'}`]
      }
    };
  }
}