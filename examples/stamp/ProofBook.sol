// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;

/// @notice Records digest submissions; a receipt does not certify authorship.
contract ProofBook {
    error EmptyDigest();
    error AlreadyRecorded(bytes32 digest);

    event Recorded(bytes32 indexed digest, address indexed creator, uint256 atBlock, uint256 recordedAt);

    struct Receipt {
        address creator;
        uint256 atBlock;
        uint256 recordedAt;
    }

    mapping(bytes32 => Receipt) private receipts;
    uint256 public count;

    /// @notice Records the first submission of a nonzero digest.
    function record(bytes32 digest) external {
        if (digest == bytes32(0)) revert EmptyDigest();
        if (receipts[digest].creator != address(0)) revert AlreadyRecorded(digest);

        receipts[digest] = Receipt(msg.sender, block.number, block.timestamp);
        ++count;
        emit Recorded(digest, msg.sender, block.number, block.timestamp);
    }

    /// @notice Returns the submission receipt, or zeros if the digest is absent.
    function lookup(bytes32 digest) external view returns (address creator, uint256 atBlock, uint256 recordedAt) {
        Receipt storage receipt = receipts[digest];
        return (receipt.creator, receipt.atBlock, receipt.recordedAt);
    }
}
