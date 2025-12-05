// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title PixelGenesisZKP - Zero-Knowledge Proof Extension
 * @dev Handles ZKP storage and verification for advanced privacy
 */
contract PixelGenesisZKP {
    struct ZKProof {
        string proofId;
        string credentialType;
        string proofData;
        address owner;
        uint256 createdAt;
        bool valid;
    }
    
    // Mapping of proof IDs to ZKProof structs
    mapping(string => ZKProof) public zkProofs;
    
    // Mapping of user address to their ZK proofs
    mapping(address => string[]) public userProofs;
    
    // Events
    event ZKProofStored(string indexed proofId, address owner, string credentialType);
    event ZKProofVerified(string indexed proofId, bool isValid);
    event ZKProofRevoked(string indexed proofId);
    
    /**
     * @dev Store a ZK proof for a credential
     */
    function storeZKProof(
        string memory proofId,
        string memory credentialType,
        string memory proofData
    ) public {
        require(bytes(proofId).length > 0, "Proof ID required");
        require(bytes(proofData).length > 0, "Proof data required");
        require(zkProofs[proofId].owner == address(0), "Proof ID already exists");
        
        zkProofs[proofId] = ZKProof({
            proofId: proofId,
            credentialType: credentialType,
            proofData: proofData,
            owner: msg.sender,
            createdAt: block.timestamp,
            valid: true
        });
        
        userProofs[msg.sender].push(proofId);
        
        emit ZKProofStored(proofId, msg.sender, credentialType);
    }
    
    /**
     * @dev Verify a ZK proof (simplified - in production would use actual ZK verification)
     */
    function verifyZKProof(string memory proofId) public view returns (bool) {
        ZKProof memory proof = zkProofs[proofId];
        
        if (proof.owner == address(0)) {
            return false;
        }
        
        return proof.valid && bytes(proof.proofData).length > 0;
    }
    
    /**
     * @dev Verify age without revealing actual birthdate
     */
    function verifyZKAge(string memory proofId, uint256 minAge) public view returns (bool) {
        ZKProof memory proof = zkProofs[proofId];
        
        if (!proof.valid || keccak256(bytes(proof.credentialType)) != keccak256(bytes("AgeProof"))) {
            return false;
        }
        
        // In production, this would verify an actual ZK proof
        // For demo, we'll assume the proof is valid if it exists
        return proof.valid;
    }
    
    /**
     * @dev Verify membership without revealing group details
     */
    function verifyZKMembership(string memory proofId, string memory groupId) public view returns (bool) {
        ZKProof memory proof = zkProofs[proofId];
        
        if (!proof.valid) {
            return false;
        }
        
        // Simplified verification - real implementation would use proper ZK
        return proof.valid && bytes(proof.proofData).length > 0;
    }
    
    /**
     * @dev Revoke a ZK proof
     */
    function revokeZKProof(string memory proofId) public {
        ZKProof storage proof = zkProofs[proofId];
        require(proof.owner == msg.sender, "Not proof owner");
        
        proof.valid = false;
        emit ZKProofRevoked(proofId);
    }
    
    /**
     * @dev Get all ZK proofs for a user
     */
    function getUserZKProofs(address user) public view returns (string[] memory) {
        return userProofs[user];
    }
    
    /**
     * @dev Get ZK proof details
     */
    function getZKProof(string memory proofId) public view returns (
        string memory credentialType,
        address owner,
        uint256 createdAt,
        bool valid
    ) {
        ZKProof memory proof = zkProofs[proofId];
        return (proof.credentialType, proof.owner, proof.createdAt, proof.valid);
    }
}