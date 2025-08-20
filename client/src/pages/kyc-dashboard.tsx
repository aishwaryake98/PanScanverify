import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Shield, Bot, Settings, Clock, ShieldCheck, Percent } from "lucide-react";
import FileUpload from "@/components/file-upload";
import VerificationResults from "@/components/verification-results";
import ProcessingStatus from "@/components/processing-status";

export default function KYCDashboard() {
  const [currentVerificationId, setCurrentVerificationId] = useState<string | null>(null);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200" data-testid="header">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
                  <Shield className="text-white text-lg" data-testid="logo-icon" />
                </div>
              </div>
              <div className="ml-4">
                <h1 className="text-xl font-semibold text-secondary" data-testid="app-title">KYC Verification</h1>
                <p className="text-sm text-gray-500" data-testid="app-subtitle">AI-Powered Document Authentication</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2 text-sm text-gray-600">
                <Bot className="text-primary w-4 h-4" />
                <span data-testid="ai-powered-text">Powered by Gemini AI</span>
              </div>
              <Button 
                variant="default" 
                className="bg-primary hover:bg-primary/90 text-white"
                data-testid="button-settings"
              >
                <Settings className="mr-2 w-4 h-4" />
                Settings
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Progress Indicator */}
        <div className="mb-8" data-testid="progress-section">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-2xl font-bold text-secondary" data-testid="process-title">Document Verification Process</h2>
            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <Clock className="w-4 h-4" />
              <span data-testid="estimated-time">Estimated time: 2-3 minutes</span>
            </div>
          </div>
          
          {/* Progress Steps */}
          <div className="flex items-center space-x-4 mb-6">
            <div className="flex items-center">
              <div className="w-10 h-10 bg-success rounded-full flex items-center justify-center">
                <ShieldCheck className="text-white w-5 h-5" />
              </div>
              <span className="ml-2 text-sm font-medium text-success" data-testid="step-upload">Upload Documents</span>
            </div>
            <div className="flex-1 h-px bg-success"></div>
            <div className="flex items-center">
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
                currentVerificationId ? 'bg-primary animate-pulse' : 'bg-gray-300'
              }`}>
                <Bot className={`w-5 h-5 ${currentVerificationId ? 'text-white animate-spin' : 'text-gray-500'}`} />
              </div>
              <span className={`ml-2 text-sm font-medium ${
                currentVerificationId ? 'text-primary' : 'text-gray-500'
              }`} data-testid="step-processing">AI Processing</span>
            </div>
            <div className="flex-1 h-px bg-gray-300"></div>
            <div className="flex items-center">
              <div className="w-10 h-10 bg-gray-300 rounded-full flex items-center justify-center">
                <ShieldCheck className="text-gray-500 w-5 h-5" />
              </div>
              <span className="ml-2 text-sm font-medium text-gray-500" data-testid="step-complete">Verification Complete</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* File Upload Section */}
          <div className="lg:col-span-1 space-y-6">
            <FileUpload onVerificationStart={setCurrentVerificationId} />
            <ProcessingStatus verificationId={currentVerificationId} />
          </div>
          
          {/* Verification Results Section */}
          <div className="lg:col-span-2">
            <VerificationResults verificationId={currentVerificationId} />
            
            {/* System Stats */}
            <div className="mt-6 grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card className="bg-white shadow-sm border border-gray-200">
                <CardContent className="p-6">
                  <div className="flex items-center">
                    <div className="w-12 h-12 bg-success/10 rounded-lg flex items-center justify-center">
                      <ShieldCheck className="text-success text-xl" />
                    </div>
                    <div className="ml-4">
                      <p className="text-2xl font-bold text-secondary" data-testid="stat-verified">1,247</p>
                      <p className="text-sm text-gray-600">Verified Today</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card className="bg-white shadow-sm border border-gray-200">
                <CardContent className="p-6">
                  <div className="flex items-center">
                    <div className="w-12 h-12 bg-warning/10 rounded-lg flex items-center justify-center">
                      <Clock className="text-warning text-xl" />
                    </div>
                    <div className="ml-4">
                      <p className="text-2xl font-bold text-secondary" data-testid="stat-processing">2.3s</p>
                      <p className="text-sm text-gray-600">Avg Processing</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card className="bg-white shadow-sm border border-gray-200">
                <CardContent className="p-6">
                  <div className="flex items-center">
                    <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center">
                      <Percent className="text-primary text-xl" />
                    </div>
                    <div className="ml-4">
                      <p className="text-2xl font-bold text-secondary" data-testid="stat-accuracy">94.8%</p>
                      <p className="text-sm text-gray-600">Accuracy Rate</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
