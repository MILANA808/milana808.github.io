namespace AKSIQuantumProbe {
    // Exact basis-state permutation x -> 2x mod 15 for x=0..14;
    // state 15 is fixed so the map is a permutation on all 16 states.
    // Qubit register is little-endian: register[0] is the least-significant bit.
    operation MultiplyByTwoMod15(register : Qubit[]) : Unit is Adj + Ctl {
        X(register[1]);
        X(register[2]);
        X(register[3]);
        Controlled X([register[1], register[2], register[3]], register[0]);
        X(register[3]);
        X(register[2]);
        X(register[1]);
        X(register[0]);
        X(register[2]);
        X(register[3]);
        Controlled X([register[0], register[2], register[3]], register[1]);
        X(register[3]);
        X(register[2]);
        X(register[0]);
        X(register[1]);
        X(register[2]);
        X(register[3]);
        Controlled X([register[1], register[2], register[3]], register[0]);
        X(register[3]);
        X(register[2]);
        X(register[1]);
        X(register[1]);
        X(register[2]);
        X(register[3]);
        Controlled X([register[1], register[2], register[3]], register[0]);
        X(register[3]);
        X(register[2]);
        X(register[1]);
        X(register[0]);
        X(register[1]);
        X(register[3]);
        Controlled X([register[0], register[1], register[3]], register[2]);
        X(register[3]);
        X(register[1]);
        X(register[0]);
        X(register[1]);
        X(register[2]);
        X(register[3]);
        Controlled X([register[1], register[2], register[3]], register[0]);
        X(register[3]);
        X(register[2]);
        X(register[1]);
        X(register[1]);
        X(register[2]);
        X(register[3]);
        Controlled X([register[1], register[2], register[3]], register[0]);
        X(register[3]);
        X(register[2]);
        X(register[1]);
        X(register[0]);
        X(register[1]);
        X(register[2]);
        Controlled X([register[0], register[1], register[2]], register[3]);
        X(register[2]);
        X(register[1]);
        X(register[0]);
        X(register[1]);
        X(register[2]);
        X(register[3]);
        Controlled X([register[1], register[2], register[3]], register[0]);
        X(register[3]);
        X(register[2]);
        X(register[1]);
        X(register[2]);
        X(register[3]);
        Controlled X([register[1], register[2], register[3]], register[0]);
        X(register[3]);
        X(register[2]);
        X(register[0]);
        X(register[3]);
        Controlled X([register[0], register[1], register[3]], register[2]);
        X(register[3]);
        X(register[0]);
        X(register[2]);
        X(register[3]);
        Controlled X([register[1], register[2], register[3]], register[0]);
        X(register[3]);
        X(register[2]);
        X(register[2]);
        X(register[3]);
        Controlled X([register[1], register[2], register[3]], register[0]);
        X(register[3]);
        X(register[2]);
        X(register[0]);
        X(register[2]);
        X(register[3]);
        Controlled X([register[0], register[2], register[3]], register[1]);
        X(register[3]);
        X(register[2]);
        X(register[0]);
        X(register[0]);
        X(register[1]);
        X(register[3]);
        Controlled X([register[0], register[1], register[3]], register[2]);
        X(register[3]);
        X(register[1]);
        X(register[0]);
        X(register[0]);
        X(register[1]);
        Controlled X([register[0], register[1], register[2]], register[3]);
        X(register[1]);
        X(register[0]);
        X(register[0]);
        X(register[1]);
        X(register[3]);
        Controlled X([register[0], register[1], register[3]], register[2]);
        X(register[3]);
        X(register[1]);
        X(register[0]);
        X(register[0]);
        X(register[2]);
        X(register[3]);
        Controlled X([register[0], register[2], register[3]], register[1]);
        X(register[3]);
        X(register[2]);
        X(register[0]);
        X(register[2]);
        X(register[3]);
        Controlled X([register[1], register[2], register[3]], register[0]);
        X(register[3]);
        X(register[2]);
        X(register[2]);
        X(register[3]);
        Controlled X([register[0], register[2], register[3]], register[1]);
        X(register[3]);
        X(register[2]);
        X(register[1]);
        X(register[2]);
        Controlled X([register[0], register[1], register[2]], register[3]);
        X(register[2]);
        X(register[1]);
        X(register[2]);
        X(register[3]);
        Controlled X([register[0], register[2], register[3]], register[1]);
        X(register[3]);
        X(register[2]);
        X(register[1]);
        X(register[3]);
        Controlled X([register[1], register[2], register[3]], register[0]);
        X(register[3]);
        X(register[1]);
        X(register[0]);
        X(register[3]);
        Controlled X([register[0], register[2], register[3]], register[1]);
        X(register[3]);
        X(register[0]);
        X(register[0]);
        X(register[3]);
        Controlled X([register[0], register[1], register[3]], register[2]);
        X(register[3]);
        X(register[0]);
        X(register[0]);
        X(register[2]);
        Controlled X([register[0], register[1], register[2]], register[3]);
        X(register[2]);
        X(register[0]);
        X(register[0]);
        X(register[3]);
        Controlled X([register[0], register[1], register[3]], register[2]);
        X(register[3]);
        X(register[0]);
        X(register[0]);
        X(register[3]);
        Controlled X([register[0], register[2], register[3]], register[1]);
        X(register[3]);
        X(register[0]);
        X(register[1]);
        X(register[3]);
        Controlled X([register[1], register[2], register[3]], register[0]);
        X(register[3]);
        X(register[1]);
        X(register[3]);
        Controlled X([register[1], register[2], register[3]], register[0]);
        X(register[3]);
        X(register[0]);
        Controlled X([register[0], register[1], register[2]], register[3]);
        X(register[0]);
        X(register[3]);
        Controlled X([register[1], register[2], register[3]], register[0]);
        X(register[3]);
        X(register[3]);
        Controlled X([register[0], register[2], register[3]], register[1]);
        X(register[3]);
        X(register[1]);
        Controlled X([register[0], register[1], register[2]], register[3]);
        X(register[1]);
        X(register[3]);
        Controlled X([register[0], register[2], register[3]], register[1]);
        X(register[3]);
        X(register[3]);
        Controlled X([register[0], register[1], register[3]], register[2]);
        X(register[3]);
        X(register[2]);
        Controlled X([register[0], register[1], register[2]], register[3]);
        X(register[2]);
        X(register[3]);
        Controlled X([register[0], register[1], register[3]], register[2]);
        X(register[3]);
    }
    // Apply controlled U^(2^powerIndex), where U|x> = |2x mod 15>.
    // For N=15 and a=2, U has order 4: powers 1 and 2 are nontrivial,
    // while U^4 is identity. The control is shared across repeated U calls.
    operation ControlledMultiplyPowerTwoMod15(
        powerIndex : Int,
        control : Qubit,
        register : Qubit[]
    ) : Unit {
        if powerIndex == 0 {
            Controlled MultiplyByTwoMod15([control], register);
        } elif powerIndex == 1 {
            Controlled MultiplyByTwoMod15([control], register);
            Controlled MultiplyByTwoMod15([control], register);
        } elif powerIndex == 2 {
            // U^4 = identity for a=2 modulo 15.
        } else {
            fail $"Unsupported power index {powerIndex}; expected 0, 1, or 2.";
        }
    }

}
