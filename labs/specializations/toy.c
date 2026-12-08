/* Owned teaching fixture: deterministic arithmetic, no IO beyond stdout. */
#include <stdio.h>
#include <stdint.h>

unsigned bounded(unsigned x) { return x <= 12u ? x : 12u; }
unsigned double_value(unsigned x) { return x * 2u; }
unsigned bucket(unsigned x) { return x < 8u ? 3u : 7u; }
unsigned bits(unsigned x) { return (x ^ 5u) & 15u; }
unsigned sum_steps(unsigned x) {
    unsigned total = 0;
    for (unsigned i = 0; i < bounded(x); ++i) total += i;
    return total;
}
unsigned mix_value(unsigned a, unsigned b) { return double_value(a) + bucket(b); }
unsigned record_value(uint8_t hi, uint8_t lo) { return ((unsigned)hi << 8u) | (unsigned)lo; }
unsigned summarize(unsigned x) { return mix_value(bits(x), x) + sum_steps(x); }

int main(void) {
    const unsigned cases[] = {0, 5, 8, 13};
    for (size_t i = 0; i < sizeof cases / sizeof cases[0]; ++i)
        printf("%u -> %u\n", cases[i], summarize(cases[i]));
    printf("record=%u\n", record_value(1, 2));
    return 0;
}
