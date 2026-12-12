import AKSI.DPCertificate.JsonBoundary
import AKSI.DPCertificate.FullCertificate
import AKSI.DPCertificate.Knapsack

/-!
Axiom-dependency audit targets for the principal AKSI DP certificate theorems.
The CI log records Lean's transitive axiom report for each declaration.
-/

#print axioms AKSI.DPCertificate.dp_is_exact_optimum
#print axioms AKSI.DPCertificate.verified_certificate_is_optimal
#print axioms AKSI.DPCertificate.decodedV0Certificate_to_verifiedCertificate
#print axioms AKSI.DPCertificate.JsonBoundary.acceptsV0Input_sound
#print axioms AKSI.DPCertificate.JsonBoundary.acceptsV0Witness_sound
#print axioms AKSI.DPCertificate.JsonBoundary.acceptsTypedV0Certificate_sound
#print axioms AKSI.DPCertificate.JsonBoundary.acceptsV0Json_sound
