import axios, { AxiosInstance, AxiosResponse } from 'axios';

export interface VerificationRequest {
  credentialId: string;
  verifierDID: string;
  proof?: string;
  requestedFields?: string[];
}

export interface VerificationResult {
  verified: boolean;
  credential?: {
    type: string;
    issuer: string;
    issuedAt: string;
    disclosedFields?: any;
  };
  proof?: {
    blockchainTx?: string;
    timestamp: string;
    signatureValid?: boolean;
  };
  error?: string;
}

export interface SelectiveDisclosureRequest {
  credentialId: string;
  fieldsToReveal: string[];
  verifierDID: string;
}

export interface SelectiveDisclosureResult {
  credentialId: string;
  disclosedFields: any;
  proof: string;
  timestamp: string;
}

export interface DIDDocument {
  '@context': string;
  id: string;
  verificationMethod: Array<{
    id: string;
    type: string;
    controller: string;
    publicKeyBase58: string;
  }>;
  authentication: string[];
}

export interface SDKConfig {
  apiKey?: string;
  baseURL?: string;
  did?: string;
  privateKey?: string;
  timeout?: number;
}

export class PixelGenesisSDK {
  private client: AxiosInstance;
  private config: Required<SDKConfig>;

  constructor(config: SDKConfig = {}) {
    this.config = {
      baseURL: 'http://localhost:5000',
      apiKey: '',
      did: '',
      privateKey: '',
      timeout: 30000,
      ...config
    };

    this.client = axios.create({
      baseURL: this.config.baseURL,
      timeout: this.config.timeout,
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'PixelGenesis-SDK/1.0.0',
        ...(this.config.apiKey && { 'Authorization': `Bearer ${this.config.apiKey}` }),
        ...(this.config.did && { 'X-User-DID': this.config.did })
      }
    });

    // Add response interceptor for error handling
    this.client.interceptors.response.use(
      (response: AxiosResponse) => response,
      (error) => {
        if (error.response) {
          throw new Error(`API Error: ${error.response.status} - ${error.response.data.error || error.message}`);
        } else if (error.request) {
          throw new Error('Network error: Unable to reach PixelGenesis API');
        } else {
          throw new Error(`SDK Error: ${error.message}`);
        }
      }
    );
  }

  /**
   * Verify a credential with optional selective disclosure
   */
  async verifyCredential(request: VerificationRequest): Promise<VerificationResult> {
    const response = await this.client.post<VerificationResult>('/api/verify', request);
    return response.data;
  }

  /**
   * Request selective disclosure of specific credential fields
   */
  async requestSelectiveDisclosure(
    request: SelectiveDisclosureRequest
  ): Promise<SelectiveDisclosureResult> {
    const response = await this.client.post<SelectiveDisclosureResult>(
      '/api/verify/selective', 
      request
    );
    return response.data;
  }

  /**
   * Resolve a DID document from the blockchain
   */
  async resolveDID(did: string): Promise<DIDDocument> {
    const response = await this.client.get<DIDDocument>(
      `/api/verify/did?did=${encodeURIComponent(did)}`
    );
    return response.data;
  }

  /**
   * Check API health status
   */
  async healthCheck(): Promise<{
    status: string;
    service: string;
    timestamp: string;
    version: string;
  }> {
    const response = await this.client.get('/api/verify/health');
    return response.data;
  }

  /**
   * Get SDK information and API endpoints
   */
  async getSDKInfo(): Promise<any> {
    const response = await this.client.get('/api/sdk');
    return response.data;
  }

  /**
   * Generate a verification link for sharing credentials
   */
  generateVerificationLink(credentialId: string, fields?: string[]): string {
    const params = new URLSearchParams({
      credentialId,
      ...(fields && { fields: fields.join(',') }),
      sdk: 'true',
      version: '1.0.0'
    });
    return `${this.config.baseURL}/verify/link?${params}`;
  }

  /**
   * Quick verification helper method
   */
  static async quickVerify(
    credentialId: string, 
    verifierDID: string, 
    config?: SDKConfig
  ): Promise<boolean> {
    const sdk = new PixelGenesisSDK(config);
    const result = await sdk.verifyCredential({ credentialId, verifierDID });
    return result.verified;
  }
}

// Export convenience functions
export async function verifyCredential(
  credentialId: string, 
  verifierDID: string, 
  config?: SDKConfig
): Promise<boolean> {
  return PixelGenesisSDK.quickVerify(credentialId, verifierDID, config);
}

export async function resolveDID(did: string, config?: SDKConfig): Promise<DIDDocument> {
  const sdk = new PixelGenesisSDK(config);
  return sdk.resolveDID(did);
}

// Default export
export default PixelGenesisSDK;