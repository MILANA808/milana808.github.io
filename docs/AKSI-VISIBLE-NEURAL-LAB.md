# AKSI Visible Neural Lab v0.1.0

A tiny, browser-local character language model implemented as a one-hidden-layer MLP. It trains on CPU without third-party libraries, downloaded weights, or remote AI APIs.

## Algorithm
- Context: last 2–6 characters, with a beginning-of-sequence padding token.
- Input: one-hot character IDs represented by indexed input weights.
- Hidden layer: tanh.
- Output: softmax over characters.
- Objective: next-character cross-entropy.
- Optimizer: stochastic gradient descent with explicit backpropagation.
- Seed controls initialization, shuffle order, train/test split, and sampling.
- Training examples come only from train lines; test lines are held out for evaluation.
- When source-group metadata is supplied, all entries sharing any source ID are assigned to one side; invalid or single-group metadata fails closed instead of silently falling back to random splitting.
- For the curated AKSI dataset, the report stores train/test entry IDs and source-isolation status so the split can be independently audited.
- The character vocabulary is fitted on training text only. Test targets outside that vocabulary are excluded from loss and accuracy and counted in the reported coverage.
- Epoch history is recomputed against the full training split after each epoch, rather than averaging losses produced by different intermediate weights during online updates.
- Imported models are checked for dimensions, vocabulary consistency, finite weights, and resource limits before use.

## Reproduce
1. Open `/neural-lab/`.
2. Keep the same corpus, seed, split, epochs, hidden size and context length.
3. Train. The UI shows epoch loss, train/test metrics, and parameter counts.
4. Export the JSON model to inspect/store learned weights.
5. Import the JSON to check model roundtrip and generate text.

Run tests with Node.js: `node scripts/test_aksi_visible_neural_lab.cjs`

## Limits
This is a small educational character MLP, not a transformer or competitive LLM. It does not understand facts, retrieve sources, or verify truth. Cross-entropy/perplexity measure character prediction, not intelligence. A small demonstration corpus is inadequate for general-purpose conversation. Browser memory and CPU limit model size. Export files contain learned weights and metadata; do not train on secrets or personal data. The current corpus contains 23 curated entries and only five held-out entries, so its metrics are a tiny diagnostic—not a reliable estimate of future performance. Source grouping prevents shared declared source IDs from crossing the split, but cannot detect undisclosed provenance overlap or semantic near-duplicates.

## AKSI archive + theorem corpus

The lab can load the curated JSON dataset at `datasets/aksi-archive-theorem-corpus-v1.json` using **«Загрузить архив AKSI + теоремы»**. The page shows each entry, its label, source links, caveats, and a SHA-256 digest before training. The dataset includes selected archive observations from 2025 and concise entries about Bayes' theorem, Shannon entropy, cross-entropy, SGD, universal approximation, no-free-lunch optimization, SHA-256, Ed25519, Merkle trees, data leakage, and reproducibility.

The word “selected” matters: this is not all mathematics or all AKSI history. Archive facts retain explicit caveats; for example, the 2025 Ed25519 public-key field was a placeholder. The corpus teaches textual patterns; the character MLP does not reason over the source metadata or verify theorem proofs. Check sources independently before relying on any entry.

Validate the dataset with `node scripts/test_aksi_archive_theorem_corpus.cjs`.
