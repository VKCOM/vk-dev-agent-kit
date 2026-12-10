export interface TokenData {
  accessToken: string;
  expiresAt: number | null;
  obtainedAt: number;
  testMode?: boolean;
}

export interface UnprofiledToken extends TokenData {
  schemaVersion?: never;
  profile?: never;
}

export interface StoredToken extends TokenData {
  schemaVersion: 1;
  profile: string;
}

export type StoredCredential = StoredToken | UnprofiledToken;

export interface TokenStatus {
  authorized: boolean;
  expiresAt: number | null;
  obtainedAt: number | null;
  testMode: boolean;
}

export interface LoginStatus {
  status: 'unauthorized' | 'pending' | 'authorized' | 'failed' | 'expired' | 'cancelled';
  authorizationUrl?: string;
  expiresAt?: number;
  message: string;
  testMode?: boolean;
  errorCode?: string;
  stage?: LoginStage;
}

export type LoginStage = 'get_auth_code' | 'code_auth_token' | 'keychain';
