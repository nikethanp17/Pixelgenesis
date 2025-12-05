// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title PixelGenesis - Universal Digital Identity Protocol
 * @dev Stores DIDs, credential proofs, and access permissions on blockchain
 */
contract PixelGenesis {
    struct DIDDocument {
        address owner;
        string publicKey;
        uint256 created;
        bool active;
        string metadata;
    }
    
    struct CredentialProof {
        string credentialId;
        string ipfsHash;
        string credentialType;
        address issuer;
        uint256 issuedAt;
        bool revoked;
    }
    
    struct AccessGrant {
        address grantee;
        string credentialId;
        uint256 expiresAt;
        bytes32 permissions; // Bitmask for selective disclosure
    }
    
    // Mappings
    mapping(string => DIDDocument) public didRegistry; // did => document
    mapping(string => CredentialProof) public credentialProofs; // credentialId => proof
    mapping(bytes32 => AccessGrant) public accessGrants; // hash(grantee, credentialId) => grant
    mapping(string => bool) public revocationList; // credentialId => revoked
    
    // Events
    event DIDRegistered(string indexed did, address owner);
    event CredentialIssued(string indexed credentialId, string credentialType, address issuer);
    event CredentialRevoked(string indexed credentialId);
    event AccessGranted(address indexed grantee, string credentialId, uint256 expiresAt);
    event AccessRevoked(address indexed grantee, string credentialId);
    
    // Modifiers
    modifier onlyDIDOwner(string memory did) {
        require(didRegistry[did].owner == msg.sender, "Not DID owner");
        _;
    }
    
    modifier onlyCredentialIssuer(string memory credentialId) {
        require(credentialProofs[credentialId].issuer == msg.sender, "Not credential issuer");
        _;
    }
    
    /**
     * @dev Register a new Decentralized Identifier
     */
    function registerDID(
        string memory did, 
        string memory publicKey, 
        string memory metadata
    ) public {
        require(didRegistry[did].owner == address(0), "DID already exists");
        require(bytes(did).length > 0, "DID cannot be empty");
        
        didRegistry[did] = DIDDocument({
            owner: msg.sender,
            publicKey: publicKey,
            created: block.timestamp,
            active: true,
            metadata: metadata
        });
        
        emit DIDRegistered(did, msg.sender);
    }
    
    /**
     * @dev Issue a verifiable credential proof
     */
    function issueCredential(
        string memory credentialId,
        string memory ipfsHash,
        string memory credentialType
    ) public {
        require(bytes(credentialId).length > 0, "Credential ID required");
        require(bytes(ipfsHash).length > 0, "IPFS hash required");
        
        credentialProofs[credentialId] = CredentialProof({
            credentialId: credentialId,
            ipfsHash: ipfsHash,
            credentialType: credentialType,
            issuer: msg.sender,
            issuedAt: block.timestamp,
            revoked: false
        });
        
        emit CredentialIssued(credentialId, credentialType, msg.sender);
    }
    
    /**
     * @dev Grant selective access to a credential
     */
    function grantAccess(
        address grantee,
        string memory credentialId,
        uint256 duration,
        bytes32 permissions
    ) public onlyCredentialIssuer(credentialId) {
        require(grantee != address(0), "Invalid grantee");
        require(!revocationList[credentialId], "Credential revoked");
        
        bytes32 grantKey = keccak256(abi.encodePacked(grantee, credentialId));
        uint256 expiresAt = block.timestamp + duration;
        
        accessGrants[grantKey] = AccessGrant({
            grantee: grantee,
            credentialId: credentialId,
            expiresAt: expiresAt,
            permissions: permissions
        });
        
        emit AccessGranted(grantee, credentialId, expiresAt);
    }
    
    /**
     * @dev Revoke a credential
     */
    function revokeCredential(string memory credentialId) 
        public 
        onlyCredentialIssuer(credentialId) 
    {
        revocationList[credentialId] = true;
        credentialProofs[credentialId].revoked = true;
        
        emit CredentialRevoked(credentialId);
    }
    
    /**
     * @dev Verify a credential's validity and access
     */
    function verifyCredential(
        address verifier,
        string memory credentialId
    ) public view returns (
        bool valid,
        string memory credentialType,
        address issuer,
        uint256 issuedAt
    ) {
        CredentialProof memory proof = credentialProofs[credentialId];
        
        if (proof.issuer == address(0)) {
            return (false, "", address(0), 0);
        }
        
        // Check if credential is revoked
        if (revocationList[credentialId] || proof.revoked) {
            return (false, proof.credentialType, proof.issuer, proof.issuedAt);
        }
        
        // Check if verifier has access
        bytes32 grantKey = keccak256(abi.encodePacked(verifier, credentialId));
        AccessGrant memory grant = accessGrants[grantKey];
        
        bool hasAccess = grant.grantee == verifier && 
                        grant.expiresAt >= block.timestamp;
        
        return (hasAccess, proof.credentialType, proof.issuer, proof.issuedAt);
    }
    
    /**
     * @dev Get DID document for a DID
     */
    function getDID(string memory did) public view returns (
        address owner,
        string memory publicKey,
        uint256 created,
        bool active
    ) {
        DIDDocument memory doc = didRegistry[did];
        return (doc.owner, doc.publicKey, doc.created, doc.active);
    }
}