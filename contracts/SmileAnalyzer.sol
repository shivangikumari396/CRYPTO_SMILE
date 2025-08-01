// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

contract SmileAnalyzer {
    event SmileAnalysisReceived(bytes32 indexed requestId, string photoUrl, uint8 smileScore);

    address public owner;
    uint256 public oracleFee = 0.001 ether;

    constructor() {
        owner = msg.sender;
    }

    function analyzeSmile(string memory photoUrl) external payable {
        require(msg.value >= oracleFee, "Insufficient fee");
        uint8 fakeScore = uint8((block.timestamp % 5) + 1); // Mocked logic
        emit SmileAnalysisReceived(keccak256(abi.encodePacked(photoUrl)), photoUrl, fakeScore);
    }

    function getOracleFee() external view returns (uint256) {
        return oracleFee;
    }

    function updateFee(uint256 newFee) external {
        require(msg.sender == owner, "Only owner can update fee");
        oracleFee = newFee;
    }
}
