import AKSI.DPCertificate.JsonBoundary

namespace AKSI.DPCertificate.JsonBoundaryTests

open AKSI.DPCertificate.JsonBoundary

private def validCanonicalJson : String :=
  "{\"table\":[[0,0,4,5,5,9],[0,0,0,5,5,5],[0,0,0,0,0,0]],\"selected_indices\":[0,1],\"schema\":\"aksi.knapsack.dp-certificate.v0\",\"instance\":{\"weights\":[2,3],\"values\":[4,5],\"capacity\":5},\"claimed_value\":9}"

private def duplicateKeyJson : String :=
  "{\"table\":[[0,0,4,5,5,9],[0,0,0,5,5,5],[0,0,0,0,0,0]],\"selected_indices\":[0,1],\"schema\":\"aksi.knapsack.dp-certificate.v0\",\"schema\":\"aksi.knapsack.dp-certificate.v0\",\"instance\":{\"weights\":[2,3],\"values\":[4,5],\"capacity\":5},\"claimed_value\":9}"

private def unknownFieldJson : String :=
  "{\"table\":[[0,0,4,5,5,9],[0,0,0,5,5,5],[0,0,0,0,0,0]],\"selected_indices\":[0,1],\"schema\":\"aksi.knapsack.dp-certificate.v0\",\"instance\":{\"weights\":[2,3],\"values\":[4,5],\"capacity\":5},\"extra\":0,\"claimed_value\":9}"

private def booleanCapacityJson : String :=
  "{\"table\":[[0,0,4,5,5,9],[0,0,0,5,5,5],[0,0,0,0,0,0]],\"selected_indices\":[0,1],\"schema\":\"aksi.knapsack.dp-certificate.v0\",\"instance\":{\"weights\":[2,3],\"values\":[4,5],\"capacity\":true},\"claimed_value\":9}"

example : acceptsV0Json validCanonicalJson = true := by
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
