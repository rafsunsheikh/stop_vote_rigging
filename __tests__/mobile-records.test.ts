import { computeSummary, fromApproved, fromRecordRow } from "../mobile/lib/records";

describe("mobile record utilities", () => {
  it("parses approved rows and computes summary", () => {
    const approved = [
      {
        id: "1",
        data: JSON.stringify({
          division: "Dhaka",
          district: "Dhaka",
          constituency: "Dhaka-1",
          boothName: "Booth-1",
          totalVoters: 100,
          parties: [
            { name: "Party A", votes: 60 },
            { name: "Party B", votes: 30 },
          ],
        }),
        cid: "cid-1",
      },
    ] as any;

    const rows = approved.map(fromApproved);
    const summary = computeSummary(rows);

    expect(rows[0].totalVotes).toBe(90);
    expect(summary.totalVoters).toBe(100);
    expect(summary.totalVotes).toBe(90);
    expect(summary.turnoutPct).toBeCloseTo(90);
    expect(summary.parties[0].name).toBe("Party A");
  });

  it("parses records rows", () => {
    const row = fromRecordRow({
      tx: "0xabc",
      executedAt: "2026-01-01T00:00:00.000Z",
      data: JSON.stringify({
        boothName: "Booth-9",
        totalVoters: 50,
        parties: [{ name: "Party X", votes: 40 }],
      }),
      cid: "cid-9",
    } as any);

    expect(row.tx).toBe("0xabc");
    expect(row.totalVotes).toBe(40);
    expect(row.booth).toBe("Booth-9");
  });
});
