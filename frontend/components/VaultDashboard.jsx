'use client';
import { useState, useEffect } from 'react';
import { useWebCrypto } from '../hooks/useWebCrypto';
import { useBlockchain } from '../hooks/useBlockchain';
import CredentialCard from './CredentialCard';
import AddCredentialModal from './AddCredentialModal';

export default function VaultDashboard() {
  const [credentials, setCredentials] = useState([]);
  const [userDID, setUserDID] = useState('');
  const { encryptData, decryptData, generateKeyPair } = useWebCrypto();
  const { registerDID, storeCredentialProof } = useBlockchain();

  useEffect(() => {
    initializeVault();
  }, []);

  const initializeVault = async () => {
    // Generate user DID and keys
    const { did, keyPair } = await generateUserIdentity();
    setUserDID(did);
    
    // Load encrypted credentials from IndexedDB
    const stored = await loadFromVault();
    setCredentials(stored);
  };

  const addCredential = async (credentialData) => {
    // Encrypt client-side before any network call
    const encryptedCredential = await encryptData(
      JSON.stringify(credentialData),
      await getUserKey()
    );

    // Store encrypted in local vault
    await saveToVault(encryptedCredential);

    // Store proof on blockchain (hash only)
    const proofHash = await storeCredentialProof(credentialData);
    
    setCredentials(prev => [...prev, { ...credentialData, proofHash }]);
  };

  return (
    <div className="vault-container">
      <header className="vault-header">
        <h1>🔐 PixelGenesis Vault</h1>
        <div className="user-did">DID: {userDID}</div>
      </header>
      
      <div className="vault-actions">
        <button onClick={() => document.getElementById('add-modal').showModal()}>
          + Add Credential
        </button>
        <button onClick={exportVault}>Export Vault</button>
        <button onClick={generateVerificationLink}>
          Generate Verification Link
        </button>
      </div>

      <div className="credentials-grid">
        {credentials.map(cred => (
          <CredentialCard 
            key={cred.id} 
            credential={cred} 
            onVerify={verifyCredential}
            onShare={shareSelectively}
          />
        ))}
      </div>

      <AddCredentialModal onAdd={addCredential} />
    </div>
  );
}