import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Upload, IdCard, Camera, Trash2, CheckCircle } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

interface FileUploadProps {
  onVerificationStart: (id: string) => void;
}

export default function FileUpload({ onVerificationStart }: FileUploadProps) {
  const [panCard, setPanCard] = useState<File | null>(null);
  const [selfie, setSelfie] = useState<File | null>(null);
  const { toast } = useToast();

  const uploadMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const response = await apiRequest("POST", "/api/verification", formData);
      return response.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Upload Successful",
        description: "Documents uploaded successfully. AI processing started.",
      });
      onVerificationStart(data.id);
      // Reset form
      setPanCard(null);
      setSelfie(null);
    },
    onError: (error) => {
      toast({
        title: "Upload Failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleFileSelect = (file: File, type: 'panCard' | 'selfie') => {
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "File Too Large",
        description: "Please select a file smaller than 5MB.",
        variant: "destructive",
      });
      return;
    }

    if (!['image/jpeg', 'image/jpg', 'image/png'].includes(file.type)) {
      toast({
        title: "Invalid File Type",
        description: "Please select a JPEG or PNG image.",
        variant: "destructive",
      });
      return;
    }

    if (type === 'panCard') {
      setPanCard(file);
    } else {
      setSelfie(file);
    }
  };

  const handleSubmit = () => {
    if (!panCard || !selfie) {
      toast({
        title: "Missing Files",
        description: "Please upload both PAN card and selfie images.",
        variant: "destructive",
      });
      return;
    }

    const formData = new FormData();
    formData.append('panCard', panCard);
    formData.append('selfie', selfie);

    uploadMutation.mutate(formData);
  };

  const UploadZone = ({ 
    type, 
    file, 
    icon: Icon, 
    title, 
    description 
  }: {
    type: 'panCard' | 'selfie';
    file: File | null;
    icon: any;
    title: string;
    description: string;
  }) => (
    <div className="mb-4">
      <label className="block text-sm font-medium text-secondary mb-2">{title}</label>
      
      {!file ? (
        <div 
          className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-primary transition-colors cursor-pointer group"
          onClick={() => {
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = 'image/jpeg,image/jpg,image/png';
            input.onchange = (e) => {
              const file = (e.target as HTMLInputElement).files?.[0];
              if (file) handleFileSelect(file, type);
            };
            input.click();
          }}
          data-testid={`upload-zone-${type}`}
        >
          <div className="space-y-2">
            <Icon className="mx-auto text-4xl text-gray-400 group-hover:text-primary transition-colors w-12 h-12" />
            <p className="text-sm text-gray-600">
              Drag & drop your {title.toLowerCase()} or <span className="text-primary font-medium">browse files</span>
            </p>
            <p className="text-xs text-gray-500">PNG, JPG up to 5MB</p>
          </div>
        </div>
      ) : (
        <div className="bg-gray-50 rounded-lg p-4" data-testid={`preview-${type}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <CheckCircle className="text-success text-xl" />
              <div>
                <p className="text-sm font-medium text-secondary">{file.name}</p>
                <p className="text-xs text-gray-500">
                  {(file.size / (1024 * 1024)).toFixed(1)} MB • Uploaded successfully
                </p>
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => type === 'panCard' ? setPanCard(null) : setSelfie(null)}
              data-testid={`button-remove-${type}`}
            >
              <Trash2 className="w-4 h-4 text-error" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <Card className="bg-white shadow-sm border border-gray-200">
      <CardHeader className="border-b border-gray-100">
        <CardTitle className="text-lg font-semibold text-secondary flex items-center">
          <Upload className="mr-3 text-primary" />
          Document Upload
        </CardTitle>
        <p className="text-sm text-gray-600 mt-1">Upload your PAN card and take a selfie for verification</p>
      </CardHeader>
      
      <CardContent className="p-6">
        <UploadZone
          type="panCard"
          file={panCard}
          icon={IdCard}
          title="PAN Card (Front Side)"
          description="Clear image of your PAN card"
        />
        
        <UploadZone
          type="selfie"
          file={selfie}
          icon={Camera}
          title="Selfie Verification"
          description="Clear front-facing photo"
        />
        
        <Button 
          className="w-full bg-primary hover:bg-primary/90 text-white"
          onClick={handleSubmit}
          disabled={!panCard || !selfie || uploadMutation.isPending}
          data-testid="button-start-verification"
        >
          {uploadMutation.isPending ? (
            <>
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
              Processing...
            </>
          ) : (
            <>
              <Upload className="mr-2 w-4 h-4" />
              Start AI Verification
            </>
          )}
        </Button>
      </CardContent>
    </Card>
  );
}
