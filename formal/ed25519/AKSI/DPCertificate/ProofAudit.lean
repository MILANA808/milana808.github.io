import AKSI.DPCertificate.JsonBoundary
import AKSI.DPCertificate.FullCertificate

/-!
Axiom-dependency audit targets for the JSON boundary and full certificate.
The CI log records Lean's transitive axiom report for each declaration.
-/

#print axioms AKSI.DPCertificate.decodedV0Certificate_to_verifiedCertificate
#print axioms AKSI.DPCertificate.JsonBoundary.acceptsV0Input_sound
#print axioms AKSI.DPCertificate.JsonBoundary.acceptsV0Witness_sound
#print axioms AKSI.DPCertificate.JsonBoundary.acceptsTypedV0Certificate_sound
#print axioms AKSI.DPCertificate.JsonBoundary.acceptsV0Json_sound
