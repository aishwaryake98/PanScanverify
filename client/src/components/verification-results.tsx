import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { VerificationRecord } from "@shared/schema";
import { 
  BarChart3, 
  User, 
  IdCard, 
  Calendar, 
  Users, 
  UserCheck, 
  Check, 
  AlertTriangle, 
  X,
  CheckCircle2,
  Download,
  RotateCcw,
  Flag,
  Images,
  Brain,
  Info
} from "lucide-react";
import { apiRequest } from "@/lib/queryClient";

interface VerificationResultsProps {
  verificationId: string | null;
}

export default function VerificationResults({ verificationId }: VerificationResultsProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: record, isLoading } = useQuery<VerificationRecord>({
    queryKey: ['/api/verification', verificationId],
    enabled: !!verificationId,
    refetchInterval: (query) => {
      // Refetch every 2 seconds if still processing
      return query.state.data?.verificationStatus === 'processing' ? 2000 : false;
    },
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ status }: { status: string }) => {
      const response = await apiRequest("PATCH", `/api/verification/${verificationId}`, {
        verificationStatus: status
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/verification', verificationId] });
      toast({
        title: "Status Updated",
        description: "Verification status has been updated successfully.",
      });
    },
    onError: (error) => {
      toast({
        title: "Update Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const reprocessMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", `/api/verification/${verificationId}/reprocess`);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/verification', verificationId] });
      toast({
        title: "Reprocessing Started",
        description: "The verification is being reprocessed with updated algorithms.",
      });
    },
    onError: (error) => {
      toast({
        title: "Reprocess Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const downloadReport = async () => {
    try {
      const response = await fetch(`/api/verification/${verificationId}/report`);
      if (!response.ok) throw new Error('Failed to download report');
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `kyc-report-${verificationId}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      
      toast({
        title: "Report Downloaded",
        description: "Verification report has been downloaded successfully.",
      });
    } catch (error) {
      toast({
        title: "Download Failed",
        description: "Failed to download the verification report.",
        variant: "destructive",
      });
    }
  };

  if (!verificationId) {
    return (
      <Card className="bg-white shadow-sm border border-gray-200">
        <CardContent className="p-12 text-center">
          <BarChart3 className="mx-auto w-16 h-16 text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-600 mb-2">No Verification Started</h3>
          <p className="text-sm text-gray-500">Upload documents to begin the verification process</p>
        </CardContent>
      </Card>
    );
  }

  if (isLoading || !record) {
    return (
      <Card className="bg-white shadow-sm border border-gray-200">
        <CardContent className="p-12 text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
          <h3 className="text-lg font-medium text-gray-600 mb-2">Loading Results...</h3>
          <p className="text-sm text-gray-500">Please wait while we fetch the verification data</p>
        </CardContent>
      </Card>
    );
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'verified':
        return <Badge className="bg-success/10 text-success hover:bg-success/20"><Check className="mr-1 w-3 h-3" />Verified</Badge>;
      case 'review_required':
        return <Badge className="bg-warning/10 text-warning hover:bg-warning/20"><AlertTriangle className="mr-1 w-3 h-3" />Review Required</Badge>;
      case 'failed':
        return <Badge className="bg-error/10 text-error hover:bg-error/20"><X className="mr-1 w-3 h-3" />Failed</Badge>;
      case 'processing':
        return <Badge className="bg-primary/10 text-primary hover:bg-primary/20"><div className="animate-spin rounded-full h-3 w-3 border-b border-primary mr-1"></div>Processing</Badge>;
      default:
        return <Badge variant="secondary">Unknown</Badge>;
    }
  };

  const getConfidenceColor = (score: number) => {
    if (score >= 90) return 'bg-success';
    if (score >= 70) return 'bg-warning';
    return 'bg-error';
  };

  const fields = [
    { key: 'fullName', label: 'Full Name', icon: User, value: record.extractedData?.fullName },
    { key: 'panNumber', label: 'PAN Number', icon: IdCard, value: record.extractedData?.panNumber },
    { key: 'dateOfBirth', label: 'Date of Birth', icon: Calendar, value: record.extractedData?.dateOfBirth },
    { key: 'fatherName', label: "Father's Name", icon: Users, value: record.extractedData?.fatherName },
  ];

  const faceVerificationField = {
    key: 'face',
    label: 'Face Verification',
    icon: UserCheck,
    value: record.confidenceScores?.face ? 'Selfie matches PAN photo' : 'Pending verification',
  };

  return (
    <Card className="bg-white shadow-sm border border-gray-200">
      <CardHeader className="border-b border-gray-100">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg font-semibold text-secondary flex items-center">
              <BarChart3 className="mr-3 text-primary" />
              Verification Results
            </CardTitle>
            <p className="text-sm text-gray-600 mt-1">AI-extracted information and verification status</p>
          </div>
          <div className="text-right">
            <div className="flex items-center space-x-2 text-sm">
              <span className="text-gray-600">Overall Score:</span>
              <Badge className={`${
                record.confidenceScores?.overall ? 
                  record.confidenceScores.overall >= 85 ? 'bg-success text-white' : 
                  record.confidenceScores.overall >= 70 ? 'bg-warning text-white' : 
                  'bg-error text-white'
                : 'bg-gray-400 text-white'
              } font-bold`} data-testid="overall-score">
                {record.confidenceScores?.overall || 0}%
              </Badge>
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Last updated: {record.updatedAt ? new Date(record.updatedAt).toLocaleTimeString() : 'Unknown'}
            </p>
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="p-6">
        <div className="overflow-x-auto">
          <table className="w-full" data-testid="verification-table">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left py-3 px-4 text-sm font-semibold text-secondary">Field</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-secondary">Extracted Value</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-secondary">Confidence</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-secondary">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {fields.map((field) => {
                const confidence = record.confidenceScores?.[field.key as keyof typeof record.confidenceScores] as number || 0;
                const Icon = field.icon;
                
                return (
                  <tr key={field.key} className="hover:bg-gray-50" data-testid={`row-${field.key}`}>
                    <td className="py-4 px-4">
                      <div className="flex items-center">
                        <Icon className="mr-2 text-gray-400 w-4 h-4" />
                        <span className="text-sm font-medium text-secondary">{field.label}</span>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <span className="text-sm text-secondary" data-testid={`value-${field.key}`}>
                        {field.value || 'Not extracted'}
                      </span>
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center space-x-2">
                        <Progress 
                          value={confidence} 
                          className="w-16 h-2"
                        />
                        <span className="text-xs font-medium" data-testid={`confidence-${field.key}`}>
                          {confidence}%
                        </span>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      {confidence >= 85 ? (
                        <Badge className="bg-success/10 text-success"><Check className="mr-1 w-3 h-3" />Verified</Badge>
                      ) : confidence >= 70 ? (
                        <Badge className="bg-warning/10 text-warning"><AlertTriangle className="mr-1 w-3 h-3" />Review Required</Badge>
                      ) : confidence > 0 ? (
                        <Badge className="bg-error/10 text-error"><X className="mr-1 w-3 h-3" />Failed</Badge>
                      ) : (
                        <Badge variant="secondary">Pending</Badge>
                      )}
                    </td>
                  </tr>
                );
              })}
              
              {/* Face Verification Row */}
              <tr className="hover:bg-gray-50" data-testid="row-face">
                <td className="py-4 px-4">
                  <div className="flex items-center">
                    <UserCheck className="mr-2 text-gray-400 w-4 h-4" />
                    <span className="text-sm font-medium text-secondary">Face Verification</span>
                  </div>
                </td>
                <td className="py-4 px-4">
                  <span className="text-sm text-secondary" data-testid="value-face">
                    {faceVerificationField.value}
                  </span>
                </td>
                <td className="py-4 px-4">
                  <div className="flex items-center space-x-2">
                    <Progress 
                      value={record.confidenceScores?.face || 0} 
                      className="w-16 h-2"
                    />
                    <span className="text-xs font-medium" data-testid="confidence-face">
                      {record.confidenceScores?.face || 0}%
                    </span>
                  </div>
                </td>
                <td className="py-4 px-4">
                  {getStatusBadge(
                    (record.confidenceScores?.face || 0) >= 85 ? 'verified' : 
                    (record.confidenceScores?.face || 0) >= 70 ? 'review_required' : 
                    (record.confidenceScores?.face || 0) > 0 ? 'failed' : 'processing'
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
        
        {/* Document Preview and AI Insights */}
        <div className="border-t border-gray-100 mt-6 pt-6 bg-gray-50 rounded-lg p-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Document Preview */}
            <div>
              <h4 className="text-sm font-semibold text-secondary mb-3 flex items-center">
                <Images className="mr-2 w-4 h-4" />
                Document Preview
              </h4>
              <div className="grid grid-cols-2 gap-3">
                <div className="aspect-[3/2] bg-white rounded-lg border border-gray-200 overflow-hidden">
                  <img 
                    src={`/api/uploads/${record.panCardUrl?.split('/').pop()}`}
                    alt="PAN Card Preview"
                    className="w-full h-full object-cover cursor-pointer hover:opacity-75 transition-opacity"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.style.display = 'none';
                      const parent = target.parentElement;
                      if (parent) {
                        parent.innerHTML = '<div class="flex flex-col items-center justify-center h-full"><IdCard class="w-8 h-8 text-gray-400 mb-2" /><span class="text-xs text-gray-500">PAN Card</span></div>';
                      }
                    }}
                    onClick={() => window.open(`/api/uploads/${record.panCardUrl?.split('/').pop()}`, '_blank')}
                    data-testid="img-pan-preview"
                  />
                </div>
                <div className="aspect-[3/2] bg-white rounded-lg border border-gray-200 overflow-hidden">
                  <img 
                    src={`/api/uploads/${record.selfieUrl?.split('/').pop()}`}
                    alt="Selfie Preview"
                    className="w-full h-full object-cover cursor-pointer hover:opacity-75 transition-opacity"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.style.display = 'none';
                      const parent = target.parentElement;
                      if (parent) {
                        parent.innerHTML = '<div class="flex flex-col items-center justify-center h-full"><UserCheck class="w-8 h-8 text-gray-400 mb-2" /><span class="text-xs text-gray-500">Selfie</span></div>';
                      }
                    }}
                    onClick={() => window.open(`/api/uploads/${record.selfieUrl?.split('/').pop()}`, '_blank')}
                    data-testid="img-selfie-preview"
                  />
                </div>
              </div>
              <p className="text-xs text-gray-500 mt-2">Click images to view full size</p>
            </div>
            
            {/* AI Insights */}
            <div>
              <h4 className="text-sm font-semibold text-secondary mb-3 flex items-center">
                <Brain className="mr-2 w-4 h-4" />
                AI Insights
              </h4>
              <div className="space-y-2">
                {record.aiInsights?.notes?.slice(0, 4).map((note, index) => (
                  <div key={index} className="flex items-start space-x-2">
                    <Info className="text-blue-500 text-sm mt-0.5 w-3 h-3 flex-shrink-0" />
                    <span className="text-xs text-gray-700">{note}</span>
                  </div>
                )) || [
                  <div key="no-insights" className="flex items-center space-x-2">
                    <Info className="text-gray-400 text-sm w-3 h-3" />
                    <span className="text-xs text-gray-500">No insights available yet</span>
                  </div>
                ]}
              </div>
            </div>
          </div>
        </div>
        
        {/* Action Buttons */}
        <div className="border-t border-gray-100 mt-6 pt-6">
          <div className="flex flex-col sm:flex-row justify-between items-center space-y-3 sm:space-y-0 sm:space-x-4">
            <div className="flex space-x-3 w-full sm:w-auto">
              <Button 
                className="flex-1 sm:flex-none bg-success hover:bg-success/90 text-white"
                onClick={() => updateStatusMutation.mutate({ status: 'verified' })}
                disabled={updateStatusMutation.isPending}
                data-testid="button-approve"
              >
                <CheckCircle2 className="mr-2 w-4 h-4" />
                Approve KYC
              </Button>
              <Button 
                className="flex-1 sm:flex-none bg-warning hover:bg-warning/90 text-white"
                onClick={() => updateStatusMutation.mutate({ status: 'review_required' })}
                disabled={updateStatusMutation.isPending}
                data-testid="button-flag"
              >
                <Flag className="mr-2 w-4 h-4" />
                Flag for Review
              </Button>
            </div>
            <div className="flex space-x-2 w-full sm:w-auto">
              <Button 
                variant="outline"
                className="flex-1 sm:flex-none"
                onClick={downloadReport}
                data-testid="button-download"
              >
                <Download className="mr-2 w-4 h-4" />
                Download Report
              </Button>
              <Button 
                className="flex-1 sm:flex-none bg-primary hover:bg-primary/90 text-white"
                onClick={() => reprocessMutation.mutate()}
                disabled={reprocessMutation.isPending || record?.verificationStatus === 'processing'}
                data-testid="button-reprocess"
              >
                <RotateCcw className="mr-2 w-4 h-4" />
                {reprocessMutation.isPending ? 'Processing...' : 'Re-process'}
              </Button>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
