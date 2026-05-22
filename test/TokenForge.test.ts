import { expect } from "chai";
import { ethers } from "hardhat";
import { TokenForge, ERC20Template, ERC721Template, ERC1155Template } from "../typechain-types";
import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";

describe("TokenForge", function () {
  let tokenForge: TokenForge;
  let owner: HardhatEthersSigner;
  let user1: HardhatEthersSigner;
  let user2: HardhatEthersSigner;

  beforeEach(async function () {
    [owner, user1, user2] = await ethers.getSigners();
    const TokenForge = await ethers.getContractFactory("TokenForge");
    tokenForge = await TokenForge.deploy(owner.address);
    await tokenForge.waitForDeployment();
  });

  describe("ERC20 Deployment", function () {
    it("should deploy an ERC20 token via factory", async function () {
      const tx = await tokenForge.deployERC20(
        "Test Token",
        "TEST",
        ethers.parseEther("1000000"),
        true,
        true
      );
      const receipt = await tx.wait();

      expect(await tokenForge.tokenCount()).to.equal(1);

      const token = await tokenForge.getToken(0);
      expect(token.name).to.equal("Test Token");
      expect(token.symbol).to.equal("TEST");
      expect(token.tokenType).to.equal(0); // ERC20
    });

    it("should set correct ERC20 token parameters", async function () {
      await tokenForge.deployERC20(
        "My Token",
        "MTK",
        ethers.parseEther("500000"),
        true,
        false
      );

      const tokenInfo = await tokenForge.getToken(0);
      const erc20 = (await ethers.getContractAt(
        "ERC20Template",
        tokenInfo.contractAddress
      )) as unknown as ERC20Template;

      expect(await erc20.name()).to.equal("My Token");
      expect(await erc20.symbol()).to.equal("MTK");
      expect(await erc20.totalSupply()).to.equal(ethers.parseEther("500000"));
      expect(await erc20.mintable()).to.be.true;
      expect(await erc20.burnable()).to.be.false;
    });

    it("should allow minting if mintable", async function () {
      await tokenForge.deployERC20(
        "Mintable",
        "MINT",
        ethers.parseEther("100"),
        true,
        true
      );

      const tokenInfo = await tokenForge.getToken(0);
      const erc20 = (await ethers.getContractAt(
        "ERC20Template",
        tokenInfo.contractAddress
      )) as unknown as ERC20Template;

      await erc20.mint(user1.address, ethers.parseEther("50"));
      expect(await erc20.balanceOf(user1.address)).to.equal(ethers.parseEther("50"));
    });

    it("should reject minting if not mintable", async function () {
      await tokenForge.deployERC20(
        "NonMintable",
        "NMT",
        ethers.parseEther("1000"),
        false,
        true
      );

      const tokenInfo = await tokenForge.getToken(0);
      const erc20 = (await ethers.getContractAt(
        "ERC20Template",
        tokenInfo.contractAddress
      )) as unknown as ERC20Template;

      await expect(
        erc20.mint(user1.address, ethers.parseEther("50"))
      ).to.be.revertedWith("ERC20Template: minting disabled");
    });
  });

  describe("ERC721 Deployment", function () {
    it("should deploy an ERC721 token via factory", async function () {
      await tokenForge.deployERC721(
        "Test NFT",
        "TNFT",
        "https://example.com/metadata/",
        10000,
        ethers.parseEther("0.01"),
        500
      );

      const tokenInfo = await tokenForge.getToken(0);
      expect(tokenInfo.tokenType).to.equal(1); // ERC721

      const nft = (await ethers.getContractAt(
        "ERC721Template",
        tokenInfo.contractAddress
      )) as unknown as ERC721Template;

      expect(await nft.name()).to.equal("Test NFT");
      expect(await nft.symbol()).to.equal("TNFT");
      expect(await nft.maxSupply()).to.equal(10000);
      expect(await nft.mintPrice()).to.equal(ethers.parseEther("0.01"));
    });

    it("should mint NFTs with payment", async function () {
      await tokenForge.deployERC721(
        "Mintable NFT",
        "MNFT",
        "https://example.com/",
        100,
        ethers.parseEther("0.01"),
        500
      );

      const tokenInfo = await tokenForge.getToken(0);
      const nft = (await ethers.getContractAt(
        "ERC721Template",
        tokenInfo.contractAddress
      )) as unknown as ERC721Template;

      await nft.connect(user1).mint(user1.address, { value: ethers.parseEther("0.01") });
      expect(await nft.ownerOf(1)).to.equal(user1.address);
    });
  });

  describe("ERC1155 Deployment", function () {
    it("should deploy an ERC1155 token via factory", async function () {
      await tokenForge.deployERC1155(
        "https://example.com/{id}",
        "https://example.com/contract"
      );

      const tokenInfo = await tokenForge.getToken(0);
      expect(tokenInfo.tokenType).to.equal(2); // ERC1155
    });
  });

  describe("Batch Deployment", function () {
    it("should batch deploy multiple ERC20 tokens", async function () {
      const params = [
        {
          name: "Token A",
          symbol: "TKA",
          supply: ethers.parseEther("1000"),
          mintable: true,
          burnable: true,
        },
        {
          name: "Token B",
          symbol: "TKB",
          supply: ethers.parseEther("2000"),
          mintable: false,
          burnable: true,
        },
        {
          name: "Token C",
          symbol: "TKC",
          supply: ethers.parseEther("3000"),
          mintable: true,
          burnable: false,
        },
      ];

      await tokenForge.batchDeployERC20(params);
      expect(await tokenForge.tokenCount()).to.equal(3);

      const token0 = await tokenForge.getToken(0);
      expect(token0.name).to.equal("Token A");

      const token2 = await tokenForge.getToken(2);
      expect(token2.name).to.equal("Token C");
    });
  });

  describe("Token Registry", function () {
    it("should track deployer tokens", async function () {
      await tokenForge.connect(user1).deployERC20(
        "User1 Token",
        "U1T",
        ethers.parseEther("100"),
        true,
        true
      );

      await tokenForge.connect(user1).deployERC20(
        "User1 Token 2",
        "U1T2",
        ethers.parseEther("200"),
        false,
        false
      );

      const userTokens = await tokenForge.getTokensByDeployer(user1.address);
      expect(userTokens.length).to.equal(2);
    });

    it("should identify forge-deployed tokens", async function () {
      await tokenForge.deployERC20(
        "Tracked",
        "TRK",
        ethers.parseEther("100"),
        true,
        true
      );

      const tokenInfo = await tokenForge.getToken(0);
      expect(await tokenForge.isToken(tokenInfo.contractAddress)).to.be.true;
      expect(await tokenForge.isToken(user1.address)).to.be.false;
    });
  });
});
