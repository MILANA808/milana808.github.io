/*
 * Independent Green28 verifier using FLINT's C qqbar implementation.
 *
 * This program does not import SageMath or reuse its algebraic-number objects.
 * FLINT factors each integer target over QQ, isolates exact algebraic roots,
 * pairs conjugates into real quadratics, and decides coefficient signs in
 * QQbar exactly. Rational-factor groupings avoid unnecessary composita.
 *
 * Input: one support per line: COUNT EXPONENT_1 ... EXPONENT_COUNT
 * Output: one line per support:
 *        REAL_FACTOR_COUNT UNORDERED_PARTITIONS NONNEGATIVE_PAIRS COUNTEREXAMPLES
 */
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

#include <flint/flint.h>
#include <flint/fmpz.h>
#include <flint/fmpz_poly.h>
#include <flint/fmpz_poly_factor.h>
#include <flint/qqbar.h>

#define MAX_DEGREE 8
#define MAX_COEFFS (MAX_DEGREE + 1)
#define MAX_FACTORS MAX_DEGREE

typedef struct {
    slong degree;
    qqbar_struct coeffs[3]; /* low-to-high, monic */
} real_factor_t;

typedef struct {
    ulong mask;
    fmpz_poly_struct polynomial;
} rational_group_t;

static void init_factor(real_factor_t *factor)
{
    slong i;
    factor->degree = 0;
    for (i = 0; i < 3; i++)
        qqbar_init(factor->coeffs + i);
}

static void clear_factor(real_factor_t *factor)
{
    slong i;
    for (i = 0; i < 3; i++)
        qqbar_clear(factor->coeffs + i);
}

static void init_coefficients(qqbar_struct *coeffs, slong count)
{
    slong i;
    for (i = 0; i < count; i++)
        qqbar_init(coeffs + i);
}

static void clear_coefficients(qqbar_struct *coeffs, slong count)
{
    slong i;
    for (i = 0; i < count; i++)
        qqbar_clear(coeffs + i);
}

static void multiply_algebraic_polynomials(
    qqbar_struct *out,
    const qqbar_struct *left, slong left_degree,
    const qqbar_struct *right, slong right_degree)
{
    slong i, j;
    qqbar_t product;

    for (i = 0; i < MAX_COEFFS; i++)
        qqbar_set_si(out + i, 0);

    qqbar_init(product);
    for (i = 0; i <= left_degree; i++) {
        for (j = 0; j <= right_degree; j++) {
            qqbar_mul(product, left + i, right + j);
            qqbar_add(out + i + j, out + i + j, product);
        }
    }
    qqbar_clear(product);
}

static void algebraic_product_for_mask(
    qqbar_struct *out, slong *out_degree,
    const real_factor_t *factors, slong factor_count, ulong mask)
{
    qqbar_struct first[MAX_COEFFS], second[MAX_COEFFS];
    qqbar_struct *current = first, *next = second, *swap;
    slong i, degree = 0;

    init_coefficients(first, MAX_COEFFS);
    init_coefficients(second, MAX_COEFFS);
    qqbar_set_si(current, 1);

    for (i = 0; i < factor_count; i++) {
        if (mask & (1UL << i)) {
            multiply_algebraic_polynomials(
                next, current, degree,
                factors[i].coeffs, factors[i].degree);
            degree += factors[i].degree;
            swap = current;
            current = next;
            next = swap;
        }
    }

    for (i = 0; i < MAX_COEFFS; i++)
        qqbar_set(out + i, current + i);
    *out_degree = degree;

    clear_coefficients(first, MAX_COEFFS);
    clear_coefficients(second, MAX_COEFFS);
}

static int algebraic_coefficients_are_nonnegative(
    const qqbar_struct *coeffs, slong degree)
{
    slong i;
    for (i = 0; i <= degree; i++) {
        if (!qqbar_is_real(coeffs + i) || qqbar_sgn_re(coeffs + i) < 0)
            return 0;
    }
    return 1;
}

static int algebraic_coefficients_are_binary(
    const qqbar_struct *coeffs, slong degree)
{
    slong i;
    for (i = 0; i <= degree; i++) {
        if (!qqbar_is_zero(coeffs + i) && !qqbar_is_one(coeffs + i))
            return 0;
    }
    return 1;
}

static int rational_product_for_mask(
    fmpz_poly_t out, const rational_group_t *groups,
    slong group_count, ulong mask)
{
    fmpz_poly_t temporary;
    ulong covered = 0;
    slong i;

    fmpz_poly_one(out);
    fmpz_poly_init(temporary);

    for (i = 0; i < group_count; i++) {
        ulong selected = mask & groups[i].mask;
        if (selected != 0 && selected != groups[i].mask) {
            fmpz_poly_clear(temporary);
            return 0;
        }
        if (selected == groups[i].mask) {
            fmpz_poly_mul(temporary, out, &groups[i].polynomial);
            fmpz_poly_swap(out, temporary);
            covered |= groups[i].mask;
        }
    }

    fmpz_poly_clear(temporary);
    return covered == mask;
}

