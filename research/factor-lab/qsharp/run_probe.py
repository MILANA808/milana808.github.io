from pathlib import Path

from qdk import qsharp


PROJECT_ROOT = Path(__file__).resolve().parent


def main() -> None:
    qsharp.init(project_root=str(PROJECT_ROOT))
    result = qsharp.eval("AKSIQuantumProbe.Main()")

    # The Hadamard measurement is probabilistic. Either computational-basis
    # outcome is valid; the purpose of this runner is compilation + simulation.
    assert result in (qsharp.Result.Zero, qsharp.Result.One), (
        f"Unexpected Q# measurement result: {result!r}"
    )
    print(f"Q# simulator smoke test passed; measured {result}.")


if __name__ == "__main__":
    main()
