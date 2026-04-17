const { expect } = require("chai");
const { ethers, network } = require("hardhat");
const { loadFixture, setBalance } = require("@nomicfoundation/hardhat-toolbox/network-helpers");

const ONE = 10n ** 18n;

async function deployFixture() {
  const [owner, treasury, alice, bob] = await ethers.getSigners();

  const BondingCurve = await ethers.getContractFactory("BondingCurve");
  const curve = await BondingCurve.deploy(treasury.address);
  await curve.waitForDeployment();

  const Factory = await ethers.getContractFactory("LaunchpadFactory");
  const factory = await Factory.deploy(await curve.getAddress(), treasury.address);
  await factory.waitForDeployment();

  await curve.setFactory(await factory.getAddress());

  return { curve, factory, owner, treasury, alice, bob };
}

async function launchToken(factory, creator, initialBuy = 0n, name = "Arc Pepe", symbol = "APEPE") {
  const fee = await factory.launchFee();
  const tx = await factory
    .connect(creator)
    .launchCoin(name, symbol, "ipfs://img", "A frog", { value: fee + initialBuy });
  const receipt = await tx.wait();
  const log = receipt.logs.find((l) => {
    try {
      return factory.interface.parseLog(l)?.name === "CoinLaunched";
    } catch {
      return false;
    }
  });
  return factory.interface.parseLog(log).args.token;
}

describe("LaunchpadFactory (native USDC)", () => {
  it("charges launch fee to treasury and registers on curve", async () => {
    const { factory, curve, treasury, alice } = await loadFixture(deployFixture);

    const treasuryBefore = await ethers.provider.getBalance(treasury.address);
    const tokenAddr = await launchToken(factory, alice);
    const treasuryAfter = await ethers.provider.getBalance(treasury.address);

    expect(treasuryAfter - treasuryBefore).to.equal(await factory.launchFee());

    const state = await curve.getCurve(tokenAddr);
    expect(state.initialized).to.equal(true);
    expect(state.creator_).to.equal(alice.address);
    expect(state.graduated).to.equal(false);
    expect(state.tokensSold).to.equal(0n);

    const token = await ethers.getContractAt("MemeToken", tokenAddr);
    expect(await token.balanceOf(await curve.getAddress())).to.equal(await token.totalSupply());
  });

  it("performs initial buy atomically with launch", async () => {
    const { factory, curve, alice } = await loadFixture(deployFixture);
    const initial = 500n * ONE;
    const tokenAddr = await launchToken(factory, alice, initial);

    const token = await ethers.getContractAt("MemeToken", tokenAddr);
    const aliceTokens = await token.balanceOf(alice.address);
    expect(aliceTokens).to.be.gt(0n);

    const state = await curve.getCurve(tokenAddr);
    expect(state.tokensSold).to.equal(aliceTokens);
    // 1% trade fee skimmed from initial buy.
    expect(state.realReserve).to.equal((initial * 9900n) / 10000n);
  });

  it("reverts when msg.value < launchFee", async () => {
    const { factory, alice } = await loadFixture(deployFixture);
    await expect(
      factory.connect(alice).launchCoin("X", "X", "", "", { value: 0n })
    ).to.be.revertedWithCustomError(factory, "InsufficientFee");
  });

  it("paginates newest-first", async () => {
    const { factory, alice } = await loadFixture(deployFixture);
    const a = await launchToken(factory, alice, 0n, "A", "A");
    const b = await launchToken(factory, alice, 0n, "B", "B");
    const c = await launchToken(factory, alice, 0n, "C", "C");

    expect(await factory.allTokensLength()).to.equal(3n);
    expect(await factory.tokensPaged(0, 10)).to.deep.equal([c, b, a]);
  });
});

describe("BondingCurve (native USDC)", () => {
  it("buy sends msg.value and tokens out matches quote", async () => {
    const { factory, curve, alice, bob } = await loadFixture(deployFixture);
    const tokenAddr = await launchToken(factory, alice);

    const priceBefore = await curve.getPrice(tokenAddr);
    const buyAmount = 200n * ONE;
    const [quotedOut, quotedFee] = await curve.quoteBuy(tokenAddr, buyAmount);
    expect(quotedFee).to.equal((buyAmount * 100n) / 10_000n);

    await expect(
      curve.connect(bob).buy(tokenAddr, 0, { value: buyAmount })
    ).to.emit(curve, "Buy");

    const token = await ethers.getContractAt("MemeToken", tokenAddr);
    expect(await token.balanceOf(bob.address)).to.equal(quotedOut);
    expect(await curve.getPrice(tokenAddr)).to.be.gt(priceBefore);
  });

  it("sell round-trip lands in quoted USDC minus fees", async () => {
    const { factory, curve, alice, bob } = await loadFixture(deployFixture);
    const tokenAddr = await launchToken(factory, alice);
    const token = await ethers.getContractAt("MemeToken", tokenAddr);

    await curve.connect(bob).buy(tokenAddr, 0, { value: 500n * ONE });
    const bobTokens = await token.balanceOf(bob.address);

    const [quotedUsdcOut] = await curve.quoteSell(tokenAddr, bobTokens);
    await token.connect(bob).approve(await curve.getAddress(), bobTokens);

    const balBefore = await ethers.provider.getBalance(bob.address);
    const tx = await curve.connect(bob).sell(tokenAddr, bobTokens, 0);
    const receipt = await tx.wait();
    const gasCost = receipt.gasUsed * receipt.gasPrice;
    const balAfter = await ethers.provider.getBalance(bob.address);

    expect(balAfter - balBefore + gasCost).to.equal(quotedUsdcOut);
    expect(await token.balanceOf(bob.address)).to.equal(0n);
  });

  it("reverts on slippage (minTokensOut)", async () => {
    const { factory, curve, alice, bob } = await loadFixture(deployFixture);
    const tokenAddr = await launchToken(factory, alice);
    await expect(
      curve.connect(bob).buy(tokenAddr, 10n ** 30n, { value: 100n * ONE })
    ).to.be.revertedWithCustomError(curve, "SlippageExceeded");
  });

  it("graduates when real reserve crosses threshold", async () => {
    const { factory, curve, alice, bob } = await loadFixture(deployFixture);
    await setBalance(bob.address, 50_000n * ONE);
    const tokenAddr = await launchToken(factory, alice);

    await expect(
      curve.connect(bob).buy(tokenAddr, 0, { value: 12_000n * ONE })
    ).to.emit(curve, "Graduated");

    const state = await curve.getCurve(tokenAddr);
    expect(state.graduated).to.equal(true);

    await expect(
      curve.connect(bob).buy(tokenAddr, 0, { value: 1n * ONE })
    ).to.be.revertedWithCustomError(curve, "Graduated_");
  });

  it("non-factory cannot register tokens", async () => {
    const { curve, alice } = await loadFixture(deployFixture);
    await expect(
      curve.connect(alice).registerToken(alice.address, alice.address)
    ).to.be.revertedWithCustomError(curve, "NotFactory");
  });
});
