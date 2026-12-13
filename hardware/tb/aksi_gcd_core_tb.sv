`timescale 1ns/1ps

module aksi_gcd_core_tb;
    localparam int WIDTH = 16;
    logic clk = 1'b0;
    logic rst_n = 1'b0;
    logic start = 1'b0;
    logic [WIDTH-1:0] a = '0;
    logic [WIDTH-1:0] b = '0;
    logic busy;
    logic done;
    logic [WIDTH-1:0] gcd;
    int checks = 0;

    always #5 clk = ~clk;

    aksi_gcd_core #(.WIDTH(WIDTH)) dut (
        .clk(clk), .rst_n(rst_n), .start(start),
        .a(a), .b(b), .busy(busy), .done(done), .gcd(gcd)
    );

    function automatic logic [WIDTH-1:0] reference_gcd(
        input logic [WIDTH-1:0] lhs,
        input logic [WIDTH-1:0] rhs
    );
        int unsigned u, v, t;
        begin
            u = lhs;
            v = rhs;
            while (v != 0) begin
                t = u % v;
                u = v;
                v = t;
            end
            reference_gcd = u[WIDTH-1:0];
        end
    endfunction

    task automatic check_case(
        input logic [WIDTH-1:0] lhs,
        input logic [WIDTH-1:0] rhs
    );
        logic [WIDTH-1:0] expected;
        int cycles;
        begin
            expected = reference_gcd(lhs, rhs);
            @(negedge clk);
            a = lhs;
            b = rhs;
            start = 1'b1;
            @(negedge clk);
            start = 1'b0;
            cycles = 0;
            while (!done && cycles < 1000) begin
                @(posedge clk);
                #1;
                cycles = cycles + 1;
            end
            if (!done)
                $fatal(1, "TIMEOUT a=%0d b=%0d", lhs, rhs);
            if (gcd !== expected)
                $fatal(1, "MISMATCH a=%0d b=%0d expected=%0d got=%0d",
                       lhs, rhs, expected, gcd);
            if (busy !== 1'b0)
                $fatal(1, "BUSY remained high after done");
            checks = checks + 1;
        end
    endtask

    int i, j;
    initial begin
        repeat (2) @(negedge clk);
        rst_n = 1'b1;
        check_case(0, 0);
        check_case(0, 23);
        check_case(42, 0);
        check_case(48, 18);
        check_case(65535, 1);
        check_case(46368, 28657);
        check_case(65535, 65535);
        for (i = 0; i <= 31; i = i + 1)
            for (j = 0; j <= 31; j = j + 1)
                check_case(i, j);
        $display("PASS: %0d GCD cases", checks);
        $finish;
    end
endmodule
