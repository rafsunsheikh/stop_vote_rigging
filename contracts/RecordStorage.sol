// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title RecordStorage
/// @notice Stores immutable references to off-chain data (hash + CID) with signer and timestamp.
contract RecordStorage {
    struct Record {
        bytes32 dataHash;
        string cid;
        uint64 createdAt;
        address signer;
    }

    event RecordStored(uint256 indexed id, bytes32 indexed dataHash, string cid, address indexed signer, uint64 createdAt);

    Record[] private records;
    mapping(bytes32 => uint256) private recordIndexByHash; // 1-based index; 0 means not set.

    function storeRecord(bytes32 hash, string calldata cid) external returns (uint256 id) {
        require(hash != bytes32(0), "hash required");
        require(bytes(cid).length != 0, "cid required");

        id = records.length;
        records.push(Record({dataHash: hash, cid: cid, createdAt: uint64(block.timestamp), signer: msg.sender}));
        recordIndexByHash[hash] = id + 1; // store 1-based to differentiate unset.

        emit RecordStored(id, hash, cid, msg.sender, uint64(block.timestamp));
    }

    function getRecord(bytes32 hash) external view returns (Record memory) {
        uint256 index = recordIndexByHash[hash];
        require(index != 0, "record not found");
        return records[index - 1];
    }

    function recordById(uint256 id) external view returns (Record memory) {
        require(id < records.length, "record not found");
        return records[id];
    }

    function totalRecords() external view returns (uint256) {
        return records.length;
    }
}
