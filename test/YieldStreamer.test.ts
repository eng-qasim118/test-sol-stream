import { expect } from "chai";
import { ethers } from "hardhat";
import { loadFixture, time } from "@nomicfoundation/hardhat-network-helpers";
import { SignerWithAddress } from "@nomicfoundation/hardhat-ethers/signers";
import "@nomicfoundation/hardhat-chai-matchers";
import "@nomicfoundation/hardhat-ethers";

describe("YieldStreamer Challenge Test Course", function () {
  async function deployFixture() {
    const [owner, alice] = await ethers.getSigners();
    
    // Deploy Mock Token
    const MockToken = await ethers.getContractFactory("MockERC20");
    const token: any = await MockToken.deploy();

    // Deploy Yield Streamer
    const YieldStreamer = await ethers.getContractFactory("YieldStreamer");
    const yieldStreamer: any = await YieldStreamer.deploy(await token.getAddress());

    // Transfer some tokens from owner to alice and yieldStreamer contract for tests
    const amountForAlice = 10000000;
    const amountForStreamer = 10000000;
    await token.connect(owner).transfer(alice.address, amountForAlice);
    await token.connect(owner).transfer(await yieldStreamer.getAddress(), amountForStreamer);

    return { token, yieldStreamer, owner, alice };
  }

  /**
   * Test 1
   * Verifying that token address is set correctly in the yield streamer contract
   */
  it("Should properly initialize target ERC20 token target address", async function () {
    const { token, yieldStreamer } = await loadFixture(deployFixture);
    expect(await yieldStreamer.token()).to.equal(await token.getAddress());
  });

  /**
   * Test 2
   * Depositing token into contract 
   * Verifying is yeild start accumulated after the time pass
   */
  it("Should accurately accumulate yield linearly as time increases", async function () {
    const { token, yieldStreamer, alice } = await loadFixture(deployFixture);

    await token.connect(alice).approve(
        await yieldStreamer.getAddress(),
        1000
    );

    await yieldStreamer.connect(alice).deposit(100);

    await time.increase(3600);

    expect(
        await yieldStreamer.pendingYield(alice.address)
    ).to.equal(3600000);
  });

  /**
   1) Test 3
   2) deposite token in contract
   3) after some time withdraw token
   4) Check balance after withdraw
   5) Check accumluated yield
  */

  it("Should preserve accumulated rewards after withdraw", async function () {
    const { token, yieldStreamer, alice } = await loadFixture(deployFixture);

    await token.connect(alice).approve(
        await yieldStreamer.getAddress(),
        1000
    );

    await yieldStreamer.connect(alice).deposit(100);

    const latestBlock = await ethers.provider.getBlock("latest");
    await time.setNextBlockTimestamp(latestBlock!.timestamp + 100);

    await yieldStreamer.connect(alice).withdraw(50);

    expect(
        await yieldStreamer.ACCOMULATED_YIELD(alice.address)
    ).to.equal(100000);

    expect(
        await yieldStreamer.USER_BALANCE(alice.address)
    ).to.equal(50);
  });


  /**
   1) Test 4
   2) deposite token
   3) after some time claim yield
   4) check claimed yield
   5) Check accumulated yield is zero 
   */

  it("Should reset accumulated yield after claiming", async function () {
    const { token, yieldStreamer, alice } = await loadFixture(deployFixture);

    await token.connect(alice).approve(
        await yieldStreamer.getAddress(),
        100000
    );

    await yieldStreamer.connect(alice).deposit(100);

    const latestBlock = await ethers.provider.getBlock("latest");
    await time.setNextBlockTimestamp(latestBlock!.timestamp + 100);

    await yieldStreamer.connect(alice).claimYield();

    expect(
        await yieldStreamer.ACCOMULATED_YIELD(alice.address)
    ).to.equal(0);

    expect(
        await yieldStreamer.pendingYield(alice.address)
    ).to.equal(0);
  });

  /**
   * 1) Test 5
   * 2) Try to withdraw more balance than available
   * 3) Try to claim yield without depositing
   * 4) expect these calls to fail with InsufficientBalance error
   */
  it("Should defend state against basic reentrancy or mathematical overflow", async function () {
    const { yieldStreamer, alice } = await loadFixture(deployFixture);

    await expect(
        yieldStreamer.connect(alice).withdraw(1)
    ).to.be.revertedWithCustomError(
        yieldStreamer,
        "InsufficientBalance"
    );

    await expect(
        yieldStreamer.connect(alice).claimYield()
    ).to.be.revertedWithCustomError(
        yieldStreamer,
        "InsufficientBalance"
    );
  });
});

