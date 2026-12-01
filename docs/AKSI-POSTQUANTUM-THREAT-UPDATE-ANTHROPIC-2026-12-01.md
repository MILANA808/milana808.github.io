# AKSI cryptography threat-intelligence update — Anthropic lattice result

**Date:** 2026-12-01  
**Status:** public research assessment; no change to deployed cryptographic policy  
**Scope:** Module-LWE, Ring-LWE, ML-KEM, ML-DSA, hybrid key establishment and crypto-agility

## Executive assessment

Anthropic has publicly released research papers on lattice cryptography whose results were discovered with unreleased Claude models. The principal result is a **quantum quasi-polynomial-time algorithm for certain structured module-lattice problems**, including some versions of Ring-LWE and Module-LWE over power-of-two cyclotomic rings.

This is a significant asymptotic cryptanalysis result. It is **not a practical break of current ML-KEM or ML-DSA parameter sets**. The Cryptography Incident Review Group (CIRG), which reviewed the results, says the new attack requires vastly more computation than the best known attacks for today's NIST parameter sets. CIRG gives an illustrative comparison: even 2^1000 quantum operations would be far below the estimated cost for the smallest sets ML-KEM-512 and ML-DSA-44, under assumptions favorable to the attacker.

The asymptotic improvement applies as the degree n of each structured component grows. Current ML-KEM and ML-DSA keep n=256 fixed and increase the module rank k to reach higher security levels. Therefore, the asymptotic theorem must not be misreported as a practical key-recovery attack on deployed ML-KEM.

## What is and is not established

### Established by the public assessment

- The result is quantum and targets certain structured lattice families.
- It includes some Ring-LWE and Module-LWE instances.
- It exploits algebraic structure in power-of-two cyclotomic rings.
- The result is asymptotic; for current ML-KEM/ML-DSA parameter sets its estimated resource cost is astronomically beyond practical reach.
- CIRG reports no improvement in classical attacks on mainstream lattice cryptosystems and no corresponding quantum improvement against unstructured lattice systems.
- Three other results in the collection strengthen theoretical foundations for cryptography based on unstructured lattices.
- CIRG recommends continuing the PQC transition, choosing the highest security level applications can support, using hybrids across different mathematical foundations, and making systems crypto-agile.

### Not established

- No practical attack on deployed ML-KEM-512/768/1024 has been demonstrated.
- No classical algorithm for breaking current Module-LWE systems has been demonstrated by this result.
- No present-day scalable fault-tolerant quantum computer capable of running this attack at the estimated scale has been demonstrated.
- No break of RSA, X25519, Bitcoin signatures, or deployed TLS sessions follows from this lattice result.
- It does not show that generic LWE is broken or that every unstructured-lattice scheme is proven secure forever.
- It does not justify an emergency downgrade from current PQC to classical-only cryptography.

## Important correction: LWE is not a drop-in replacement

"Fall back to LWE" is shorthand and can be misleading. Generic/unstructured LWE-based constructions can have different assumptions and larger keys, but a scheme must be specified, standardized or independently reviewed, parameterized, implemented, and interoperably deployed. It is not safe to swap ML-KEM for an unspecified "old LWE" primitive.

The CIRG assessment supports greater mathematical diversity and additional standardization, not an immediate switch to a particular unstructured-LWE product.

## Hybrid cryptography: what it does and does not protect

A correctly specified hybrid key-establishment protocol can combine components from different mathematical families so that compromise of one component alone does not necessarily reveal the session key, provided the combiner and protocol are correctly designed.

However:
- A hybrid ML-KEM + X25519 design hedges against a weakness in one component only under its exact combiner and protocol assumptions.
- X25519 is classical elliptic-curve cryptography. A sufficiently capable quantum computer running Shor's algorithm threatens it independently of the Module-LWE result.
- A hybrid does not make either primitive quantum-safe by association.
- The protocol must authenticate identities, bind the full transcript, use the specified combiner, and have a downgrade-resistant negotiation.
- Hybrid key exchange does not automatically provide post-quantum signatures. ML-DSA or another suitable signature scheme needs its own trust and key lifecycle.

## AKSI decisions

1. **Do not remove or downgrade ML-KEM because of this announcement.** Current public expert assessment says the result is not practical against current standardized parameters.
2. **Do not overclaim that ML-KEM is unconditionally quantum-proof.** Its long-term confidence is reduced by a new asymptotic attack on the structured family.
3. **Keep PQ messaging disabled in AKSI until the existing release gates are satisfied.** The current code still lacks persistent PQ recipient keys, authenticated identity binding, complete signed transcript, recovery/rotation, browser interoperability and independent review.
4. **Keep the hybrid design modular and replaceable.** Algorithm identifiers, protocol versions, KDF context and transcript format must allow future KEM/signature replacement without ambiguous negotiation.
5. **Add mathematical diversity to the research roadmap.** Evaluate standardized or seriously reviewed alternatives based on distinct assumptions; do not invent a custom KEM or select an unstandardized LWE construction merely because it is called unstructured.
6. **Prioritize the highest suitable security level** where product performance and interoperability permit, consistent with the CIRG recommendation.
7. **Separate key establishment from signatures.** Assess ML-KEM and ML-DSA independently; the new result's scope includes structured lattice foundations used by both.
8. **Maintain classical + PQ hybrid only as a transition profile**, with explicit documentation that the classical component is not post-quantum.

## Impact on current AKSI implementation

No implementation change is justified by this result alone. The prior integration decision remains: use established, named library profiles; do not hand-roll a combiner; do not enable PQ envelopes before lifecycle and interoperability gates pass.

The existing ml_kem768_p256 target remains an experimental hybrid profile, not a claim that the resulting system is future-proof. Its exact upstream combiner, API, test vectors, browser execution and independent review still require verification. The recent lattice result makes algorithm agility and explicit threat-model documentation more important; it does not validate the current incomplete integration.

## Primary sources

- Scott Aaronson, *Now It Can Be Told*, 30 Nov 2026: https://scottaaronson.blog/?p=10405
- CIRG, *Initial Assessment of Anthropic's Findings on Lattice Cryptography*, 30 Nov 2026: https://cirg.org/statements/1/
- Anthropic research artifacts and Lean formalization: https://github.com/anthropics/formal-math/tree/main/lattices
- AP report on Anthropic's public release: https://apnews.com/article/anthropic-encryption-cryptography-lattice-88c9148acb39fb23fc344f0f53cd1596
- WIRED context and expert assessment: https://www.wired.com/story/anthropic-lattice-post-quantum-encryption-research/
- NIST FIPS 203 (ML-KEM): https://csrc.nist.gov/pubs/fips/203/final
- NIST FIPS 204 (ML-DSA): https://csrc.nist.gov/pubs/fips/204/final

## Verification caveat

This note summarizes public sources and CIRG's initial assessment. It is not an independent reproduction of Anthropic's algorithms, quantum resource estimates, or Lean formalization. AKSI has not independently rebuilt the formal proof or benchmarked the attack. The exact algorithm, proof assumptions, and resource estimates should be reviewed directly from the primary artifacts before any protocol or standards decision.