static int rational_coefficients_are_nonnegative(const fmpz_poly_t poly)
{
    fmpz_t coefficient;
    slong i, degree = fmpz_poly_degree(poly);
    int result = 1;

    fmpz_init(coefficient);
    for (i = 0; i <= degree; i++) {
        fmpz_poly_get_coeff_fmpz(coefficient, poly, i);
        if (fmpz_sgn(coefficient) < 0) {
            result = 0;
            break;
        }
    }
    fmpz_clear(coefficient);
    return result;
}

static int rational_coefficients_are_binary(const fmpz_poly_t poly)
{
    fmpz_t coefficient;
    slong i, degree = fmpz_poly_degree(poly);
    int result = 1;

    fmpz_init(coefficient);
    for (i = 0; i <= degree; i++) {
        fmpz_poly_get_coeff_fmpz(coefficient, poly, i);
        if (!fmpz_is_zero(coefficient) && !fmpz_is_one(coefficient)) {
            result = 0;
            break;
        }
    }
    fmpz_clear(coefficient);
    return result;
}

static int factor_rational_polynomial(
    const fmpz_poly_t rational_polynomial,
    real_factor_t *base_factors, slong *base_count)
{
    qqbar_struct roots[MAX_DEGREE];
    qqbar_t conjugate, real_part, constant, linear, square, four_constant, discriminant;
    unsigned char used[MAX_DEGREE] = {0};
    slong degree = fmpz_poly_degree(rational_polynomial);
    slong i, j, partner, count = 0;
    int ok = 1;

    if (degree < 1 || degree > MAX_DEGREE)
        return 0;

    for (i = 0; i < MAX_DEGREE; i++)
        qqbar_init(roots + i);
    qqbar_init(conjugate);
    qqbar_init(real_part);
    qqbar_init(constant);
    qqbar_init(linear);
    qqbar_init(square);
    qqbar_init(four_constant);
    qqbar_init(discriminant);

    fprintf(stderr, "[stage] qqbar root isolation begin degree=%ld\n", degree);
    fflush(stderr);
    qqbar_roots_fmpz_poly(roots, rational_polynomial, QQBAR_ROOTS_IRREDUCIBLE);
    fprintf(stderr, "[stage] qqbar root isolation done degree=%ld\n", degree);
    fflush(stderr);

    for (i = 0; i < degree && ok; i++) {
        if (used[i])
            continue;

        if (qqbar_is_real(roots + i)) {
            base_factors[count].degree = 1;
            qqbar_neg(base_factors[count].coeffs + 0, roots + i);
            qqbar_set_si(base_factors[count].coeffs + 1, 1);
            qqbar_set_si(base_factors[count].coeffs + 2, 0);
            used[i] = 1;
            count++;
            continue;
        }

        fprintf(stderr, "[stage] conjugate pairing begin root=%ld\n", i); fflush(stderr);
        qqbar_conj(conjugate, roots + i);
        partner = -1;
        for (j = 0; j < degree; j++) {
            if (j != i && !used[j] && qqbar_equal(conjugate, roots + j)) {
                partner = j;
                break;
            }
        }
        if (partner < 0) {
            ok = 0;
            break;
        }

        /* Use the upper-half-plane root for deterministic representation. */
        j = qqbar_sgn_im(roots + i) > 0 ? i : partner;
        fprintf(stderr, "[stage] conjugate pairing done root=%ld; real part begin\n", i); fflush(stderr);
        qqbar_re(real_part, roots + j);
        fprintf(stderr, "[stage] real part done; abs2 begin\n"); fflush(stderr);
        qqbar_abs2(constant, roots + j);
        fprintf(stderr, "[stage] abs2 done; discriminant begin\n"); fflush(stderr);
        qqbar_mul_si(linear, real_part, -2);

        base_factors[count].degree = 2;
        qqbar_set(base_factors[count].coeffs + 0, constant);
        qqbar_set(base_factors[count].coeffs + 1, linear);
        qqbar_set_si(base_factors[count].coeffs + 2, 1);

        /* A real quadratic is irreducible exactly when its discriminant < 0. */
        qqbar_sqr(square, linear);
        qqbar_mul_si(four_constant, constant, 4);
        qqbar_sub(discriminant, square, four_constant);
        if (qqbar_sgn_re(discriminant) >= 0)
            ok = 0;

        fprintf(stderr, "[stage] discriminant done root=%ld\n", i); fflush(stderr);
        used[i] = 1;
        used[partner] = 1;
        count++;
    }

    if (count == 0)
        ok = 0;
    *base_count = count;

    qqbar_clear(conjugate);
    qqbar_clear(real_part);
    qqbar_clear(constant);
    qqbar_clear(linear);
    qqbar_clear(square);
    qqbar_clear(four_constant);
    qqbar_clear(discriminant);
    for (i = 0; i < MAX_DEGREE; i++)
        qqbar_clear(roots + i);

    return ok;
}

