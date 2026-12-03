import Init

namespace AKSI.Ed25519

/-- RFC 8032 Ed25519 verification transcript: encoded R || encoded A || message. -/
def signatureTranscript (r a message : List UInt8) : List UInt8 :=
  r ++ a ++ message

/--
The Ed25519 verification hash input contains the 64-byte encoded R,
the 32-byte encoded public key A, and the complete message, in that order.
This theorem checks the transcript's byte length and does not model SHA-512.
-/
theorem signatureTranscript_length
    (r a message : List UInt8)
    (hr : r.length = 64)
    (ha : a.length = 32) :
    (signatureTranscript r a message).length = 96 + message.length := by
  simp [signatureTranscript, hr, ha, Nat.add_assoc]

end AKSI.Ed25519
