# AKSI Hardware 0.1

First hardware-description-language experiment for AKSI.

## Scope

`aksi_gcd_core` is a parameterized unsigned iterative Euclidean GCD reference core. It accepts operands when `start` is high while `busy` is low, then raises a one-cycle `done` pulse and publishes the result on `gcd`.

This is a functional RTL baseline for reproducible simulation. It is not an optimized arithmetic unit, fabricated chip, FPGA bitstream, or evidence of performance, area, or power advantage. The modulo operator may infer expensive division logic in synthesis; optimization is a separate measured task.

## Interface

- `clk`: rising-edge clock.
- `rst_n`: active-low asynchronous reset.
- `start`: request accepted only when `busy` is low.
- `a`, `b`: unsigned operands.
- `busy`: operation in progress.
- `done`: one-cycle completion pulse.
- `gcd`: greatest common divisor; this implementation defines gcd(0,0) as 0.

## Reproduce

With Icarus Verilog installed:

```sh
iverilog -g2012 -s aksi_gcd_core_tb -o /tmp/aksi-gcd.vvp hardware/rtl/aksi_gcd_core.sv hardware/tb/aksi_gcd_core_tb.sv
vvp /tmp/aksi-gcd.vvp
```

The testbench compares the RTL result against a separate reference function. It covers directed edge cases and every operand pair in [0,31] x [0,31].

## Next verification gates

1. Run simulation in CI on the exact branch head.
2. Add protocol tests for reset, ignored start while busy, result stability, and parameter widths.
3. Broaden randomized differential testing.
4. Synthesize for a named FPGA target and record resource/timing reports before making efficiency claims.
