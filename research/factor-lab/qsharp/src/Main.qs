namespace AKSIQuantumProbe {
    operation PrepareBasisState(register : Qubit[], value : Int) : Unit {
        if value % 2 == 1 { X(register[0]); }
        if (value / 2 % 2 == 1) { X(register[1]); }
        if (value / 4 % 2 == 1) { X(register[2]); }
        if (value / 8 % 2 == 1) { X(register[3]); }
    }

    operation MeasureBasisState(register : Qubit[]) : Int {
        mutable value = 0;
        let r0 = M(register[0]);
        Reset(register[0]);
        if r0 == One { set value += 1; }
        let r1 = M(register[1]);
        Reset(register[1]);
        if r1 == One { set value += 2; }
        let r2 = M(register[2]);
        Reset(register[2]);
        if r2 == One { set value += 4; }
        let r3 = M(register[3]);
        Reset(register[3]);
        if r3 == One { set value += 8; }
        return value;
    }

    @EntryPoint()
    operation Main() : Result {
        // Check the forward map on every computational-basis state.
        for input in 0..15 {
            use register = Qubit[4];
            PrepareBasisState(register, input);
            MultiplyByTwoMod15(register);
            let actual = MeasureBasisState(register);
            mutable expected = (2 * input) % 15;
            if input == 15 { set expected = 15; }
            if actual != expected {
                fail $"Forward-map mismatch for input {input}: expected {expected}, got {actual}.";
            }
        }

        // Check the generated adjoint restores every basis state.
        for input in 0..15 {
            use register = Qubit[4];
            PrepareBasisState(register, input);
            MultiplyByTwoMod15(register);
            Adjoint MultiplyByTwoMod15(register);
            let actual = MeasureBasisState(register);
            if actual != input {
                fail $"Inverse mismatch for input {input}: expected {input}, got {actual}.";
            }
        }

        // Exhaustively check the generated controlled specialization:
        // control=0 must do nothing; control=1 must apply the permutation.
        for controlInput in 0..1 {
            for input in 0..15 {
                use control = Qubit();
                use register = Qubit[4];
                if controlInput == 1 { X(control); }
                PrepareBasisState(register, input);
                Controlled MultiplyByTwoMod15([control], register);

                let actualControl = M(control);
                Reset(control);
                if controlInput == 0 {
                    if actualControl != Zero {
                        fail "Controlled operation changed a zero control.";
                    }
                } else {
                    if actualControl != One {
                        fail "Controlled operation changed a one control.";
                    }
                }

                let actual = MeasureBasisState(register);
                mutable expected = input;
                if controlInput == 1 {
                    set expected = (2 * input) % 15;
                    if input == 15 { set expected = 15; }
                }
                if actual != expected {
                    fail $"Controlled-map mismatch for control {controlInput}, input {input}: expected {expected}, got {actual}.";
                }
            }
        }

        // Coherence sanity check: prepare |+> on control and a uniform
        // four-qubit work register. A basis permutation must preserve the
        // uniform work state; after Hadamards, all five qubits must be zero.
        use coherentControl = Qubit();
        use coherentRegister = Qubit[4];
        H(coherentControl);
        for index in 0..3 { H(coherentRegister[index]); }
        Controlled MultiplyByTwoMod15([coherentControl], coherentRegister);
        H(coherentControl);
        for index in 0..3 { H(coherentRegister[index]); }

        let coherentControlResult = M(coherentControl);
        Reset(coherentControl);
        if coherentControlResult != Zero {
            fail "Coherent control interference check did not return Zero.";
        }
        let coherentRegisterResult = MeasureBasisState(coherentRegister);
        if coherentRegisterResult != 0 {
            fail $"Coherent work-register interference check expected 0, got {coherentRegisterResult}.";
        }

        return Zero;
    }
}
