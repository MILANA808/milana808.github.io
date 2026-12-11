namespace AKSIQuantumProbe {
    // Minimal Q# runtime smoke test.
    // This demonstrates a quantum operation; it does NOT factor integers
    // and is not an implementation of Shor's algorithm.

    @EntryPoint()
    operation SampleHadamard() : Result {
        use q = Qubit();
        H(q);
        let result = M(q);
        Reset(q);
        return result;
    }
}