static int process_support(
    const slong *support, slong support_count,
    slong *factor_count_out, slong *partitions_out,
    slong *nonnegative_pairs_out, slong *counterexamples_out)
{
    fmpz_poly_t target, rational_factor, rational_left, rational_right;
    fmpz_poly_factor_t rational_factorization;
    rational_group_t groups[MAX_FACTORS];
    real_factor_t factors[MAX_FACTORS], base_factors[MAX_FACTORS];
    qqbar_struct left[MAX_COEFFS], right[MAX_COEFFS];
    fmpz_poly_t rational_reconstructed, rational_temporary;
    slong degree, i, j, exponent, base_count, factor_count = 0, group_count = 0;
    slong partitions = 0, nonnegative_pairs = 0, counterexamples = 0;
    ulong full_mask, mask, complement;
    int ok = 1, left_nonnegative, right_nonnegative, left_binary, right_binary;
    int left_is_rational, right_is_rational;
    slong left_degree, right_degree;

    if (support_count < 2 || support_count > MAX_COEFFS ||
        support[0] != 0 || support[support_count - 1] > MAX_DEGREE)
        return 0;

    degree = support[support_count - 1];
    fmpz_poly_init(target);
    fmpz_poly_init(rational_factor);
    fmpz_poly_init(rational_left);
    fmpz_poly_init(rational_right);
    fmpz_poly_factor_init(rational_factorization);
    for (i = 0; i < MAX_FACTORS; i++) {
        fmpz_poly_init(&groups[i].polynomial);
        groups[i].mask = 0;
        init_factor(factors + i);
        init_factor(base_factors + i);
    }
    init_coefficients(left, MAX_COEFFS);
    init_coefficients(right, MAX_COEFFS);
    fmpz_poly_init(rational_reconstructed);
    fmpz_poly_init(rational_temporary);

    for (i = 0; i < support_count; i++) {
        if (support[i] < 0 || support[i] > degree ||
            (i > 0 && support[i] <= support[i - 1])) {
            ok = 0;
            goto cleanup;
        }
        fmpz_poly_set_coeff_si(target, support[i], 1);
    }

    fprintf(stderr, "[stage] rational factorization begin degree=%ld\n", degree);
    fflush(stderr);
    fmpz_poly_factor(rational_factorization, target);
    fprintf(stderr, "[stage] rational factorization done factors=%ld\n", rational_factorization->num);
    fflush(stderr);
    if (!fmpz_is_one(&rational_factorization->c)) {
        ok = 0;
        goto cleanup;
    }

    for (i = 0; i < rational_factorization->num && ok; i++) {
        fmpz_poly_factor_get_fmpz_poly(rational_factor, rational_factorization, i);
        if (fmpz_poly_degree(rational_factor) < 1 ||
            fmpz_poly_degree(rational_factor) > MAX_DEGREE) {
            ok = 0;
            break;
        }

        base_count = 0;
        if (!factor_rational_polynomial(rational_factor, base_factors,
                                        &base_count)) {
            ok = 0;
            break;
        }

        {
            slong base_degree = 0;
            for (j = 0; j < base_count; j++)
                base_degree += base_factors[j].degree;
            if (base_degree != fmpz_poly_degree(rational_factor)) {
                ok = 0;
                break;
            }
        }

        for (exponent = 0; exponent < rational_factorization->exp[i]; exponent++) {
            ulong group_mask = 0;
            if (factor_count + base_count > MAX_FACTORS ||
                group_count >= MAX_FACTORS) {
                ok = 0;
                break;
            }
            for (j = 0; j < base_count; j++) {
                slong k;
                for (k = 0; k < 3; k++)
                    qqbar_set(factors[factor_count].coeffs + k,
                              base_factors[j].coeffs + k);
                factors[factor_count].degree = base_factors[j].degree;
                group_mask |= (1UL << factor_count);
                factor_count++;
            }
            groups[group_count].mask = group_mask;
            fmpz_poly_set(&groups[group_count].polynomial, rational_factor);
            group_count++;
        }
    }

    if (!ok || factor_count == 0) {
        ok = 0;
        goto cleanup;
    }

    /*
     * Verify the QQ factorization with integer-polynomial arithmetic.
     * Do not multiply every algebraic real factor back together here:
     * that can construct an unnecessarily large splitting-field compositum.
     * The exact FLINT root isolator supplies every root of each irreducible
     * rational factor; exact conjugate pairing and Vieta then determine the
     * real linear/quadratic factorization.
     */
    fmpz_poly_one(rational_reconstructed);
    for (i = 0; i < group_count; i++) {
        fmpz_poly_mul(rational_temporary, rational_reconstructed,
                      &groups[i].polynomial);
        fmpz_poly_swap(rational_reconstructed, rational_temporary);
    }
    if (!fmpz_poly_equal(rational_reconstructed, target)) {
        ok = 0;
        goto cleanup;
    }

    full_mask = (1UL << factor_count) - 1;
    for (mask = 0; mask <= full_mask; mask++) {
        complement = full_mask ^ mask;
        if (mask > complement)
            continue;
        partitions++;

        fprintf(stderr, "[stage] partition mask=%lu/%lu\n", mask, full_mask); fflush(stderr);
        left_is_rational = rational_product_for_mask(
            rational_left, groups, group_count, mask);
        right_is_rational = rational_product_for_mask(
            rational_right, groups, group_count, complement);

        if (left_is_rational) {
            left_nonnegative = rational_coefficients_are_nonnegative(rational_left);
            left_binary = rational_coefficients_are_binary(rational_left);
        } else {
            algebraic_product_for_mask(left, &left_degree, factors, factor_count, mask);
            left_nonnegative = algebraic_coefficients_are_nonnegative(left, left_degree);
            left_binary = algebraic_coefficients_are_binary(left, left_degree);
        }

        if (right_is_rational) {
            right_nonnegative = rational_coefficients_are_nonnegative(rational_right);
            right_binary = rational_coefficients_are_binary(rational_right);
        } else {
            algebraic_product_for_mask(right, &right_degree, factors, factor_count, complement);
            right_nonnegative = algebraic_coefficients_are_nonnegative(right, right_degree);
            right_binary = algebraic_coefficients_are_binary(right, right_degree);
        }

        if (left_nonnegative && right_nonnegative) {
            nonnegative_pairs++;
            if (!(left_binary && right_binary))
                counterexamples++;
        }
    }

    *factor_count_out = factor_count;
    *partitions_out = partitions;
    *nonnegative_pairs_out = nonnegative_pairs;
    *counterexamples_out = counterexamples;

cleanup:
    fmpz_poly_clear(rational_reconstructed);
    fmpz_poly_clear(rational_temporary);
    clear_coefficients(left, MAX_COEFFS);
    clear_coefficients(right, MAX_COEFFS);
    for (i = 0; i < MAX_FACTORS; i++) {
        clear_factor(factors + i);
        clear_factor(base_factors + i);
        fmpz_poly_clear(&groups[i].polynomial);
    }
    fmpz_poly_factor_clear(rational_factorization);
    fmpz_poly_clear(target);
    fmpz_poly_clear(rational_factor);
    fmpz_poly_clear(rational_left);
    fmpz_poly_clear(rational_right);
    return ok;
}

