// AKSI Hardware 0.1 — iterative unsigned Euclidean GCD reference core.
// Functional RTL baseline; not an area/timing-optimized implementation.
module aksi_gcd_core #(
    parameter int WIDTH = 16
) (
    input  logic                 clk,
    input  logic                 rst_n,
    input  logic                 start,
    input  logic [WIDTH-1:0]     a,
    input  logic [WIDTH-1:0]     b,
    output logic                 busy,
    output logic                 done,
    output logic [WIDTH-1:0]     gcd
);
    logic [WIDTH-1:0] x;
    logic [WIDTH-1:0] y;

    always_ff @(posedge clk or negedge rst_n) begin
        if (!rst_n) begin
            x    <= '0;
            y    <= '0;
            gcd  <= '0;
            busy <= 1'b0;
            done <= 1'b0;
        end else begin
            done <= 1'b0;
            if (start && !busy) begin
                x    <= a;
                y    <= b;
                busy <= 1'b1;
            end else if (busy) begin
                if (y == '0) begin
                    gcd  <= x;
                    busy <= 1'b0;
                    done <= 1'b1;
                end else begin
                    x <= y;
                    y <= x % y;
                end
            end
        end
    end
endmodule
