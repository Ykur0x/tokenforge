// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Burnable.sol";
import "@openzeppelin/contracts/token/ERC20/extensions/ERC20Pausable.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/Context.sol";

/**
 * @title ERC20Template
 * @notice Customizable ERC20 token with optional mint, burn, and pause capabilities
 * @dev Deployed by TokenForge factory. Constructor params control feature flags.
 */
contract ERC20Template is Context, ERC20, ERC20Burnable, ERC20Pausable, AccessControl {
    bytes32 public constant MINTER_ROLE = keccak256("MINTER_ROLE");
    bytes32 public constant PAUSER_ROLE = keccak256("PAUSER_ROLE");

    bool public mintable;
    bool public burnable;
    address public factory;

    /**
     * @param name_ Token name
     * @param symbol_ Token symbol
     * @param initialSupply Initial supply (in wei)
     * @param mintable_ Whether minting is allowed after deployment
     * @param burnable_ Whether burning is allowed
     * @param owner_ The owner/admin address (typically the TokenForge factory)
     */
    constructor(
        string memory name_,
        string memory symbol_,
        uint256 initialSupply,
        bool mintable_,
        bool burnable_,
        address owner_
    ) ERC20(name_, symbol_) {
        factory = msg.sender;
        mintable = mintable_;
        burnable = burnable_;

        _grantRole(DEFAULT_ADMIN_ROLE, owner_);
        _grantRole(MINTER_ROLE, owner_);
        _grantRole(PAUSER_ROLE, owner_);

        if (initialSupply > 0) {
            _mint(owner_, initialSupply);
        }
    }

    /**
     * @notice Mint new tokens (only if mintable and caller has MINTER_ROLE)
     * @param to Recipient address
     * @param amount Amount to mint
     */
    function mint(address to, uint256 amount) public {
        require(mintable, "ERC20Template: minting disabled");
        require(hasRole(MINTER_ROLE, _msgSender()), "ERC20Template: caller is not minter");
        _mint(to, amount);
    }

    /**
     * @notice Burn tokens from caller's balance (only if burnable)
     * @param amount Amount to burn
     */
    function burn(uint256 amount) public override {
        require(burnable, "ERC20Template: burning disabled");
        super.burn(amount);
    }

    /**
     * @notice Burn tokens from a delegated account (only if burnable)
     * @param from Account to burn from
     * @param amount Amount to burn
     */
    function burnFrom(address from, uint256 amount) public override {
        require(burnable, "ERC20Template: burning disabled");
        super.burnFrom(from, amount);
    }

    /**
     * @notice Pause all token transfers
     */
    function pause() public {
        require(hasRole(PAUSER_ROLE, _msgSender()), "ERC20Template: caller is not pauser");
        _pause();
    }

    /**
     * @notice Unpause all token transfers
     */
    function unpause() public {
        require(hasRole(PAUSER_ROLE, _msgSender()), "ERC20Template: caller is not pauser");
        _unpause();
    }

    /**
     * @notice Toggle mintable flag (only admin)
     * @param mintable_ New mintable state
     */
    function setMintable(bool mintable_) public onlyRole(DEFAULT_ADMIN_ROLE) {
        mintable = mintable_;
    }

    /**
     * @notice Toggle burnable flag (only admin)
     * @param burnable_ New burnable state
     */
    function setBurnable(bool burnable_) public onlyRole(DEFAULT_ADMIN_ROLE) {
        burnable = burnable_;
    }

    function _update(address from, address to, uint256 value) internal override(ERC20, ERC20Pausable) {
        super._update(from, to, value);
    }
}
