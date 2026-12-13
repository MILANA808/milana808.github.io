import AKSI.DPCertificate.JsonBoundary

namespace AKSI.DPCertificate.JsonBoundaryTests

open AKSI.DPCertificate.JsonBoundary

/-- Shared fixtures consumed by both Lean and Python regression suites. -/
private def validCanonicalJson : String :=
  include_str "fixtures/knapsack-v0-valid.json"

private def emptyInstanceJson : String :=
  include_str "fixtures/knapsack-v0-empty.json"

private def overweightItemJson : String :=
  include_str "fixtures/knapsack-v0-overweight.json"

private def duplicateKeyJson : String :=
  "{\"table\":[[0,0,4,5,5,9],[0,0,0,5,5,5],[0,0,0,0,0,0]],\"selected_indices\":[0,1],\"schema\":\"aksi.knapsack.dp-certificate.v0\",\"schema\":\"aksi.knapsack.dp-certificate.v0\",\"instance\":{\"weights\":[2,3],\"values\":[4,5],\"capacity\":5},\"claimed_value\":9}"

private def unknownFieldJson : String :=
  "{\"table\":[[0,0,4,5,5,9],[0,0,0,5,5,5],[0,0,0,0,0,0]],\"selected_indices\":[0,1],\"schema\":\"aksi.knapsack.dp-certificate.v0\",\"instance\":{\"weights\":[2,3],\"values\":[4,5],\"capacity\":5},\"extra\":0,\"claimed_value\":9}"

private def booleanCapacityJson : String :=
  "{\"table\":[[0,0,4,5,5,9],[0,0,0,5,5,5],[0,0,0,0,0,0]],\"selected_indices\":[0,1],\"schema\":\"aksi.knapsack.dp-certificate.v0\",\"instance\":{\"weights\":[2,3],\"values\":[4,5],\"capacity\":true},\"claimed_value\":9}"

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

example : acceptsV0Json (" " ++ validCanonicalJson) = false := by
  native_decide

end AKSI.DPCertificate.JsonBoundaryTests
