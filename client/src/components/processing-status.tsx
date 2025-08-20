import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle, Eye, UserCheck, Shield, Clock } from "lucide-react";
import { VerificationRecord } from "@shared/schema";

interface ProcessingStatusProps {
  verificationId: string | null;
}

export default function ProcessingStatus({ verificationId }: ProcessingStatusProps) {
  const { data: record } = useQuery<VerificationRecord>({
    queryKey: ['/api/verification', verificationId],
    enabled: !!verificationId,
    refetchInterval: (query) => {
      return query.state.data?.verificationStatus === 'processing' ? 2000 : false;
    },
  });

  const steps = [
    {
      key: 'upload',
      icon: CheckCircle,
      label: 'Document Upload',
      description: 'Files uploaded successfully',
      status: verificationId ? 'complete' : 'pending'
    },
    {
      key: 'ocr',
      icon: Eye,
      label: 'OCR Extraction',
      description: 'Extracting text from documents',
      status: record?.extractedData?.fullName ? 'complete' : 
              record?.verificationStatus === 'processing' ? 'processing' : 'pending'
    },
    {
      key: 'face',
      icon: UserCheck,
      label: 'Face Verification',
      description: 'Comparing facial features',
      status: record?.confidenceScores?.face ? 'complete' :
              record?.extractedData?.fullName ? 'processing' : 'pending'
    },
    {
      key: 'fraud',
      icon: Shield,
      label: 'Fraud Detection',
      description: 'Analyzing document authenticity',
      status: record?.verificationStatus && record.verificationStatus !== 'processing' ? 'complete' :
              record?.confidenceScores?.face ? 'processing' : 'pending'
    },
  ];

  const getStepStyle = (status: string) => {
    switch (status) {
      case 'complete':
        return 'bg-success/10 text-success border-success/20';
      case 'processing':
        return 'bg-primary/10 text-primary border-primary/20';
      default:
        return 'bg-gray-50 text-gray-600 border-gray-200';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'complete':
        return 'Complete';
      case 'processing':
        return 'Processing...';
      default:
        return 'Pending';
    }
  };

  const getIconStyle = (status: string) => {
    switch (status) {
      case 'complete':
        return 'text-success';
      case 'processing':
        return 'text-primary animate-pulse';
      default:
        return 'text-gray-400';
    }
  };

  return (
    <Card className="bg-white shadow-sm border border-gray-200">
      <CardHeader>
        <CardTitle className="text-lg font-semibold text-secondary flex items-center">
          <Clock className="mr-3 text-primary" />
          Processing Status
        </CardTitle>
      </CardHeader>
      
      <CardContent className="p-6">
        <div className="space-y-4">
          {steps.map((step) => {
            const Icon = step.icon;
            
            return (
              <div 
                key={step.key}
                className={`flex items-center justify-between p-3 rounded-lg border ${getStepStyle(step.status)}`}
                data-testid={`status-${step.key}`}
              >
                <div className="flex items-center space-x-3">
                  <Icon className={`w-5 h-5 ${getIconStyle(step.status)}`} />
                  <div>
                    <span className="text-sm font-medium block">{step.label}</span>
                    <span className="text-xs opacity-75">{step.description}</span>
                  </div>
                </div>
                <Badge 
                  variant="outline" 
                  className={`text-xs font-medium ${
                    step.status === 'complete' ? 'border-success text-success' :
                    step.status === 'processing' ? 'border-primary text-primary' :
                    'border-gray-400 text-gray-500'
                  }`}
                  data-testid={`badge-${step.key}`}
                >
                  {getStatusText(step.status)}
                </Badge>
              </div>
            );
          })}
        </div>
        
        {record && (
          <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
            <div className="flex items-center space-x-2 text-sm">
              <Clock className="w-4 h-4 text-blue-600" />
              <span className="text-blue-800 font-medium">
                Processing Time: {record.aiInsights?.processingTime || 0}s
              </span>
            </div>
            {record.aiInsights?.documentQuality && (
              <div className="mt-1 text-xs text-blue-700">
                Document Quality: {record.aiInsights.documentQuality}
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
