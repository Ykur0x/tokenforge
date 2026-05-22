// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721Enumerable.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721Pausable.sol";
import "@openzeppelin/contracts/access/Ownable.sol";
import "@openzeppelin/contracts/utils/Strings.sol";

/**
 * @title ERC721Template
 * @notice Customizable NFT contract with royalty support, minting, and pausability
 * @dev Deployed by TokenForge factory
 */
contract ERC721Template is ERC721, ERC721Enumerable, ERC721Pausable, Ownable {
    using Strings for uint256;

    string private _baseTokenURI;
    uint256 private _nextTokenId;
    uint256 public maxSupply;
    uint256 public mintPrice;

    // Royalty info
    address public royaltyReceiver;
    uint256 public royaltyBps; // basis points (e.g., 500 = 5%)

    event TokenMinted(address indexed to, uint256 indexed tokenId);
    event BaseURIUpdated(string newBaseURI);
    event RoyaltyUpdated(address receiver, uint256 bps);

    constructor(
        string memory name_,
        string memory symbol_,
        string memory baseURI_,
        uint256 maxSupply_,
        uint256 mintPrice_,
        address royaltyReceiver_,
        uint256 royaltyBps_,
        address initialOwner_
    ) ERC721(name_, symbol_) Ownable(initialOwner_) {
        _baseTokenURI = baseURI_;
        maxSupply = maxSupply_;
        mintPrice = mintPrice_;
        royaltyReceiver = royaltyReceiver_;
        royaltyBps = royaltyBps_;
        _nextTokenId = 1;
    }

    /**
     * @notice Mint a new NFT
     * @param to Recipient address
     */
    function mint(address to) public payable returns (uint256) {
        require(_nextTokenId <= maxSupply, "ERC721Template: max supply reached");
        require(msg.value >= mintPrice, "ERC721Template: insufficient payment");

        uint256 tokenId = _nextTokenId++;
        _safeMint(to, tokenId);

        emit TokenMinted(to, tokenId);
        return tokenId;
    }

    /**
     * @notice Batch mint multiple NFTs
     * @param to Recipient address
     * @param quantity Number of NFTs to mint
     */
    function batchMint(address to, uint256 quantity) public payable returns (uint256[] memory) {
        require(msg.value >= mintPrice * quantity, "ERC721Template: insufficient payment");
        uint256[] memory tokenIds = new uint256[](quantity);

        for (uint256 i = 0; i < quantity; i++) {
            require(_nextTokenId <= maxSupply, "ERC721Template: max supply reached");
            uint256 tokenId = _nextTokenId++;
            _safeMint(to, tokenId);
            tokenIds[i] = tokenId;
            emit TokenMinted(to, tokenId);
        }

        return tokenIds;
    }

    /**
     * @notice Set the base URI for token metadata
     * @param baseURI_ New base URI
     */
    function setBaseURI(string memory baseURI_) public onlyOwner {
        _baseTokenURI = baseURI_;
        emit BaseURIUpdated(baseURI_);
    }

    /**
     * @notice Set royalty info
     * @param receiver_ Royalty receiver address
     * @param bps_ Royalty in basis points
     */
    function setRoyalty(address receiver_, uint256 bps_) public onlyOwner {
        require(bps_ <= 10000, "ERC721Template: bps too high");
        royaltyReceiver = receiver_;
        royaltyBps = bps_;
        emit RoyaltyUpdated(receiver_, bps_);
    }

    /**
     * @notice Set mint price
     * @param price New mint price in wei
     */
    function setMintPrice(uint256 price) public onlyOwner {
        mintPrice = price;
    }

    /**
     * @notice Withdraw contract balance to owner
     */
    function withdraw() public onlyOwner {
        uint256 balance = address(this).balance;
        require(balance > 0, "ERC721Template: no balance");
        (bool success, ) = payable(owner()).call{value: balance}("");
        require(success, "ERC721Template: withdraw failed");
    }

    /**
     * @notice Get royalty info for a given sale price
     * @param salePrice The sale price
     * @return receiver The royalty receiver
     * @return royaltyAmount The royalty amount
     */
    function royaltyInfo(uint256, uint256 salePrice)
        public
        view
        returns (address receiver, uint256 royaltyAmount)
    {
        royaltyAmount = (salePrice * royaltyBps) / 10000;
        receiver = royaltyReceiver;
    }

    function _baseURI() internal view override returns (string memory) {
        return _baseTokenURI;
    }

    function _update(address to, uint256 tokenId, address auth)
        internal
        override(ERC721, ERC721Pausable)
        returns (address)
    {
        return super._update(to, tokenId, auth);
    }

    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(ERC721, ERC721Enumerable)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }
}
