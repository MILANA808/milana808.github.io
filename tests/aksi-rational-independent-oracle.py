#!/usr/bin/env python3
"""Independent stdlib oracle for AKSI rational arithmetic regression vectors.
Uses Python's AST parser and fractions.Fraction; never evaluates source code.
"""
import ast
import json
import sys
from fractions import Fraction
from operator import add, sub, mul, truediv

BINARY = {ast.Add: add, ast.Sub: sub, ast.Mult: mul, ast.Div: truediv}

def evaluate(node):
    if isinstance(node, ast.Constant) and type(node.value) in (int, float):
        return Fraction(str(node.value))
    if isinstance(node, ast.UnaryOp) and isinstance(node.op, (ast.UAdd, ast.USub)):
        value = evaluate(node.operand)
        return value if isinstance(node.op, ast.UAdd) else -value
    if isinstance(node, ast.BinOp):
        left, right = evaluate(node.left), evaluate(node.right)
        if type(node.op) in BINARY:
            return BINARY[type(node.op)](left, right)
        if isinstance(node.op, (ast.Pow, ast.BitXor)) and right.denominator == 1 and abs(right.numerator) <= 256:
            return left ** right.numerator
    raise ValueError("unsupported syntax in oracle input")

def canonical(value):
    return str(value.numerator) if value.denominator == 1 else f"{value.numerator}/{value.denominator}"

def main():
    cases = json.load(sys.stdin)
    if not isinstance(cases, list) or not cases:
        raise SystemExit("expected non-empty JSON list")
    for case in cases:
        # AKSI's grammar uses ^ for right-associative exponentiation.
        # Translate only that operator to Python's ** before parsing so
        # multiplication/unary precedence matches the AKSI grammar.
        source = re.sub(r"\\^", "**", case["expression"])
        expected = canonical(evaluate(ast.parse(source, mode="eval").body))
        if expected != case["aksi"]:
            raise SystemExit(f"oracle mismatch for {case['expression']!r}: AKSI={case['aksi']}, Python={expected}")
    print(f"Independent Python Fraction oracle: {len(cases)} vectors passed")

if __name__ == "__main__":
    main()
