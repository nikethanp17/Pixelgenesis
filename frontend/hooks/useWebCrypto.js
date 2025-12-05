import { useState, useEffect } from 'react';

export function useWebCrypto() {
  const [cryptoAvailable, setCryptoAvailable] = useState(false);

  useEffect(() => {
    setCryptoAvailable(typeof window !== 'undefined' && window.crypto?.subtle);
  }, []);

  // Generate Ed25519 key pair for user
  const generateKeyPair = async () => {
    if (!cryptoAvailable) return generateFallbackKeys();
    
    try {
      const keyPair = await window.crypto.subtle.generateKey(
        {
          name: 'Ed25519',
        },
        true,
        ['sign', 'verify']
      );

      const publicKey = await window.crypto.subtle.exportKey('raw', keyPair.publicKey);
      const privateKey = await window.crypto.subtle.exportKey('pkcs8', keyPair.privateKey);

      return {
        publicKey: bufferToBase64(publicKey),
        privateKey: bufferToBase64(privateKey),
        keyType: 'ed25519'
      };
    } catch (error) {
      console.error('WebCrypto error:', error);
      return generateFallbackKeys();
    }
  };

  // AES-256-GCM encryption
  const encryptData = async (data, keyMaterial) => {
    const encoder = new TextEncoder();
    const dataBuffer = encoder.encode(data);
    
    const key = await deriveAESKey(keyMaterial);
    const iv = window.crypto.getRandomValues(new Uint8Array(12));
    
    const encrypted = await window.crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      key,
      dataBuffer
    );

    return {
      ciphertext: arrayBufferToBase64(encrypted),
      iv: arrayBufferToBase64(iv),
      algorithm: 'AES-GCM-256'
    };
  };

  const decryptData = async (encryptedData, keyMaterial) => {
    const key = await deriveAESKey(keyMaterial);
    const iv = base64ToArrayBuffer(encryptedData.iv);
    const ciphertext = base64ToArrayBuffer(encryptedData.ciphertext);
    
    const decrypted = await window.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      key,
      ciphertext
    );

    return new TextDecoder().decode(decrypted);
  };

  const deriveAESKey = async (password) => {
    const encoder = new TextEncoder();
    const keyMaterial = await window.crypto.subtle.importKey(
      'raw',
      encoder.encode(password),
      'PBKDF2',
      false,
      ['deriveKey']
    );

    return window.crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: encoder.encode('pixelgenesis-salt-v1'),
        iterations: 100000,
        hash: 'SHA-256'
      },
      keyMaterial,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  };

  return { generateKeyPair, encryptData, decryptData, cryptoAvailable };
}