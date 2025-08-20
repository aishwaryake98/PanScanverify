import { apiRequest } from "@/lib/queryClient";

export interface UploadResponse {
  id: string;
  status: string;
}

export async function uploadDocuments(formData: FormData): Promise<UploadResponse> {
  const response = await apiRequest("POST", "/api/verification", formData);
  return response.json();
}

export async function getVerificationRecord(id: string) {
  const response = await apiRequest("GET", `/api/verification/${id}`);
  return response.json();
}

export async function updateVerificationStatus(id: string, status: string) {
  const response = await apiRequest("PATCH", `/api/verification/${id}`, {
    verificationStatus: status
  });
  return response.json();
}

export async function getAllVerificationRecords() {
  const response = await apiRequest("GET", "/api/verification");
  return response.json();
}
