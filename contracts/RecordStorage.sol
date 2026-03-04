// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title RecordStorage
/// @notice Stores plaintext data + CID with signer and timestamp (immutable).
contract RecordStorage {
    struct Record {
        string data;     // plaintext payload (e.g., JSON)
        string cid;      // IPFS/Arweave CID
        uint64 createdAt;
        address signer;
    }

    event RecordStored(
        uint256 indexed id,
        string data,
        string cid,
        address indexed signer,
        uint64 createdAt
    );

    Record[] private records;

    function storeRecord(string calldata data, string calldata cid) external returns (uint256 id) {
        require(bytes(data).length > 0, "data required");
        require(bytes(cid).length > 0, "cid required");

        id = records.length;
        records.push(
            Record({
                data: data,
                cid: cid,
                createdAt: uint64(block.timestamp),
                signer: msg.sender
            })
        );

        emit RecordStored(id, data, cid, msg.sender, uint64(block.timestamp));
    }

    function recordById(uint256 id) external view returns (Record memory) {
        require(id < records.length, "record not found");
        return records[id];
    }

    function totalRecords() external view returns (uint256) {
        return records.length;
    }
}
