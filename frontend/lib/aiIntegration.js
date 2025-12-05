import { vaultStorage } from './vaultStorage';

export class AIIntegration {
  constructor() {
    this.authorizedAgents = new Map();
  }

  async requestCredentialForAI(aiAgentId, credentialType, purpose, requestedFields = []) {
    // Check if agent is already authorized
    const isAuthorized = await this.checkAgentAuthorization(aiAgentId);
    
    if (!isAuthorized) {
      const granted = await this.requestUserPermission(
        `AI Agent ${aiAgentId} requests ${credentialType} for: ${purpose}`,
        requestedFields
      );
      
      if (!granted) {
        throw new Error('User denied permission for AI agent');
      }
      
      // Store authorization
      await this.authorizeAgent(aiAgentId, credentialType, requestedFields);
    }

    return await this.generateAICredential(credentialType, aiAgentId, requestedFields);
  }

  async requestUserPermission(message, requestedFields) {
    // In a real implementation, this would show a UI dialog
    // For now, we'll use a mock implementation
    return new Promise((resolve) => {
      const userResponse = confirm(
        `${message}\n\nRequested fields: ${requestedFields.join(', ') || 'All fields'}\n\nDo you grant permission?`
      );
      resolve(userResponse);
    });
  }

  async generateAICredential(credentialType, aiAgentId, requestedFields) {
    const credentials = await vaultStorage.getCredentials();
    const relevantCreds = credentials.filter(cred => 
      cred.type === credentialType || credentialType === 'all'
    );

    // Apply selective disclosure based on requested fields
    const disclosedCredentials = relevantCreds.map(cred => {
      if (requestedFields.length === 0) {
        return cred; // Return all fields if none specified
      }

      const disclosed = {};
      requestedFields.forEach(field => {
        if (cred[field] !== undefined) {
          disclosed[field] = cred[field];
        }
      });

      return {
        ...disclosed,
        id: cred.id,
        type: cred.type,
        proof: cred.proof
      };
    });

    return {
      agentId: aiAgentId,
      credentials: disclosedCredentials,
      timestamp: new Date().toISOString(),
      purpose: 'AI processing',
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() // 24 hours
    };
  }

  async authorizeAgent(agentId, credentialType, allowedFields) {
    this.authorizedAgents.set(agentId, {
      credentialType,
      allowedFields,
      authorizedAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() // 1 week
    });

    // Store in vault for persistence
    await vaultStorage.saveUserKeys({
      key: `ai_agent_${agentId}`,
      ...this.authorizedAgents.get(agentId)
    });
  }

  async checkAgentAuthorization(agentId) {
    if (this.authorizedAgents.has(agentId)) {
      const auth = this.authorizedAgents.get(agentId);
      if (new Date(auth.expiresAt) > new Date()) {
        return true;
      }
      // Remove expired authorization
      this.authorizedAgents.delete(agentId);
    }
    return false;
  }

  async revokeAgentAuthorization(agentId) {
    this.authorizedAgents.delete(agentId);
    await vaultStorage.saveUserKeys({
      key: `ai_agent_${agentId}`,
      revoked: true,
      revokedAt: new Date().toISOString()
    });
  }
}

export const aiIntegration = new AIIntegration();