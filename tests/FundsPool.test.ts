import { describe, it, expect, beforeEach } from "vitest";
import { stringUtf8CV, uintCV } from "@stacks/transactions";

const ERR_NOT_AUTHORIZED = 100;
const ERR_INSUFFICIENT_BALANCE = 101;
const ERR_INVALID_AMOUNT = 102;
const ERR_INVALID_PARTNER = 103;
const ERR_INVALID_GOVERNANCE = 104;
const ERR_INVALID_ORACLE = 105;
const ERR_RELEASE_NOT_APPROVED = 106;
const ERR_ALREADY_RELEASED = 107;
const ERR_INVALID_TIMESTAMP = 108;
const ERR_INVALID_PROPOSAL_ID = 109;
const ERR_INVALID_SPECIES = 110;
const ERR_INVALID_CURRENCY = 111;
const ERR_INVALID_STATUS = 112;
const ERR_MAX_RELEASES_EXCEEDED = 113;
const ERR_INVALID_PERCENTAGE = 114;
const ERR_INVALID_GRACE_PERIOD = 115;
const ERR_INVALID_LOCATION = 116;
const ERR_INVALID_REPORT_ID = 117;
const ERR_INVALID_UPDATE_PARAM = 118;
const ERR_AUTHORITY_NOT_VERIFIED = 119;
const ERR_INVALID_MIN_RELEASE = 120;
const ERR_INVALID_MAX_RELEASE = 121;
const ERR_RELEASE_UPDATE_NOT_ALLOWED = 122;

interface FundsPool {
  balance: number;
  lastDeposit: number;
  status: boolean;
}

interface Release {
  amount: number;
  partner: string;
  proposalId: number;
  timestamp: number;
  released: boolean;
  species: string;
  location: string;
  currency: string;
  reportId: number;
}

interface ReleaseUpdate {
  updateAmount: number;
  updatePartner: string;
  updateTimestamp: number;
  updater: string;
}

interface Result<T> {
  ok: boolean;
  value: T;
}

class FundsPoolMock {
  state: {
    nextReleaseId: number;
    maxReleases: number;
    releaseFee: number;
    governanceContract: string | null;
    oracleContract: string | null;
    totalFunds: number;
    minReleaseAmount: number;
    maxReleaseAmount: number;
    gracePeriod: number;
    fundsPool: Map<string, FundsPool>;
    releases: Map<number, Release>;
    releaseUpdates: Map<number, ReleaseUpdate>;
  } = {
    nextReleaseId: 0,
    maxReleases: 1000,
    releaseFee: 100,
    governanceContract: null,
    oracleContract: null,
    totalFunds: 0,
    minReleaseAmount: 100,
    maxReleaseAmount: 1000000,
    gracePeriod: 144,
    fundsPool: new Map(),
    releases: new Map(),
    releaseUpdates: new Map(),
  };
  blockHeight: number = 0;
  caller: string = "ST1TEST";
  stxTransfers: Array<{ amount: number; from: string; to: string }> = [];

  constructor() {
    this.reset();
  }

  reset() {
    this.state = {
      nextReleaseId: 0,
      maxReleases: 1000,
      releaseFee: 100,
      governanceContract: null,
      oracleContract: null,
      totalFunds: 0,
      minReleaseAmount: 100,
      maxReleaseAmount: 1000000,
      gracePeriod: 144,
      fundsPool: new Map(),
      releases: new Map(),
      releaseUpdates: new Map(),
    };
    this.blockHeight = 0;
    this.caller = "ST1TEST";
    this.stxTransfers = [];
  }

  setGovernanceContract(contractPrincipal: string): Result<boolean> {
    if (contractPrincipal === "SP000000000000000000002Q6VF78") {
      return { ok: false, value: false };
    }
    if (this.state.governanceContract !== null) {
      return { ok: false, value: false };
    }
    this.state.governanceContract = contractPrincipal;
    return { ok: true, value: true };
  }

  setOracleContract(contractPrincipal: string): Result<boolean> {
    if (contractPrincipal === "SP000000000000000000002Q6VF78") {
      return { ok: false, value: false };
    }
    if (this.state.oracleContract !== null) {
      return { ok: false, value: false };
    }
    this.state.oracleContract = contractPrincipal;
    return { ok: true, value: true };
  }

  setMinReleaseAmount(newMin: number): Result<boolean> {
    if (newMin <= 0) return { ok: false, value: false };
    if (!this.state.governanceContract) return { ok: false, value: false };
    this.state.minReleaseAmount = newMin;
    return { ok: true, value: true };
  }

  setMaxReleaseAmount(newMax: number): Result<boolean> {
    if (newMax <= this.state.minReleaseAmount) return { ok: false, value: false };
    if (!this.state.governanceContract) return { ok: false, value: false };
    this.state.maxReleaseAmount = newMax;
    return { ok: true, value: true };
  }

  setGracePeriod(newPeriod: number): Result<boolean> {
    if (newPeriod > 1440) return { ok: false, value: false };
    if (!this.state.governanceContract) return { ok: false, value: false };
    this.state.gracePeriod = newPeriod;
    return { ok: true, value: true };
  }

