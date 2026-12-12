import AKSI.DPCertificate.JsonBoundary

namespace AKSI.DPCertificate.JsonBoundaryTests

private def validCanonicalJson : String :=
  "{\"claimed_value\":9,\"instance\":{\"capacity\":5,\"values\":[4,5],\"weights\":[2,3]},\"schema\":\"aksi.knapsack.dp-certificate.v0\",\"selected_indices\":[0,1],\"table\":[[0,0,4,5,5,9],[0,0,0,5,5,5],[0,0,0,0,0,0]]}"

private def duplicateKeyJson : String :=
  "{\"claimed_value\":9,\"instance\":{\"capacity\":5,\"values\":[4,5],\"weights\":[2,3]},\"schema\":\"aksi.knapsack.dp-certificate.v0\",\"schema\":\"aksi.knapsack.dp-certificate.v0\",\"selected_indices\":[0,1],\"table\":[[0,0,4,5,5,9],[0,0,0,5,5,5],[0,0,0,0,0,0]]}"

private def unknownFieldJson : String :=
  "{\"claimed_value\":9,\"extra\":0,\"instance\":{\"capacity\":5,\"values\":[4,5],\"weights\":[2,3]},\"schema\":\"aksi.knapsack.dp-certificate.v0\",\"selected_indices\":[0,1],\"table\":[[0,0,4,5,5,9],[0,0,0,5,5,5],[0,0,0,0,0,0]]}"

private def booleanCapacityJson : String :=
  "{\"claimed_value\":9,\"instance\":{\"capacity\":true,\"values\":[4,5],\"weights\":[2,3]},\"schema\":\"aksi.knapsack.dp-certificate.v0\",\"selected_indices\":[0,1],\"table\":[[0,0,4,5,5,9],[0,0,0,5,5,5],[0,0,0,0,0,0]]}"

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
