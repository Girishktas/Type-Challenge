// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FHE, euint32, externalEuint32} from "@fhevm/solidity/lib/FHE.sol";
import {SepoliaConfig} from "@fhevm/solidity/config/ZamaConfig.sol";
import {ERC721} from "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import {Strings} from "@openzeppelin/contracts/utils/Strings.sol";
import {Base64} from "@openzeppelin/contracts/utils/Base64.sol";

/// @title TypeChallenge - Single-contract DApp using FHEVM + ERC721
/// @notice Stores encrypted typing results on-chain and mints an achievement NFT per submission.
/// @dev Follows the same FHEVM usage pattern as the official template (fromExternal + allow/allowThis).
contract TypeChallenge is ERC721, SepoliaConfig {
    using Strings for uint256;

    struct EncryptedStats {
        euint32 wpm;      // encrypted words per minute
        euint32 accuracy; // encrypted accuracy percentage (0..100)
        euint32 score;    // encrypted composite score
    }

    struct ScoreRecord {
        address player;
        uint32 scoreClear; // public score for rankings
        uint64 timestamp;
        uint8 difficulty;  // 0=easy,1=normal,2=hard
    }

    // Player => latest encrypted stats
    mapping(address => EncryptedStats) private _encryptedStatsByPlayer;

    // Public records for leaderboards (append-only)
    ScoreRecord[] private _records;

    // ERC721
    uint256 private _tokenIdTracker;
    mapping(uint256 => bytes) private _tokenJsonCache; // cached metadata JSON (bytes)

    event ResultSubmitted(
        address indexed player,
        uint32 scoreClear,
        uint8 difficulty,
        uint256 tokenId
    );

    constructor() ERC721("TypeChallenge", "TCHALLENGE") {}

    /// @notice Submit encrypted results and mint an achievement NFT.
    /// @param wpmEnc encrypted WPM
    /// @param accuracyEnc encrypted accuracy (0..100)
    /// @param scoreEnc encrypted composite score
    /// @param inputProof encryption input proof from Relayer SDK
    /// @param difficulty gameplay difficulty flag
    /// @param scoreClear public score used for rankings
    /// @param title short title to include in NFT metadata
    function submitResult(
        externalEuint32 wpmEnc,
        externalEuint32 accuracyEnc,
        externalEuint32 scoreEnc,
        bytes calldata inputProof,
        uint8 difficulty,
        uint32 scoreClear,
        string calldata title
    ) external {
        // Convert external encrypted handles to internal encrypted values
        // Note: all three handles can reuse the same inputProof (same encrypted input session)
        euint32 wpm = FHE.fromExternal(wpmEnc, inputProof);
        euint32 accuracy = FHE.fromExternal(accuracyEnc, inputProof);
        euint32 score = FHE.fromExternal(scoreEnc, inputProof);

        // Save latest encrypted stats per player
        _encryptedStatsByPlayer[msg.sender] = EncryptedStats({
            wpm: wpm,
            accuracy: accuracy,
            score: score
        });

        // Give read permissions to this contract and to the user (same pattern as template)
        FHE.allowThis(wpm);
        FHE.allowThis(accuracy);
        FHE.allowThis(score);
        FHE.allow(wpm, msg.sender);
        FHE.allow(accuracy, msg.sender);
        FHE.allow(score, msg.sender);

        // Append a public record for rankings
        _records.push(
            ScoreRecord({
                player: msg.sender,
                scoreClear: scoreClear,
                timestamp: uint64(block.timestamp),
                difficulty: difficulty
            })
        );

        // Mint an NFT with on-chain metadata (SVG + JSON)
        uint256 tokenId = ++_tokenIdTracker;
        _safeMint(msg.sender, tokenId);
        _tokenJsonCache[tokenId] = _buildTokenJson(
            msg.sender,
            scoreClear,
            difficulty,
            title
        );

        emit ResultSubmitted(msg.sender, scoreClear, difficulty, tokenId);
    }

    /// @notice Returns the caller's latest encrypted stats handles.
    function getMyEncryptedStats()
        external
        view
        returns (euint32 wpm, euint32 accuracy, euint32 score)
    {
        EncryptedStats storage s = _encryptedStatsByPlayer[msg.sender];
        return (s.wpm, s.accuracy, s.score);
    }

    /// @notice Returns a player's latest encrypted stats handles.
    function getEncryptedStats(address player)
        external
        view
        returns (euint32 wpm, euint32 accuracy, euint32 score)
    {
        EncryptedStats storage s = _encryptedStatsByPlayer[player];
        return (s.wpm, s.accuracy, s.score);
    }

    /// @notice Returns number of public records.
    function getRecordsLength() external view returns (uint256) {
        return _records.length;
    }

    /// @notice Returns a page of public records for off-chain leaderboard aggregation.
    function getRecords(uint256 offset, uint256 limit)
        external
        view
        returns (ScoreRecord[] memory page)
    {
        uint256 length = _records.length;
        if (offset >= length) {
            return new ScoreRecord[](0);
        }
        uint256 end = offset + limit;
        if (end > length) end = length;
        uint256 n = end - offset;
        page = new ScoreRecord[](n);
        for (uint256 i = 0; i < n; i++) {
            page[i] = _records[offset + i];
        }
    }

    // -------------------------------
    // ERC721 Metadata
    // -------------------------------
    function tokenURI(uint256 tokenId) public view override returns (string memory) {
        require(_ownerOf(tokenId) != address(0), "ERC721: invalid tokenId");
        bytes memory json = _tokenJsonCache[tokenId];
        return string(
            abi.encodePacked(
                "data:application/json;base64,",
                Base64.encode(json)
            )
        );
    }

    function _buildTokenJson(
        address player,
        uint32 scoreClear,
        uint8 difficulty,
        string calldata title
    ) internal view returns (bytes memory) {
        string memory image = _buildSvg(scoreClear, difficulty);

        bytes memory json = abi.encodePacked(
            "{",
            '"name":"', title, '",',
            '"description":"TypeChallenge Achievement NFT",',
            '"image":"data:image/svg+xml;base64,', Base64.encode(bytes(image)), '",',
            '"attributes":[',
                '{"trait_type":"Player","value":"', _toHexString(player), '"},',
                '{"trait_type":"Score","value":"', uint256(scoreClear).toString(), '"},',
                '{"trait_type":"Difficulty","value":"', uint256(difficulty).toString(), '"},',
                '{"trait_type":"Date","value":"', uint256(block.timestamp).toString(), '"}',
            "]",
            "}"
        );
        return json;
    }

    function _buildSvg(uint32 scoreClear, uint8 difficulty) internal pure returns (string memory) {
        string memory diff = difficulty == 0 ? "Easy" : (difficulty == 1 ? "Normal" : "Hard");
        return string(
            abi.encodePacked(
                '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="400">',
                '<rect width="100%" height="100%" fill="#0b0c10"/>',
                '<text x="50%" y="40%" dominant-baseline="middle" text-anchor="middle"',
                ' fill="#66fcf1" font-size="48" font-family="Verdana">TypeChallenge</text>',
                '<text x="50%" y="60%" dominant-baseline="middle" text-anchor="middle"',
                ' fill="#c5c6c7" font-size="28" font-family="Verdana">Score: ',
                Strings.toString(scoreClear),
                '</text>',
                '<text x="50%" y="75%" dominant-baseline="middle" text-anchor="middle"',
                ' fill="#c5c6c7" font-size="20" font-family="Verdana">Difficulty: ',
                diff,
                '</text>',
                '</svg>'
            )
        );
    }

    function _toHexString(address a) internal pure returns (string memory) {
        return Strings.toHexString(uint256(uint160(a)), 20);
    }
}