  depositFunds(amount: number, species: string): Result<boolean> {
    if (amount <= 0 || amount < this.state.minReleaseAmount || amount > this.state.maxReleaseAmount) return { ok: false, value: false };
    if (!species || species.length > 50) return { ok: false, value: false };
    this.stxTransfers.push({ amount, from: this.caller, to: "contract" });
    const current = this.state.fundsPool.get(species) || { balance: 0, lastDeposit: 0, status: true };
    const updated: FundsPool = { ...current, balance: current.balance + amount, lastDeposit: this.blockHeight };
    this.state.fundsPool.set(species, updated);
    this.state.totalFunds += amount;
    return { ok: true, value: true };
  }

  requestRelease(
    amount: number,
    partner: string,
    proposalId: number,
    species: string,
    location: string,
    currency: string,
    reportId: number
  ): Result<number> {
    if (this.state.nextReleaseId >= this.state.maxReleases) return { ok: false, value: ERR_MAX_RELEASES_EXCEEDED };
    if (amount <= 0 || amount < this.state.minReleaseAmount || amount > this.state.maxReleaseAmount) return { ok: false, value: ERR_INVALID_AMOUNT };
    if (partner === this.caller) return { ok: false, value: ERR_INVALID_PARTNER };
    if (proposalId <= 0) return { ok: false, value: ERR_INVALID_PROPOSAL_ID };
    if (!species || species.length > 50) return { ok: false, value: ERR_INVALID_SPECIES };
    if (!location || location.length > 100) return { ok: false, value: ERR_INVALID_LOCATION };
    if (!["STX", "USD", "BTC"].includes(currency)) return { ok: false, value: ERR_INVALID_CURRENCY };
    if (reportId <= 0) return { ok: false, value: ERR_INVALID_REPORT_ID };
    if (!this.state.governanceContract) return { ok: false, value: ERR_INVALID_GOVERNANCE };
    const currentBalance = (this.state.fundsPool.get(species)?.balance || 0);
    if (currentBalance < amount) return { ok: false, value: ERR_INSUFFICIENT_BALANCE };
    const id = this.state.nextReleaseId;
    this.state.releases.set(id, {
      amount,
      partner,
      proposalId,
      timestamp: this.blockHeight,
      released: false,
      species,
      location,
      currency,
      reportId,
    });
    this.state.nextReleaseId++;
    return { ok: true, value: id };
  }

  approveAndRelease(releaseId: number): Result<boolean> {
    if (!this.state.governanceContract || this.caller !== this.state.governanceContract) return { ok: false, value: false };
    if (!this.state.oracleContract) return { ok: false, value: ERR_INVALID_ORACLE };
    const release = this.state.releases.get(releaseId);
    if (!release) return { ok: false, value: false };
    if (release.released) return { ok: false, value: ERR_ALREADY_RELEASED };
    const currentBalance = (this.state.fundsPool.get(release.species)?.balance || 0);
    if (currentBalance < release.amount) return { ok: false, value: ERR_INSUFFICIENT_BALANCE };
    this.stxTransfers.push({ amount: release.amount, from: "contract", to: release.partner });
    const updatedPool: FundsPool = { ...(this.state.fundsPool.get(release.species) as FundsPool), balance: currentBalance - release.amount, lastDeposit: this.blockHeight };
    this.state.fundsPool.set(release.species, updatedPool);
    this.state.totalFunds -= release.amount;
    this.state.releases.set(releaseId, { ...release, released: true });
    return { ok: true, value: true };
  }

  updateRelease(releaseId: number, updateAmount: number, updatePartner: string): Result<boolean> {
    const release = this.state.releases.get(releaseId);
    if (!release) return { ok: false, value: false };
    if (release.released) return { ok: false, value: ERR_RELEASE_UPDATE_NOT_ALLOWED };
    if (updateAmount <= 0 || updateAmount < this.state.minReleaseAmount || updateAmount > this.state.maxReleaseAmount) return { ok: false, value: false };
    if (updatePartner === this.caller) return { ok: false, value: false };
    this.state.releases.set(releaseId, { ...release, amount: updateAmount, partner: updatePartner, timestamp: this.blockHeight });
    this.state.releaseUpdates.set(releaseId, {
      updateAmount,
      updatePartner,
      updateTimestamp: this.blockHeight,
      updater: this.caller,
    });
    return { ok: true, value: true };
  }

  getFundsBalance(species: string): number {
    return this.state.fundsPool.get(species)?.balance || 0;
  }

  getTotalFunds(): number {
    return this.state.totalFunds;
  }

  getReleaseCount(): Result<number> {
    return { ok: true, value: this.state.nextReleaseId };
  }
}

