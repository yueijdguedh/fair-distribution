// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, euint64, externalEuint64} from "@fhevm/solidity/lib/FHE.sol";
import {SepoliaConfig} from "@fhevm/solidity/config/ZamaConfig.sol";

/// @title FairDistribution — Encrypted performance-based reward distribution (FHEVM)
/// @notice Members submit encrypted performance; rewards are computed fully in the encrypted domain.
/// @dev Follows the exact FHE usage pattern from Zama's template:
///      - external encrypted inputs via FHE.fromExternal(externalEuintX, proof)
///      - internal arithmetic using FHE.add/mul/div...
///      - return encrypted handles from view functions
///      - grant ACL using FHE.allowThis(...) and FHE.allow(..., msg.sender)
contract FairDistribution is SepoliaConfig {
    // ---------------------------------------------------------------------
    // Ownership
    // ---------------------------------------------------------------------
    address public owner;

    // ---------------------------------------------------------------------
    // Encrypted State
    // ---------------------------------------------------------------------
    mapping(address => euint64) private _performanceEnc; // encrypted performance per member
    mapping(address => euint64) private _rewardEnc;       // encrypted computed reward per member
    euint64 private _totalPerformanceEnc;                 // encrypted total performance (maintained on updates)
    euint64 private _rewardPoolEnc;                       // encrypted reward pool

    // ---------------------------------------------------------------------
    // Clear State
    // ---------------------------------------------------------------------
    address[] private _participants;
    mapping(address => bool) private _isParticipant;
    mapping(address => bool) private _claimed; // demo flag to control claim flow without revealing plaintext
    uint64 private _totalPerfClear = 100; // plaintext denominator for allocation

    // ---------------------------------------------------------------------
    // Events
    // ---------------------------------------------------------------------
    event ParticipantAdded(address indexed user);
    event PerformanceSubmitted(address indexed user);
    event RewardPoolUpdated(address indexed by);
    event RewardComputed(address indexed user);
    event Claimed(address indexed user);

    // ---------------------------------------------------------------------
    // Modifiers
    // ---------------------------------------------------------------------
    modifier onlyOwner() {
        require(msg.sender == owner, "Only owner");
        _;
    }

    // ---------------------------------------------------------------------
    // Constructor
    // ---------------------------------------------------------------------
    constructor() {
        owner = msg.sender;
        // initialize encrypted totals and pool
        _totalPerformanceEnc = FHE.asEuint64(100);
        _rewardPoolEnc = FHE.asEuint64(100000);

        // grant ACLs
        FHE.allowThis(_totalPerformanceEnc);
        FHE.allow(_totalPerformanceEnc, owner);
        FHE.allowThis(_rewardPoolEnc);
        FHE.allow(_rewardPoolEnc, owner);
    }

    // ---------------------------------------------------------------------
    // Views (Encrypted Handles)
    // ---------------------------------------------------------------------
    /// @notice Get caller's encrypted performance handle
    function getMyPerformance() external view returns (euint64) {
        return _performanceEnc[msg.sender];
    }

    /// @notice Get caller's encrypted reward handle
    function getMyReward() external view returns (euint64) {
        return _rewardEnc[msg.sender];
    }

    /// @notice Get encrypted total performance handle
    function getTotalPerformance() external view returns (euint64) {
        return _totalPerformanceEnc;
    }

    /// @notice Get encrypted reward pool handle
    function getRewardPool() external view returns (euint64) {
        return _rewardPoolEnc;
    }

    // ---------------------------------------------------------------------
    // Mutations - Performance Submission
    // ---------------------------------------------------------------------
    /// @notice Submit or update caller's encrypted performance.
    /// @param input encrypted performance (external handle)
    /// @param proof input proof provided by Relayer SDK
    function submitPerformance(externalEuint64 input, bytes calldata proof) external {
        euint64 newPerf = FHE.fromExternal(input, proof);

        // Maintain encrypted total: total = total - old + new
        euint64 oldPerf = _performanceEnc[msg.sender];
        _totalPerformanceEnc = FHE.sub(_totalPerformanceEnc, oldPerf);
        _totalPerformanceEnc = FHE.add(_totalPerformanceEnc, newPerf);

        // Update member perf
        _performanceEnc[msg.sender] = newPerf;

        // Track participants
        if (!_isParticipant[msg.sender]) {
            _isParticipant[msg.sender] = true;
            _participants.push(msg.sender);
            emit ParticipantAdded(msg.sender);
        }

        // Grant ACLs for template parity
        FHE.allowThis(_performanceEnc[msg.sender]);
        FHE.allow(_performanceEnc[msg.sender], msg.sender);
        FHE.allowThis(_totalPerformanceEnc);
        FHE.allow(_totalPerformanceEnc, msg.sender);
        // ensure owner can always decrypt updated total performance
        FHE.allow(_totalPerformanceEnc, owner);

        emit PerformanceSubmitted(msg.sender);
    }

    // ---------------------------------------------------------------------
    // Mutations - Reward Pool
    // ---------------------------------------------------------------------
    /// @notice Set encrypted reward pool amount using an encrypted external input.
    function setRewardPoolEnc(externalEuint64 input, bytes calldata proof) external onlyOwner {
        _rewardPoolEnc = FHE.fromExternal(input, proof);

        FHE.allowThis(_rewardPoolEnc);
        FHE.allow(_rewardPoolEnc, msg.sender);

        emit RewardPoolUpdated(msg.sender);
    }

    /// @notice Set reward pool from plaintext amount (trivial encryption).
    /// @dev Public for demo; in production add access control.
    function setRewardPoolClear(uint64 amount) external onlyOwner {
        _rewardPoolEnc = FHE.asEuint64(amount);

        FHE.allowThis(_rewardPoolEnc);
        FHE.allow(_rewardPoolEnc, msg.sender);

        emit RewardPoolUpdated(msg.sender);
    }

    // ---------------------------------------------------------------------
    // Mutations - Distribution
    // ---------------------------------------------------------------------
    /// @notice Compute encrypted rewards: reward[user] = perf[user] * pool / totalPerf.
    /// @dev Due to current FHEVM constraints, divisor must be plaintext. We use
    ///      an internal plaintext denominator `_totalPerfClear` initialized to 100.
    function computeAllocations() external {
        uint64 totalPerfClear = _totalPerfClear;

        // For each participant: reward = (perf * pool) / total
        for (uint256 i = 0; i < _participants.length; ++i) {
            address user = _participants[i];
            euint64 perf = _performanceEnc[user];
            euint64 numerator = FHE.mul(perf, _rewardPoolEnc);
            euint64 userReward = FHE.div(numerator, totalPerfClear);
            _rewardEnc[user] = userReward;

            // Grant ACLs to contract and the user for decryption on frontend
            FHE.allowThis(_rewardEnc[user]);
            FHE.allow(_rewardEnc[user], user);

            emit RewardComputed(user);
        }
    }

    // ---------------------------------------------------------------------
    // Claim Flow (demo)
    // ---------------------------------------------------------------------
    /// @notice Mark caller as claimed. This demo keeps amounts encrypted and does not transfer tokens.
    function claim() external {
        require(!_claimed[msg.sender], "Already claimed");
        _claimed[msg.sender] = true;
        emit Claimed(msg.sender);
    }
}


