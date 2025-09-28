# 🐾 NFT-Based Wildlife Adoption Program

Welcome to an innovative Web3 solution for wildlife conservation! This project allows users to adopt endangered animals through unique NFTs on the Stacks blockchain. Ownership of these NFTs directly funds habitat protection initiatives, with transparent on-chain impact reports ensuring accountability. By leveraging blockchain, we address real-world problems like lack of funding for conservation, donor distrust due to opaque fund usage, and the need for verifiable environmental impact tracking.

## ✨ Features

🌍 Adopt endangered species via customizable NFTs  
💰 Automatic allocation of adoption fees to conservation funds  
📊 On-chain impact reports showing real-world outcomes (e.g., protected acres, animal population updates)  
🔄 Secondary marketplace for trading adoption NFTs  
🗳️ Governance for NFT holders to vote on fund distribution  
📈 Staking rewards for long-term holders to encourage sustained support  
🔒 Secure oracle integration for verified external data on conservation progress  
🚫 Anti-fraud measures to prevent duplicate adoptions or misuse of funds  

## 🛠 How It Works

**For Adopters**  
- Browse available species and select one to adopt.  
- Mint an NFT by paying the adoption fee (in STX or a project token).  
- Funds are automatically routed to a conservation pool.  
- Receive your NFT, which includes metadata like animal details, adoption date, and a unique digital artwork.  

**For Conservation Partners**  
- Submit verified impact data through an oracle.  
- Post on-chain reports that NFT holders can view anytime.  

**For Holders**  
- Stake your NFT to earn rewards from a portion of ongoing fees.  
- Participate in governance votes to decide on new initiatives or fund allocations.  
- Trade NFTs on the integrated marketplace, with royalties flowing back to conservation.  

**Transparency and Impact**  
Every adoption triggers fund transfers visible on-chain. Periodic reports from trusted oracles ensure donors see tangible results, building trust and encouraging more participation.

## 📜 Smart Contracts Overview

This project is built using Clarity on the Stacks blockchain and involves 8 interconnected smart contracts for modularity, security, and scalability. Each contract handles a specific aspect to ensure the system is robust and auditable.

1. **AdoptionNFT.clar**  
   - Manages minting, transferring, and metadata for adoption NFTs.  
   - Functions: mint-nft (species, adopter), get-nft-details, transfer-nft.  
   - Uses SIP-009 (NFT standard) for compatibility.

2. **ConservationToken.clar**  
   - A fungible token (SIP-010) for handling adoption fees and rewards.  
   - Functions: mint-tokens, transfer-tokens, burn-tokens.  
   - Ensures seamless payments and royalty distributions.

3. **FundsPool.clar**  
   - Escrows and allocates funds from adoptions to conservation efforts.  
   - Functions: deposit-funds, release-to-partner (with governance approval), get-balance.  
   - Integrates with governance for controlled releases.

4. **ImpactOracle.clar**  
   - Integrates external data feeds for verified conservation metrics (e.g., via trusted signers).  
   - Functions: submit-report (metrics, timestamp), verify-signature, get-latest-report.  
   - Prevents tampering by requiring multi-sig validation.

5. **ImpactReporter.clar**  
   - Stores and queries on-chain impact reports linked to adoptions.  
   - Functions: post-report (report-hash, details), get-report-by-id, query-reports-by-species.  
   - Ensures immutable records for transparency.

6. **Governance.clar**  
   - Allows NFT holders to propose and vote on fund usage or project changes.  
   - Functions: create-proposal, vote-on-proposal, execute-proposal.  
   - Uses token-weighted voting based on staked NFTs.

7. **StakingRewards.clar**  
   - Handles staking of NFTs for earning rewards from a reward pool.  
   - Functions: stake-nft, unstake-nft, claim-rewards.  
   - Distributes tokens proportionally to staking duration.

8. **NFTMarketplace.clar**  
   - Facilitates buying, selling, and auctioning of adoption NFTs.  
   - Functions: list-nft (price), buy-nft, cancel-listing.  
   - Includes royalty fees that feed back into the funds pool.

## 🚀 Getting Started

1. Install the Clarinet toolkit for Clarity development.  
2. Clone the repo and deploy contracts to Stacks testnet.  
3. Interact via the Hiro Wallet or Stacks Explorer.  
4. For production, integrate with real conservation APIs via the oracle.

This project not only gamifies conservation but also ensures every dollar's impact is traceable, solving key challenges in environmental philanthropy! If you're a developer, feel free to fork and contribute.