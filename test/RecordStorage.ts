import { expect } from "chai";
import { ethers } from "hardhat";

describe("RecordStorage", () => {
  it("stores and retrieves a record by hash and id", async () => {
    const [signer] = await ethers.getSigners();
    const Factory = await ethers.getContractFactory("RecordStorage");
    const contract = await Factory.deploy();

    const payload = ethers.encodeBytes32String("hello-world");
    const cid = "bafybeigdyrzt3k2examplecid";

    const tx = await contract.storeRecord(payload, cid);
    const receipt = await tx.wait();
    const parsed = receipt!.logs
      .map((log) => {
        try {
          return contract.interface.parseLog(log);
        } catch {
          return null;
        }
      })
      .find((l) => l && l.name === "RecordStored");

    expect(parsed?.args?.dataHash).to.equal(payload);
    expect(parsed?.args?.cid).to.equal(cid);
    expect(parsed?.args?.signer).to.equal(signer.address);

    const byHash = await contract.getRecord(payload);
    expect(byHash.cid).to.equal(cid);
    expect(byHash.signer).to.equal(signer.address);

    const byId = await contract.recordById(0);
    expect(byId.dataHash).to.equal(payload);
  });

  it("reverts on missing inputs", async () => {
    const Factory = await ethers.getContractFactory("RecordStorage");
    const contract = await Factory.deploy();

    await expect(contract.storeRecord(ethers.ZeroHash, "cid")).to.be.revertedWith("hash required");
    await expect(contract.storeRecord(ethers.encodeBytes32String("x"), "")).to.be.revertedWith("cid required");
  });
});