int main(void)
{
    slong support[MAX_COEFFS], support_count, i;
    slong factor_count, partitions, nonnegative_pairs, counterexamples;

    while (scanf("%ld", &support_count) == 1) {
        if (support_count < 2 || support_count > MAX_COEFFS) {
            fprintf(stderr, "invalid support size: %ld\n", support_count);
            return 2;
        }
        for (i = 0; i < support_count; i++) {
            if (scanf("%ld", support + i) != 1) {
                fprintf(stderr, "truncated support input\n");
                return 2;
            }
        }
        /* Flush before entering expensive algebraic arithmetic so a timeout
         * identifies the last support, even when the process is killed. */
        fprintf(stderr, "FLINT starting support:");
        for (i = 0; i < support_count; i++)
            fprintf(stderr, " %ld", support[i]);
        fprintf(stderr, "\n");
        fflush(stderr);
        if (!process_support(support, support_count, &factor_count, &partitions,
                             &nonnegative_pairs, &counterexamples)) {
            fprintf(stderr, "FLINT exact verification failed for support");
            for (i = 0; i < support_count; i++)
                fprintf(stderr, " %ld", support[i]);
            fprintf(stderr, "\n");
            return 1;
        }
        printf("%ld %ld %ld %ld\n", factor_count, partitions,
               nonnegative_pairs, counterexamples);
        fflush(stdout);
    }

    flint_cleanup();
    return 0;
}
