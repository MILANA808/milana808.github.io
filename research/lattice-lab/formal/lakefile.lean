import Lake
open Lake DSL

package AksiLatticeFormal

require mathlib from git "https://github.com/leanprover-community/mathlib4" @ "v4.34.1"

@[default_target]
lean_lib AksiLatticeFormal

lean_exe aksiCertificateFixtures where
  root := `AksiLatticeFormal.CertificateFixtureMain
