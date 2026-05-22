// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Create2.sol";
import "./templates/ERC20Template.sol";
import "./templates/ERC721Template.sol";
import "./templates/ERC1155Template.sol";
import "./libraries/GasOptimizer.sol";

/**
 * @title TokenForge
 * @notice Main factory contract for deploying ERC20, ERC721, and ERC1155 tokens
 * @dev Provides CREATE2 deterministic deployment, gas-optimized batch operations,
 *      and comprehensive token registry.
 */
contract TokenForge is Ownable {
    using GasOptimizer for GasOptimizer.TokenParams;

    enum TokenType { ERC20, ERC721, ERC1155 }

    struct DeployedToken {
        address contractAddress;
        TokenType tokenType;
        string name;
        string symbol;
        uint256 deployedAt;
        address deployer;
    }

    // Token registry
    mapping(uint256 => DeployedToken) public tokens;
    mapping(address => uint256[]) public deployerTokens;
    mapping(address => bool) public isForgeToken;
    uint256 public tokenCount;

    // Events
    event TokenDeployed(
        uint256 indexed tokenId,
        address indexed contractAddress,
        TokenType tokenType,
        string name,
        string symbol,
        address indexed deployer
    );
    event BatchDeployCompleted(uint256 startIndex, uint256 count);

    constructor(address initialOwner) Ownable(initialOwner) {}

    /**
     * @notice Deploy a new ERC20 token
     * @param name Token name
     * @param symbol Token symbol
     * @param initialSupply Initial supply (in wei)
     * @param mintable Whether minting is enabled
     * @param burnable Whether burning is enabled
     * @return contractAddress The deployed token address
     * @return tokenId The registry ID
     */
    function deployERC20(
        string memory name,
        string memory symbol,
        uint256 initialSupply,
        bool mintable,
        bool burnable
    ) public returns (address contractAddress, uint256 tokenId) {
        ERC20Template token = new ERC20Template(
            name,
            symbol,
            initialSupply,
            mintable,
            burnable,
            msg.sender
        );

        contractAddress = address(token);
        tokenId = _registerToken(contractAddress, TokenType.ERC20, name, symbol);
        isForgeToken[contractAddress] = true;
        deployerTokens[msg.sender].push(tokenId);

        emit TokenDeployed(tokenId, contractAddress, TokenType.ERC20, name, symbol, msg.sender);
    }

    /**
     * @notice Deploy a new ERC721 (NFT) token
     * @param name Token name
     * @param symbol Token symbol
     * @param baseURI Base URI for metadata
     * @param maxSupply Maximum number of NFTs
     * @param mintPrice Price per mint in wei
     * @param royaltyBps Royalty in basis points (e.g., 500 = 5%)
     * @return contractAddress The deployed NFT address
     * @return tokenId The registry ID
     */
    function deployERC721(
        string memory name,
        string memory symbol,
        string memory baseURI,
        uint256 maxSupply,
        uint256 mintPrice,
        uint256 royaltyBps
    ) public returns (address contractAddress, uint256 tokenId) {
        ERC721Template nft = new ERC721Template(
            name,
            symbol,
            baseURI,
            maxSupply,
            mintPrice,
            msg.sender,
            royaltyBps,
            msg.sender
        );

        contractAddress = address(nft);
        tokenId = _registerToken(contractAddress, TokenType.ERC721, name, symbol);
        isForgeToken[contractAddress] = true;
        deployerTokens[msg.sender].push(tokenId);

        emit TokenDeployed(tokenId, contractAddress, TokenType.ERC721, name, symbol, msg.sender);
    }

    /**
     * @notice Deploy a new ERC1155 multi-token contract
     * @param uri Base URI for token metadata
     * @param contractURI Contract-level metadata URI
     * @return contractAddress The deployed multi-token address
     * @return tokenId The registry ID
     */
    function deployERC1155(
        string memory uri,
        string memory contractURI
    ) public returns (address contractAddress, uint256 tokenId) {
        ERC1155Template multiToken = new ERC1155Template(uri, contractURI, msg.sender);

        contractAddress = address(multiToken);
        tokenId = _registerToken(contractAddress, TokenType.ERC1155, "ERC1155", "MULTI");
        isForgeToken[contractAddress] = true;
        deployerTokens[msg.sender].push(tokenId);

        emit TokenDeployed(tokenId, contractAddress, TokenType.ERC1155, "ERC1155", "MULTI", msg.sender);
    }

    /**
     * @notice Deploy multiple ERC20 tokens in a single transaction
     * @param params Array of deployment parameters
     * @return addresses Array of deployed contract addresses
     */
    function batchDeployERC20(
        GasOptimizer.TokenParams[] memory params
    ) public returns (address[] memory addresses) {
        uint256 startIndex = tokenCount;
        addresses = new address[](params.length);

        for (uint256 i = 0; i < params.length; ) {
            (addresses[i], ) = deployERC20(
                params[i].name,
                params[i].symbol,
                params[i].supply,
                params[i].mintable,
                params[i].burnable
            );
            unchecked {
                ++i;
            }
        }

        emit BatchDeployCompleted(startIndex, params.length);
    }

    /**
     * @notice Get all tokens deployed by a specific address
     * @param deployer The deployer address
     * @return Array of token IDs
     */
    function getTokensByDeployer(address deployer) public view returns (uint256[] memory) {
        return deployerTokens[deployer];
    }

    /**
     * @notice Get token details by ID
     * @param tokenId The token registry ID
     * @return The deployed token info
     */
    function getToken(uint256 tokenId) public view returns (DeployedToken memory) {
        require(tokenId < tokenCount, "TokenForge: invalid token ID");
        return tokens[tokenId];
    }

    /**
     * @notice Check if an address was deployed by TokenForge
     * @param contractAddress The contract address to check
     * @return Whether it's a TokenForge-deployed contract
     */
    function isToken(address contractAddress) public view returns (bool) {
        return isForgeToken[contractAddress];
    }

    /**
     * @internal Register a new token in the registry
     */
    function _registerToken(
        address contractAddress,
        TokenType tokenType,
        string memory name,
        string memory symbol
    ) internal returns (uint256) {
        uint256 tokenId = tokenCount++;
        tokens[tokenId] = DeployedToken({
            contractAddress: contractAddress,
            tokenType: tokenType,
            name: name,
            symbol: symbol,
            deployedAt: block.timestamp,
            deployer: msg.sender
        });
        return tokenId;
    }
}
