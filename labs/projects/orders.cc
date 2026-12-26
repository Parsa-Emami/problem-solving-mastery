// Reads and writes actual generated protobuf messages on stdin/stdout.
#include <cstdint>
#include <iostream>
#include <limits>
#include <stdexcept>
#include <string>
#include "orders.pb.h"

static std::int64_t cents(const std::string& total) {
    if (total.size() < 4 || total.at(total.size()-3) != '.') throw std::invalid_argument("precision");
    std::int64_t n = 0;
    for (size_t i = 0; i < total.size(); ++i) {
        if (i == total.size()-3) continue;
        if (total[i] < '0' || total[i] > '9') throw std::invalid_argument("decimal");
        int digit = total[i] - '0';
        if (n > (std::numeric_limits<std::int64_t>::max() - digit) / 10) throw std::out_of_range("amount");
        n = n * 10 + digit;
    }
    return n;
}

template<class T> T read() {
    T x;
    if (!x.ParseFromIstream(&std::cin) || x.order_id().empty()) throw std::invalid_argument("row");
    return x;
}

int main(int argc, char** argv) {
    if (argc != 2) return 2;
    const std::string mode = argv[1];
    try {
        if (mode == "dual") {
            const auto legacy = read<lab::Old>();
            lab::Bridge out;
            out.set_order_id(legacy.order_id());
            out.set_total(legacy.total());
            out.set_total_cents(cents(legacy.total()));
            return out.SerializeToOstream(&std::cout) ? 0 : 2;
        }
        if (mode == "old") {
            const auto legacy = read<lab::Old>();
            std::cout << cents(legacy.total());
        } else if (mode == "retired") {
            const auto next = read<lab::Retired>();
            if (!next.has_total_cents() || next.total_cents() < 0) return 2;
            std::cout << next.total_cents();
        } else if (mode == "read") {
            const auto row = read<lab::Bridge>();
            if (!row.has_total_cents()) {
                std::cout << cents(row.total());
            } else if (row.total_cents() < 0) {
                return 2;
            } else if (!row.total().empty() && row.total_cents() != cents(row.total())) {
                std::cerr << "reconcile\n";
                return 3;
            } else {
                std::cout << row.total_cents();
            }
        } else return 2;
        return 0;
    } catch (const std::exception& error) {
        std::cerr << error.what() << '\n';
        return 2;
    }
}
