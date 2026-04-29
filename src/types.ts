export enum SessionStatus {
  IN_PROGRESS = 'in-progress',
  COMPLETED = 'completed',
}

export interface User {
  uid: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface ResponseScores {
  technical: number;
  communication: number;
  confidence: number;
}

export interface InterviewResponse {
  id?: string;
  sessionId: string;
  userId: string;
  question: string;
  answer: string;
  feedback: string;
  technicalScore: number;
  communicationScore: number;
  confidenceScore: number;
  overallScore: number;
  idealAnswer: string;
  improvementSuggestions: string[];
  createdAt: string;
}

export interface InterviewSession {
  id: string;
  userId: string;
  role: string;
  createdAt: string;
  overallScore?: number;
  status: SessionStatus;
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: 'create' | 'update' | 'delete' | 'list' | 'get' | 'write';
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  }
}
