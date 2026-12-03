# Blockchain-Based Academic Credential Verification System

Blockchain Technology for Business · Qasim Shahid (24K-5601), Taha Sarwar (24K-5583), Zaki Shabbir (24K-5634)

## Project report

[Read the PDF report](report/Academic_Credential_Verification_Report.pdf) or [download the editable Word version](report/Academic_Credential_Verification_Report.docx).

## Current Sepolia deployment

Remix confirmed deployment of CredentialRegistry on Sepolia (chain ID 11155111) at **0x520e396eB44762569a6D32fDEE617657c08730f2**. The Network form is prefilled. Run Start-Project.cmd, open http://127.0.0.1:4173 in Chrome, and choose Network then Connect registry. Wait for the Sepolia badge before issuing DEMO-001.

## Try it in two minutes

Extract the ZIP. Open **web/index.html** in Edge or Chrome. Practice mode works offline and starts with 18 active and 6 revoked fictional records. Expand **Practice documents** and save the PDFs.

1. On **Verify**, choose the original DEMO-001 PDF and click **Check credential**. You should see **Verified**.
2. Select its edited copy and enter **DEMO-001**. You should see **File mismatch**. The altered PDF changes the award from Merit to Honours.
3. Clear the ID and choose DEMO-024.pdf. You should see **Revoked**.
4. Under **Issue**, enter DEMO-025 and select the unissued PDF. Verify it, revoke it under **Revoke**, then upload it again. Its status changes from **Verified** to **Revoked**.
5. Try verifying an ID without a file. **Active record** confirms the ID exists. It cannot authenticate a PDF you have not checked.

Practice data lives in browser memory and resets on refresh. The university name and sample credentials are fictional. In blockchain mode the contract enforces permissions, the wallet signs writes, and blockchain records persist.

## How the blockchain version works

An administrator checks the university's identity off-chain and authorizes its Ethereum address. An authorized issuer selects a final PDF and assigns an opaque credential ID. The app computes SHA-256 over the exact file bytes, normalizes the ID to uppercase, hashes the ID with Keccak-256 and asks the university's wallet to sign the issue transaction. The contract rejects a duplicate file or ID. Once mined, the registry stores the digests, issuing address, issue time and revocation flag. It emits an issue event. Keep the original PDF and ID off-chain and share them with the graduate.

A verifier uses the app and the trusted registry address. No wallet is needed for verification. A PDF alone triggers a lookup by its SHA-256 fingerprint. An ID alone retrieves the record. If both are supplied, the app retrieves the specified record and checks the uploaded bytes against its registered digest. If the digests differ, it rejects the document; if they match, it checks revocation. A file-only miss is **Unknown**, since an altered document and a never-issued document both have unregistered fingerprints. A connection failure is shown as an error and never displayed as a successful verification.

The issuing university can revoke its own credential while authorized. The administrator can also revoke, including after an issuer loses access. Revoking leaves the record and permanently prevents reuse of its file or ID. Removing authorization prevents future writes by that issuer; previously issued degrees retain their individual revocation status.

## Run with a local Ethereum blockchain

Use Node.js 20 and npm. The bundled practice interface has no installation step. An internet connection is required for the first Hardhat dependency installation.

```sh
npm install
npm test
npm run compile
npm run benchmark
```

The benchmark deploys a fresh registry to an in-process Hardhat EVM, grants an issuer permission, issues 24 credentials, revokes 6 and verifies 97 cases. It checks unauthorized writes, duplicate records and revocation permissions. On success it writes **results/local-evm.csv** and **results/local-evm.json**, including gas used from actual transaction receipts. The local run does not consume test ETH.

For a persistent interactive session, start **npm run chain** in one terminal and leave it running. In another terminal in this folder run **npm run deploy** and then **npm start**. Open **http://127.0.0.1:4173**, choose **Network**, then **Connect registry**. The deployment script prefills the local address. The chain starts empty. Add the development network (RPC http://127.0.0.1:8545, ID 31337) to a separate development wallet profile. Use the first Hardhat development account to manage issuers and sign transactions. Development accounts printed by Hardhat are public test accounts. Restarting the local node resets its chain.

## Deploy on Sepolia using MetaMask

1. Open Remix at https://remix.ethereum.org. Add **contracts/CredentialRegistry.sol** and compile it with Solidity **0.8.24**. Use optimizer enabled, 200 runs, for comparable gas measurements.
2. Select Sepolia in a test wallet funded with Sepolia test ETH. In Remix **Deploy & Run**, use the browser wallet environment. Confirm chain ID **11155111**, select **CredentialRegistry**, then deploy and approve the transaction in MetaMask.
3. Record the deployed contract address, deployment transaction hash and block number. The deploying account starts as administrator and first authorized issuer.
4. Start the app with **npm start** (or **Start-Project.cmd** on Windows with Node installed). Open the localhost address it prints. In **Network**, choose **Sepolia**, enter your Sepolia HTTP RPC URL and your deployed contract address, and click **Connect registry**. A verifier needs the same trusted deployment address and a working RPC endpoint. Configuration entered in the form lasts for the session.
5. Use **Issuers** with the administrator wallet to authorize a second university account if desired. Switch to the authorized university wallet to issue. Wait for the confirmed block and receipt. Check the original and altered PDF, revoke the original, then check it again. Save issue and revoke transaction hashes and receipt gas for the report.
6. For the full evaluation, issue DEMO-001 through DEMO-024 using each original sample PDF and its matching ID. Revoke DEMO-019 through DEMO-024. Keep DEMO-025 for a separate live demonstration. Run the following read-only measurement against that same deployment (replace both capitalized arguments).

