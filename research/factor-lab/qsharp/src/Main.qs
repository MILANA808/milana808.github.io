namespace AKSIQuantumProbe {
    open Std.StatePreparation;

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

    // Prepare the exact eigenstate |psi_-> = (|1>-|2>+|4>-|8>)/2.
    // U|x> = |2x mod 15> cycles 1->2->4->8->1, hence U|psi_->=-|psi_->.
    // PreparePureStateD uses big-endian indexing; reverse bit positions
    // relative to this project's little-endian arithmetic register.
    operation PrepareMinusOneEigenstate(register : Qubit[]) : Unit {
        let amplitudes = [
            0.0, -1.0, 1.0, 0.0,
            -1.0, 0.0, 0.0, 0.0,
            1.0, 0.0, 0.0, 0.0,
            0.0, 0.0, 0.0, 0.0
        ];
        PreparePureStateD(amplitudes, register);
    }

    // Correct two-qubit inverse QFT for a little-endian counting register.
    // Reverse the forward QFT order: swap, H on q1, controlled R1(-pi/2),
    // then H on q0.
    operation ApplyInverseQFT2(counting : Qubit[]) : Unit {
        H(counting[1]);
        Controlled R1([counting[1]], (-1.5707963267948966, counting[0]));
        H(counting[0]);
        SWAP(counting[0], counting[1]);
    }

    operation MeasureCountingRegister(counting : Qubit[]) : Int {
        let low = M(counting[0]);
        Reset(counting[0]);
        let high = M(counting[1]);
        Reset(counting[1]);
        mutable result = 0;
        if low == One { set result += 1; }
        if high == One { set result += 2; }
        return result;
    }

    operation PhaseEstimationSample() : Int {
        use counting = Qubit[2];
        use work = Qubit[4];

        X(work[0]); // |1>
        H(counting[0]);
        H(counting[1]);

        ControlledMultiplyPowerTwoMod15(0, counting[0], work); // U^1
        ControlledMultiplyPowerTwoMod15(1, counting[1], work); // U^2
        ApplyInverseQFT2(counting);

        let result = MeasureCountingRegister(counting);
        for index in 0..3 {
            let _ = M(work[index]);
            Reset(work[index]);
        }
        return result;
    }

    // Deterministic phase-kickback test: the work register is a known
    // eigenstate with eigenvalue -1, so its phase is exactly 1/2.
    // With two counting qubits, QPE must return binary 10 = integer 2.
    operation KnownEigenphaseHalfSample() : Int {
        use counting = Qubit[2];
        use work = Qubit[4];

        PrepareMinusOneEigenstate(work);
        H(counting[0]);
        H(counting[1]);

        ControlledMultiplyPowerTwoMod15(0, counting[0], work); // eigenvalue -1
        ControlledMultiplyPowerTwoMod15(1, counting[1], work); // eigenvalue +1
        ApplyInverseQFT2(counting);

        let result = MeasureCountingRegister(counting);
        for index in 0..3 {
            let _ = M(work[index]);
            Reset(work[index]);
        }
        return result;
    }

    @EntryPoint()
    operation Main() : Result {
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

        for controlInput in 0..1 {
            for input in 0..15 {
                use control = Qubit();
                use register = Qubit[4];
                if controlInput == 1 { X(control); }
                PrepareBasisState(register, input);
                Controlled MultiplyByTwoMod15([control], register);

                let actualControl = M(control);
                Reset(control);
                if controlInput == 0 and actualControl != Zero {
                    fail "Controlled operation changed a zero control.";
                }
                if controlInput == 1 and actualControl != One {
                    fail "Controlled operation changed a one control.";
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

        for powerIndex in 0..2 {
            for controlInput in 0..1 {
                for input in 0..15 {
                    use control = Qubit();
                    use register = Qubit[4];
                    if controlInput == 1 { X(control); }
                    PrepareBasisState(register, input);
                    ControlledMultiplyPowerTwoMod15(powerIndex, control, register);

                    let actualControl = M(control);
                    Reset(control);
                    if controlInput == 0 and actualControl != Zero {
                        fail "Controlled power changed a zero control.";
                    }
                    if controlInput == 1 and actualControl != One {
                        fail "Controlled power changed a one control.";
                    }

                    mutable multiplier = 2;
                    if powerIndex == 1 { set multiplier = 4; }
                    if powerIndex == 2 { set multiplier = 1; }
                    mutable expected = input;
                    if controlInput == 1 {
                        set expected = (multiplier * input) % 15;
                        if input == 15 { set expected = 15; }
                    }
                    let actual = MeasureBasisState(register);
                    if actual != expected {
                        fail $"Controlled power mismatch: k={powerIndex}, control={controlInput}, input={input}, expected={expected}, got={actual}.";
                    }
                }
            }
        }

        // Targeted coherence sanity check for the controlled permutation.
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

        // Verify state preparation and phase kickback repeatedly. Each shot
        // must return phase 1/2, i.e. counting-register integer 2.
        for shot in 0..15 {
            let phase = KnownEigenphaseHalfSample();
            if phase != 2 {
                fail $"Known eigenphase test expected 2, got {phase}.";
            }
        }

        return Zero;
    }
}
