import AKSI.DPCertificate.JsonBoundary

namespace AKSI.DPCertificate.JsonBoundaryTests

open AKSI.DPCertificate.JsonBoundary

/-- Shared valid and invalid fixtures consumed by both regression suites. -/
private def validCanonicalJson : String :=
  include_str "fixtures/knapsack-v0-valid.json"

private def emptyInstanceJson : String :=
  include_str "fixtures/knapsack-v0-empty.json"

private def overweightItemJson : String :=
  include_str "fixtures/knapsack-v0-overweight.json"

private def duplicateKeyJson : String :=
  include_str "fixtures/knapsack-v0-duplicate-key.payload"

private def unknownFieldJson : String :=
  include_str "fixtures/knapsack-v0-unknown-field.payload"

private def booleanCapacityJson : String :=
  include_str "fixtures/knapsack-v0-boolean-capacity.payload"

private def leadingSpaceJson : String :=
  include_str "fixtures/knapsack-v0-leading-space.payload"

private def tooManyIndicesJson : String :=
  include_str "fixtures/knapsack-v0-too-many-indices.payload"

example : acceptsV0Json validCanonicalJson = true := by
  native_decide

example : acceptsV0Json emptyInstanceJson = true := by
  native_decide

example : acceptsV0Json overweightItemJson = true := by
  native_decide

example : acceptsV0Json duplicateKeyJson = false := by
  native_decide

example : acceptsV0Json unknownFieldJson = false := by
  native_decide

example : acceptsV0Json booleanCapacityJson = false := by
  native_decide

example : acceptsV0Json leadingSpaceJson = false := by
  native_decide

example : acceptsV0Json tooManyIndicesJson = false := by
  native_decide

/-- Deterministic corpus shared byte-for-byte with the Python regression suite. -/
private def differentialAcceptedCorpus : List String :=
  (include_str "fixtures/differential-accepted.jsonl").splitOn "\n" |>.filter (· != "")

private def differentialRejectedCorpus : List String :=
  (include_str "fixtures/differential-rejected.jsonl").splitOn "\n" |>.filter (· != "")

example : differentialAcceptedCorpus.length = 40 := by native_decide
example : differentialRejectedCorpus.length = 43 := by native_decide
example : differentialAcceptedCorpus.all acceptsV0Json = true := by native_decide
example : differentialRejectedCorpus.all (fun payload => !acceptsV0Json payload) = true := by
  native_decide

end AKSI.DPCertificate.JsonBoundaryTests
