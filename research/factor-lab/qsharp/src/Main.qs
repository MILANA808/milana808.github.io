namespace AKSIQuantumProbe {
    // Q# project entry point. This is a hardware-independent smoke test,
    // not modular exponentiation, order finding, or Shor's factoring algorithm.
    @EntryPoint()
    operation Main() : Result {
        use q = Qubit();
        H(q);
        let result = M(q);
        Reset(q);
        return result;
    }
}
