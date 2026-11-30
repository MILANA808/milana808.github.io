from pathlib import Path

from qdk import qsharp


PROJECT_ROOT = Path(__file__).resolve().parent


def main() -> None:
    qsharp.init(project_root=str(PROJECT_ROOT))
    result = qsharp.eval("AKSIQuantumProbe.Main()")

    # Main returns Zero only after all forward-map and adjoint checks pass.
    assert result == qsharp.Result.Zero, (
        f"Unexpected Q# validation result: {result!r}"
    )
    print(
        "Q# reversible modular-multiplication checks passed: "
        "all 16 basis states forward and all 16 adjoint round-trips."
    )


if __name__ == "__main__":
    main()