describe("FundsPool", () => {
  let contract: FundsPoolMock;

  beforeEach(() => {
    contract = new FundsPoolMock();
    contract.reset();
  });

  it("deposits funds successfully", () => {
    const result = contract.depositFunds(500, "Tiger");
    expect(result.ok).toBe(true);
    expect(contract.getFundsBalance("Tiger")).toBe(500);
    expect(contract.getTotalFunds()).toBe(500);
    expect(contract.stxTransfers).toEqual([{ amount: 500, from: "ST1TEST", to: "contract" }]);
  });

  it("rejects invalid deposit amount", () => {
    const result = contract.depositFunds(50, "Tiger");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("requests release successfully", () => {
    contract.setGovernanceContract("ST2GOV");
    contract.depositFunds(1000, "Elephant");
    const result = contract.requestRelease(500, "ST3PARTNER", 1, "Elephant", "Africa", "STX", 1);
    expect(result.ok).toBe(true);
    expect(result.value).toBe(0);
    const release = contract.state.releases.get(0);
    expect(release?.amount).toBe(500);
    expect(release?.partner).toBe("ST3PARTNER");
    expect(release?.species).toBe("Elephant");
  });

  it("rejects release request with insufficient balance", () => {
    contract.setGovernanceContract("ST2GOV");
    contract.depositFunds(400, "Elephant");
    const result = contract.requestRelease(500, "ST3PARTNER", 1, "Elephant", "Africa", "STX", 1);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_INSUFFICIENT_BALANCE);
  });

  it("approves and releases funds successfully", () => {
    contract.setGovernanceContract("ST2GOV");
    contract.setOracleContract("ST4ORACLE");
    contract.depositFunds(1000, "Panda");
    contract.requestRelease(600, "ST3PARTNER", 1, "Panda", "China", "STX", 1);
    contract.caller = "ST2GOV";
    const result = contract.approveAndRelease(0);
    expect(result.ok).toBe(true);
    expect(contract.getFundsBalance("Panda")).toBe(400);
    expect(contract.getTotalFunds()).toBe(400);
    expect(contract.stxTransfers[1]).toEqual({ amount: 600, from: "contract", to: "ST3PARTNER" });
    const release = contract.state.releases.get(0);
    expect(release?.released).toBe(true);
  });

  it("rejects approve and release by non-governance", () => {
    contract.setGovernanceContract("ST2GOV");
    contract.setOracleContract("ST4ORACLE");
    contract.depositFunds(1000, "Panda");
    contract.requestRelease(600, "ST3PARTNER", 1, "Panda", "China", "STX", 1);
    const result = contract.approveAndRelease(0);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("updates release successfully", () => {
    contract.setGovernanceContract("ST2GOV");
    contract.depositFunds(1000, "Lion");
    contract.requestRelease(500, "ST3PARTNER", 1, "Lion", "Africa", "STX", 1);
    const result = contract.updateRelease(0, 700, "ST5NEWPARTNER");
    expect(result.ok).toBe(true);
    const release = contract.state.releases.get(0);
    expect(release?.amount).toBe(700);
    expect(release?.partner).toBe("ST5NEWPARTNER");
    const update = contract.state.releaseUpdates.get(0);
    expect(update?.updateAmount).toBe(700);
    expect(update?.updatePartner).toBe("ST5NEWPARTNER");
  });

  it("rejects update on already released", () => {
    contract.setGovernanceContract("ST2GOV");
    contract.setOracleContract("ST4ORACLE");
    contract.depositFunds(1000, "Lion");
    contract.requestRelease(500, "ST3PARTNER", 1, "Lion", "Africa", "STX", 1);
    contract.caller = "ST2GOV";
    contract.approveAndRelease(0);
    contract.caller = "ST1TEST";
    const result = contract.updateRelease(0, 700, "ST5NEWPARTNER");
    expect(result.ok).toBe(false);
    expect(result.value).toBe(ERR_RELEASE_UPDATE_NOT_ALLOWED);
  });

  it("sets min release amount successfully", () => {
    contract.setGovernanceContract("ST2GOV");
    const result = contract.setMinReleaseAmount(200);
    expect(result.ok).toBe(true);
    expect(contract.state.minReleaseAmount).toBe(200);
  });

  it("rejects invalid min release amount", () => {
    contract.setGovernanceContract("ST2GOV");
    const result = contract.setMinReleaseAmount(0);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("sets grace period successfully", () => {
    contract.setGovernanceContract("ST2GOV");
    const result = contract.setGracePeriod(288);
    expect(result.ok).toBe(true);
    expect(contract.state.gracePeriod).toBe(288);
  });

  it("rejects grace period without governance", () => {
    const result = contract.setGracePeriod(288);
    expect(result.ok).toBe(false);
    expect(result.value).toBe(false);
  });

  it("returns correct release count", () => {
    contract.setGovernanceContract("ST2GOV");
    contract.depositFunds(1000, "Bear");
    contract.requestRelease(500, "ST3PARTNER", 1, "Bear", "Forest", "STX", 1);
    contract.requestRelease(300, "ST4PARTNER", 2, "Bear", "Forest", "STX", 2);
    const result = contract.getReleaseCount();
    expect(result.ok).toBe(true);
    expect(result.value).toBe(2);
  });
});