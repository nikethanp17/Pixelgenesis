import { Controller, Post, Body, Get, Query, Headers } from '@nestjs/common';
import { VerificationService } from './verification.service';
import { ApiOperation, ApiTags, ApiResponse } from '@nestjs/swagger';

class VerificationRequestDto {
  credentialId: string;
  verifierDID: string;
  proof?: string;
  requestedFields?: string[];
}

class SelectiveDisclosureDto {
  credentialId: string;
  fieldsToReveal: string[];
  verifierDID: string;
}

@ApiTags('Verification')
@Controller('api/verify')
export class VerificationController {
  constructor(private readonly verificationService: VerificationService) {}

  @Post()
  @ApiOperation({ summary: 'Verify a credential with selective disclosure' })
  async verifyCredential(@Body() request: VerificationRequestDto) {
    return this.verificationService.verifyCredential(request);
  }

  @Post('selective')
  @ApiOperation({ summary: 'Request selective disclosure of credential fields' })
  async selectiveDisclosure(@Body() request: SelectiveDisclosureDto) {
    return this.verificationService.handleSelectiveDisclosure(request);
  }

  @Get('did/:did')
  @ApiOperation({ summary: 'Resolve a DID document' })
  async resolveDID(@Query('did') did: string) {
    return this.verificationService.resolveDID(did);
  }

  @Get('health')
  @ApiOperation({ summary: 'Health check for verification service' })
  async healthCheck() {
    return {
      status: 'operational',
      service: 'PixelGenesis Verification API',
      timestamp: new Date().toISOString(),
      version: '1.0.0'
    };
  }

  @Get('sdk')
  @ApiOperation({ summary: 'Get SDK information for developers' })
  async getSDKInfo() {
    return {
      name: 'PixelGenesis Verification SDK',
      version: '1.0.0',
      endpoints: {
        baseURL: process.env.API_URL || 'https://api.pixelgenesis.io',
        verification: '/api/verify',
        selectiveDisclosure: '/api/verify/selective',
        didResolution: '/api/verify/did'
      },
      authentication: 'DID-based JWT tokens',
      examples: {
        javascript: `
// Verify a credential
const result = await fetch('https://api.pixelgenesis.io/api/verify', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer YOUR_DID_JWT'
  },
  body: JSON.stringify({
    credentialId: 'urn:uuid:credential-id',
    verifierDID: 'did:pixelgenesis:verifier:abc123',
    requestedFields: ['name', 'age'] // Optional selective disclosure
  })
});
        `,
        curl: `
curl -X POST https://api.pixelgenesis.io/api/verify \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer YOUR_DID_JWT" \\
  -d '{
    "credentialId": "urn:uuid:credential-id",
    "verifierDID": "did:pixelgenesis:verifier:abc123"
  }'
        `
      }
    };
  }
}
