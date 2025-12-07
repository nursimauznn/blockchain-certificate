// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

contract CertificateRegistry {
    address public owner;
    uint256 public totalCertificates;

    struct Certificate {
        bytes32 id;
        bytes32 holderHash;
        string  title;
        string  issuer;
        uint64  issuedAt;
        uint64  expiresAt;
        bool    revoked;
    }

    mapping(bytes32 => Certificate) public certificates;
    mapping(bytes32 => bytes32[]) public holderCertificates;

    event CertificateIssued(
        bytes32 indexed id,
        bytes32 indexed holderHash,
        string title,
        string issuer,
        uint64 issuedAt,
        uint64 expiresAt
    );
    
    event CertificateRevoked(bytes32 indexed id, uint64 revokedAt);
    event OwnershipTransferred(address indexed previousOwner, address indexed newOwner);

    modifier onlyOwner() {
        require(msg.sender == owner, "CertificateRegistry: caller is not the owner");
        _;
    }

    constructor() {
        owner = msg.sender;
        totalCertificates = 0;
        emit OwnershipTransferred(address(0), msg.sender);
    }

    function issue(
        bytes32 id,
        bytes32 holderHash,
        string calldata title,
        string calldata issuer,
        uint64 expiresAt
    ) external onlyOwner {
        require(id != bytes32(0), "CertificateRegistry: invalid ID");
        require(holderHash != bytes32(0), "CertificateRegistry: invalid holder hash");
        require(certificates[id].issuedAt == 0, "CertificateRegistry: certificate already exists");
        require(bytes(title).length > 0, "CertificateRegistry: title cannot be empty");
        require(bytes(issuer).length > 0, "CertificateRegistry: issuer cannot be empty");
        
        if (expiresAt != 0) {
            require(expiresAt > block.timestamp, "CertificateRegistry: expiry date must be in future");
        }

        Certificate memory cert = Certificate({
            id: id,
            holderHash: holderHash,
            title: title,
            issuer: issuer,
            issuedAt: uint64(block.timestamp),
            expiresAt: expiresAt,
            revoked: false
        });

        certificates[id] = cert;
        holderCertificates[holderHash].push(id);
        totalCertificates++;

        emit CertificateIssued(id, holderHash, title, issuer, uint64(block.timestamp), expiresAt);
    }

    function revoke(bytes32 id) external onlyOwner {
        Certificate storage cert = certificates[id];
        require(cert.issuedAt != 0, "CertificateRegistry: certificate not found");
        require(!cert.revoked, "CertificateRegistry: already revoked");

        cert.revoked = true;
        emit CertificateRevoked(id, uint64(block.timestamp));
    }

    function verify(bytes32 id, bytes32 holderHash)
        external
        view
        returns (
            bool valid,
            bool isRevoked,
            uint64 issuedAt,
            uint64 expiresAt,
            string memory title,
            string memory issuer
        )
    {
        Certificate memory cert = certificates[id];
        
        if (cert.issuedAt == 0) {
            return (false, false, 0, 0, "", "");
        }

        bool hashMatch = cert.holderHash == holderHash;
        bool notRevoked = !cert.revoked;
        bool notExpired = (cert.expiresAt == 0 || cert.expiresAt >= block.timestamp);
        
        bool isValid = hashMatch && notRevoked && notExpired;

        return (isValid, cert.revoked, cert.issuedAt, cert.expiresAt, cert.title, cert.issuer);
    }

    function getCertificatesByHolder(bytes32 holderHash) external view returns (bytes32[] memory) {
        return holderCertificates[holderHash];
    }

    function getCertificate(bytes32 id) external view returns (Certificate memory) {
        return certificates[id];
    }

    function transferOwnership(address newOwner) external onlyOwner {
        require(newOwner != address(0), "CertificateRegistry: new owner is zero address");
        address oldOwner = owner;
        owner = newOwner;
        emit OwnershipTransferred(oldOwner, newOwner);
    }

    function exists(bytes32 id) external view returns (bool) {
        return certificates[id].issuedAt != 0;
    }
}