// SPDX-License-Identifier: MIT
pragma solidity 0.8.24;

contract CredentialRegistry {
    address public immutable administrator;
    mapping(address => bool) public issuers;

    struct Record {
        bytes32 digest;
        address issuer;
        uint64 issuedAt;
        bool revoked;
    }
    mapping(bytes32 => Record) private records;
    mapping(bytes32 => bytes32) public idForHash;
    event IssuerPermission(address indexed issuer, bool allowed);
    event Issued(bytes32 indexed id, bytes32 indexed digest, address indexed issuer);
    event Revoked(bytes32 indexed id);

    constructor() {
        administrator = msg.sender;
        issuers[msg.sender] = true;
        emit IssuerPermission(msg.sender, true);
    }

    function setIssuer(address account, bool allowed) external {
        require(msg.sender == administrator, "Administrator only");
        require(account != address(0), "Empty account");
        issuers[account] = allowed;
        emit IssuerPermission(account, allowed);
    }

    function issue(bytes32 id, bytes32 digest) external {
        require(issuers[msg.sender], "Authorized issuers only");
        require(id != 0 && digest != 0, "Empty identifier or hash");
        require(records[id].issuer == address(0), "ID already issued");
        require(idForHash[digest] == 0, "Document already issued");
        records[id] = Record(digest, msg.sender, uint64(block.timestamp), false);
        idForHash[digest] = id;
        emit Issued(id, digest, msg.sender);
    }

    function revoke(bytes32 id) external {
        Record storage record = records[id];
        require(record.issuer != address(0), "Unknown ID");
        require(msg.sender == administrator || (issuers[msg.sender] && msg.sender == record.issuer), "No revocation authority");
        require(!record.revoked, "Already revoked");
        record.revoked = true;
        emit Revoked(id);
    }

    function lookup(bytes32 id) external view returns (Record memory) {
        return records[id];
    }

    // One read for file-only verification. Unknown files return an empty record.
    function verify(bytes32 digest) external view returns (bytes32 id, Record memory record) {
        id = idForHash[digest];
        record = records[id];
    }
}
