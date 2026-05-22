// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title GasOptimizer
 * @notice Gas-efficient batch operations library for token deployment and management
 * @dev Used by TokenForge for optimizing multi-token deployments
 */
library GasOptimizer {
    /**
     * @notice Pack multiple address-amount pairs into a single calldata-efficient struct
     */
    struct AddressAmount {
        address addr;
        uint256 amount;
    }

    /**
     * @notice Pack token deployment parameters
     */
    struct TokenParams {
        string name;
        string symbol;
        uint256 supply;
        bool mintable;
        bool burnable;
    }

    /**
     * @notice Compute the deterministic address for a contract deployment
     * @param deployer Factory address
     * @param salt Unique salt value
     * @param bytecodeHash Hash of the creation bytecode
     * @return predicted The predicted deployment address
     */
    function predictAddress(
        address deployer,
        bytes32 salt,
        bytes32 bytecodeHash
    ) internal pure returns (address predicted) {
        predicted = address(
            uint160(
                uint256(
                    keccak256(
                        abi.encodePacked(bytes1(0xff), deployer, salt, bytecodeHash)
                    )
                )
            )
        );
    }

    /**
     * @notice Efficiently validate a batch of address-amount pairs
     * @param items Array of AddressAmount structs
     * @return totalSum Total of all amounts
     * @return valid Whether all entries are valid
     */
    function validateBatch(
        AddressAmount[] memory items
    ) internal pure returns (uint256 totalSum, bool valid) {
        valid = true;
        for (uint256 i = 0; i < items.length; ) {
            if (items[i].addr == address(0) || items[i].amount == 0) {
                valid = false;
                break;
            }
            totalSum += items[i].amount;
            unchecked {
                ++i;
            }
        }
    }

    /**
     * @notice Efficient array equality check
     * @param a First array
     * @param b Second array
     * @return Whether arrays are equal
     */
    function arrayEqual(
        bytes32[] memory a,
        bytes32[] memory b
    ) internal pure returns (bool) {
        if (a.length != b.length) return false;
        for (uint256 i = 0; i < a.length; ) {
            if (a[i] != b[i]) return false;
            unchecked {
                ++i;
            }
        }
        return true;
    }

    /**
     * @notice Calculate gas savings from batching
     * @param individualGas Gas cost per individual operation
     * @param count Number of operations
     * @param batchOverhead Fixed overhead for batch call
     * @param perItemInBatch Gas cost per item in batch
     * @return saved Gas saved by batching
     */
    function calculateBatchSavings(
        uint256 individualGas,
        uint256 count,
        uint256 batchOverhead,
        uint256 perItemInBatch
    ) internal pure returns (uint256 saved) {
        uint256 individualTotal = individualGas * count;
        uint256 batchTotal = batchOverhead + (perItemInBatch * count);
        if (individualTotal > batchTotal) {
            saved = individualTotal - batchTotal;
        }
    }
}
