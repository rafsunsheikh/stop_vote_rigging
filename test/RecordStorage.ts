import { expect } from "chai";
import { ethers } from "hardhat";

describe("RecordStorage", () => {
  it("stores and retrieves a record by id", async () => {
    const [signer] = await ethers.getSigners();
    const Factory = await ethers.getContractFactory("RecordStorage");
    const contract = await Factory.deploy();

    const payload = "hello-world";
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

    expect(parsed?.args?.data).to.equal(payload);
    expect(parsed?.args?.cid).to.equal(cid);
    expect(parsed?.args?.signer).to.equal(signer.address);

    const byId = await contract.recordById(0);
    expect(byId.data).to.equal(payload);
    expect(byId.cid).to.equal(cid);
    expect(byId.signer).to.equal(signer.address);
  });

  it("reverts on missing inputs", async () => {
    const Factory = await ethers.getContractFactory("RecordStorage");
    const contract = await Factory.deploy();

    await expect(contract.storeRecord("", "cid")).to.be.revertedWith("data required");
    await expect(contract.storeRecord("hello", "")).to.be.revertedWith("cid required");
  });
});
