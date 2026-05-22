// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC1155/ERC1155.sol";
import "@openzeppelin/contracts/token/ERC1155/extensions/ERC1155Supply.sol";
import "@openzeppelin/contracts/token/ERC1155/extensions/ERC1155Pausable.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title ERC1155Template
 * @notice Multi-token contract supporting fungible and non-fungible tokens
 * @dev Deployed by TokenForge factory
 */
contract ERC1155Template is ERC1155, ERC1155Supply, ERC1155Pausable, Ownable {
    string private _contractURI;
    mapping(uint256 => string) private _tokenURIs;
    mapping(uint256 => uint256) public mintPrices;
    mapping(uint256 => uint256) public maxSupplies;

    event TokenCreated(uint256 indexed id, string name, uint256 maxSupply, uint256 price);
    event ContractURIUpdated(string newURI);

    constructor(
        string memory uri_,
        string memory contractURI_,
        address initialOwner_
    ) ERC1155(uri_) Ownable(initialOwner_) {
        _contractURI = contractURI_;
    }

    /**
     * @notice Create a new token type
     * @param id Token ID
     * @param maxSupply Maximum supply (0 for unlimited)
     * @param price Mint price per token
     * @param tokenURI Token metadata URI
     */
    function createToken(
        uint256 id,
        uint256 maxSupply,
        uint256 price,
        string memory tokenURI
    ) public onlyOwner {
        maxSupplies[id] = maxSupply;
        mintPrices[id] = price;
        _tokenURIs[id] = tokenURI;
        emit TokenCreated(id, tokenURI, maxSupply, price);
    }

    /**
     * @notice Mint tokens
     * @param to Recipient address
     * @param id Token ID
     * @param amount Amount to mint
     * @param data Additional data
     */
    function mint(address to, uint256 id, uint256 amount, bytes memory data) public payable {
        require(msg.value >= mintPrices[id] * amount, "ERC1155Template: insufficient payment");
        if (maxSupplies[id] > 0) {
            require(totalSupply(id) + amount <= maxSupplies[id], "ERC1155Template: max supply exceeded");
        }
        _mint(to, id, amount, data);
    }

    /**
     * @notice Batch mint multiple token types
     * @param to Recipient address
     * @param ids Array of token IDs
     * @param amounts Array of amounts
     * @param data Additional data
     */
    function batchMint(
        address to,
        uint256[] memory ids,
        uint256[] memory amounts,
        bytes memory data
    ) public payable {
        require(ids.length == amounts.length, "ERC1155Template: length mismatch");
        uint256 totalCost = 0;
        for (uint256 i = 0; i < ids.length; i++) {
            totalCost += mintPrices[ids[i]] * amounts[i];
            if (maxSupplies[ids[i]] > 0) {
                require(
                    totalSupply(ids[i]) + amounts[i] <= maxSupplies[ids[i]],
                    "ERC1155Template: max supply exceeded"
                );
            }
        }
        require(msg.value >= totalCost, "ERC1155Template: insufficient payment");
        _mintBatch(to, ids, amounts, data);
    }

    /**
     * @notice Get token URI for a specific token ID
     */
    function uri(uint256 id) public view override returns (string memory) {
        string memory tokenURI = _tokenURIs[id];
        return bytes(tokenURI).length > 0 ? tokenURI : super.uri(id);
    }

    /**
     * @notice Get contract URI
     */
    function contractURI() public view returns (string memory) {
        return _contractURI;
    }

    /**
     * @notice Set contract URI
     */
    function setContractURI(string memory contractURI_) public onlyOwner {
        _contractURI = contractURI_;
        emit ContractURIUpdated(contractURI_);
    }

    /**
     * @notice Set URI for all tokens
     */
    function setURI(string memory newURI) public onlyOwner {
        _setURI(newURI);
    }

    /**
     * @notice Withdraw contract balance
     */
    function withdraw() public onlyOwner {
        uint256 balance = address(this).balance;
        require(balance > 0, "ERC1155Template: no balance");
        (bool success, ) = payable(owner()).call{value: balance}("");
        require(success, "ERC1155Template: withdraw failed");
    }

    function _update(
        address from,
        address to,
        uint256[] memory ids,
        uint256[] memory values
    ) internal override(ERC1155, ERC1155Supply, ERC1155Pausable) {
        super._update(from, to, ids, values);
    }

    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(ERC1155, ERC1155Supply)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }
}
