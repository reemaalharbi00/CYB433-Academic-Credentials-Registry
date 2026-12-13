
const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("Student 5 - Positive Functional Testing", function () {
let registry;
let admin;
let issuer;
let anotherIssuer;

const hash = (value) =>
ethers.keccak256(ethers.toUtf8Bytes(value));

const institutionHash = hash("university-001");
const secondInstitutionHash = hash("university-002");

const credentialId = hash("credential-001");
const secondCredentialId = hash("credential-002");

const holderIdHash = hash("holder-001");
const secondHolderIdHash = hash("holder-002");

const documentHash = hash("document-001");
const secondDocumentHash = hash("document-002");

const reasonHash = hash("valid-revocation-reason");

beforeEach(async function () {
[admin, issuer, anotherIssuer] = await ethers.getSigners();

const Factory = await ethers.getContractFactory("CredentialRegistry");
registry = await Factory.deploy();
await registry.waitForDeployment();

await registry.addIssuer(issuer.address, institutionHash);
});

async function issueCredential(id, holder, document) {
await registry.connect(issuer).issueCredential(
id,
holder,
document
);
}

// ISSUER MANAGEMENT

it("1. Should assign deployer as admin", async function () {
expect(await registry.admin()).to.equal(admin.address);
});

it("2. Should successfully add an authorized issuer", async function () {
await registry.addIssuer(
anotherIssuer.address,
secondInstitutionHash
);

expect(
  await registry.isAuthorizedIssuer(anotherIssuer.address)
).to.equal(true);
});

it("3. Should emit IssuerAdded event", async function () {
await expect(
registry.addIssuer(
anotherIssuer.address,
secondInstitutionHash
)
)
.to.emit(registry, "IssuerAdded")
.withArgs(anotherIssuer.address, secondInstitutionHash);
});

it("4. Should successfully remove an authorized issuer", async function () {
await registry.removeIssuer(issuer.address);

expect(
  await registry.isAuthorizedIssuer(issuer.address)
).to.equal(false);
});

it("5. Should emit IssuerRemoved event", async function () {
await expect(
registry.removeIssuer(issuer.address)
)
.to.emit(registry, "IssuerRemoved")
.withArgs(issuer.address);
});

// CREDENTIAL ISSUANCE

it("6. Should successfully issue a credential", async function () {
await issueCredential(
credentialId,
holderIdHash,
documentHash
);

const credential = await registry.getCredential(credentialId);

expect(credential.issuer).to.equal(issuer.address);
expect(credential.documentHash).to.equal(documentHash);
expect(credential.holderIdHash).to.equal(holderIdHash);
expect(Number(credential.status)).to.equal(1);
});

it("7. Should emit CredentialIssued event", async function () {
await expect(
registry.connect(issuer).issueCredential(
credentialId,
holderIdHash,
documentHash
)
)
.to.emit(registry, "CredentialIssued")
.withArgs(credentialId, issuer.address, documentHash);
});

it("8. Should successfully issue multiple different credentials", async function () {
await issueCredential(
credentialId,
holderIdHash,
documentHash
);

await issueCredential(
  secondCredentialId,
  secondHolderIdHash,
  secondDocumentHash
);

const first = await registry.getCredential(credentialId);
const second = await registry.getCredential(secondCredentialId);

expect(Number(first.status)).to.equal(1);
expect(Number(second.status)).to.equal(1);
expect(second.documentHash).to.equal(secondDocumentHash);
});

// VERIFICATION AND RETRIEVAL

it("9. Should successfully verify a valid credential", async function () {
await issueCredential(
credentialId,
holderIdHash,
documentHash
);

expect(
  await registry.verifyCredential(credentialId, documentHash)
).to.equal(true);
});

it("10. Should successfully retrieve credential details", async function () {
await issueCredential(
credentialId,
holderIdHash,
documentHash
);

const credential = await registry.getCredential(credentialId);

expect(credential.issuer).to.equal(issuer.address);
expect(credential.documentHash).to.equal(documentHash);
expect(credential.holderIdHash).to.equal(holderIdHash);
expect(Number(credential.status)).to.equal(1);
});

// CREDENTIAL REVOCATION

it("11.Should successfully revoke a credential", async function () {
await issueCredential(
credentialId,
holderIdHash,
documentHash
);

await registry.connect(issuer).revokeCredential(
  credentialId,
  reasonHash
);

const credential = await registry.getCredential(credentialId);

expect(Number(credential.status)).to.equal(2);
expect(credential.revocationReasonHash).to.equal(reasonHash);
expect(credential.revokedAt).to.be.greaterThan(0n);
});

it("12. Should emit CredentialRevoked event", async function () {
await issueCredential(
credentialId,
holderIdHash,
documentHash
);

await expect(
  registry.connect(issuer).revokeCredential(
    credentialId,
    reasonHash
  )
)
  .to.emit(registry, "CredentialRevoked")
  .withArgs(credentialId, issuer.address, reasonHash);
});
});