```sh
node scripts/check-sepolia.cjs YOUR_SEPOLIA_RPC_URL YOUR_CONTRACT_ADDRESS
```

This writes **results/sepolia.json** with 96 expected/observed outcomes and individual times, p95, maximum, and the count under ten seconds. Timing includes file reading, hashing where applicable and the RPC call. It excludes wallet confirmation (verification is read-only) and human file selection. Use the live transaction receipts to report gas units; gas units and ETH fees are different measures. Verifier reads do not create a transaction.

## Evidence included

| Evidence | Status in this package |
| --- | --- |
| Practice registry | 96/96 expected results across 24 fictional credentials. All 48 edited-file checks rejected. All six revoked originals returned Revoked. Per-case results in results/practice.csv. |
| Browser interaction | Edge exercised nine practice actions including file upload, ID lookup, issue, verify, revoke and recheck. |
| Practice timing | Node.js memory lookup on small synthetic PDFs. Environment and distribution in results/practice.json. These times cannot establish Sepolia performance. |
| Sepolia deployment and evaluation | Remix compiled Solidity 0.8.24 and deployed the registry. See results/sepolia.json for 96 read-only checks. All finished under 10 seconds. Of 96 expected outcomes, 28 matched: two original documents were registered and 22 sample IDs were unknown. The recorded run shows DEMO-024 active. Receipt-level gas measurements are unavailable in that run. |
| Source repository | https://github.com/qasimshahid29/academic-credential-verification |

To reproduce the practice tests with Node.js 20+: **node --test tests/offline.cjs** then **node scripts/practice-evaluation.cjs**. The generation script **node scripts/samples.cjs** reproduces all synthetic PDFs. The 24 unique credentials have 24 edited counterparts, plus a separate unissued example.

## Design choices and limitations

- Byte-level hashing detects changed PDFs, including harmless re-exports or metadata changes. Reissue a corrected document with a fresh ID.
- The system establishes that an authorized account registered these bytes. Issuer vetting, truth of the original qualification, and identity of the person presenting it remain off-chain responsibilities.
- Publish the verified contract address through a trusted university channel. Anyone can deploy another registry. An employer must check the intended deployment.
- No student names or grades are written to Ethereum. The network still exposes hashes, issuer addresses, events and transaction times. A party with a candidate file can test for a match. Use opaque IDs; predictable ID hashes are guessable.
- This prototype uses a single administrator. Its key controls issuer authorization. The chain stores fingerprints, so the graduate must retain the original PDF. This registry uses a custom format and does not claim Blockcerts interoperability.

## Research informing the design

Blockcerts documents the need to check document integrity, issuer authority and revocation. The University of Nicosia provides a deployed example of upload-based academic certificate verification. The review *Blockchain and Higher Education Diplomas* surveys implementations on different ledgers. These sources informed the prototype; the supervisor's full review of at least 20 related papers belongs in the later report.

- Blockcerts FAQ — https://www.blockcerts.org/guide/faq.html
- University of Nicosia verifier — https://www.unic.ac.cy/verify/
- Blockchain and Higher Education Diplomas — https://doi.org/10.3390/ejihpe11010013
- Ethereum test network documentation — https://ethereum.org/developers/docs/networks/
- Remix deployment documentation — https://remix-ide.readthedocs.io/en/latest/run.html

## Source map

| Path | Purpose |
| --- | --- |
| contracts/CredentialRegistry.sol | University permissions, issue, verify, lookup and revoke |
| web/app.js, web/style.css | React forms, results and network selection |
| web/core.js, web/chain.js | Exact-byte hashing, status interpretation, practice registry and ethers.js adapter |
| web/vendor | Bundled React/React DOM 18.3.1 and ethers 6.13.5 with licenses |
| scripts | Sample creation, hosting, deployment and evaluation |
| tests, results | Offline regression tests and measured evidence |
| .github/workflows/validate.yml | Local Ethereum test automation for GitHub |

## Submission reminders

The proposal commits to Sepolia deployment and under-ten-second verification during testing. Record the actual outcome, including any failures. The supervisor also requests an accessible GitHub repository, a short explanatory video, and a report with at least 20 research papers, a flow diagram, a written workflow and evaluation metrics. For the video, demonstrate the original, edited and revoked file on the deployed registry and explain why an ID lookup alone cannot authenticate a file. All group members must present the hard copy first and await approval before electronic submission. Two phrases in the copied Classroom instructions are incomplete; confirm the missing report requirement and electronic submission destination in Classroom.
