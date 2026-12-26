// JDK 17+. This is a single-process concurrency model, with no persistence.
import java.util.*;
import java.util.concurrent.*;
import java.util.stream.Collectors;

public class Booking {
    record Key(String tenant, String token) {
        Key {
            if (tenant == null || token == null || tenant.isBlank() || token.isBlank())
                throw new IllegalArgumentException("Missing identity");
        }
    }
    record Event(Key key, int seats) {}
    enum Result { ACCEPTED, REPLAY, CONFLICT, FULL, INVALID }

    static final class Ledger {
        private final Map<Key, Integer> receipts = new HashMap<>();
        private final List<Event> outbox = new ArrayList<>();
        private int available;

        Ledger(int capacity) {
            if (capacity < 0) throw new IllegalArgumentException("Negative capacity");
            available = capacity;
        }

        // The capacity is shared. Each tenant owns its receipt namespace.
        synchronized Result reserve(Key key, int seats) {
            Objects.requireNonNull(key);
            if (seats < 1) return Result.INVALID;
            Integer old = receipts.get(key);
            if (old != null) return old == seats ? Result.REPLAY : Result.CONFLICT;
            if (seats > available) return Result.FULL;
            available -= seats;
            receipts.put(key, seats);
            outbox.add(new Event(key, seats));
            return Result.ACCEPTED;
        }

        synchronized List<Event> snapshot() { return List.copyOf(outbox); }
        synchronized int free() { return available; }
    }

    static void require(boolean condition) {
        if (!condition) throw new AssertionError("Ledger contract violated");
    }

    public static void main(String[] args) throws Exception {
        Ledger ledger = new Ledger(9);
        Key first = new Key("north", "r1");
        require(ledger.reserve(first, 0) == Result.INVALID);
        require(ledger.reserve(first, 1) == Result.ACCEPTED);
        require(ledger.reserve(first, 1) == Result.REPLAY);
        require(ledger.reserve(first, 2) == Result.CONFLICT);
        require(ledger.reserve(new Key("west", "r1"), 1) == Result.ACCEPTED);
        var start = new CountDownLatch(1);
        var pool = Executors.newFixedThreadPool(8);
        List<Future<Result>> tasks = new ArrayList<>();
        int accepted = 0;
        try {
            for (int i = 0; i < 64; i++) {
                Key key = new Key("north", "d" + i % 16);
                tasks.add(pool.submit(() -> {
                    start.await();
                    return ledger.reserve(key, 1);
                }));
            }
            start.countDown();
            for (var task : tasks)
                if (task.get(10, TimeUnit.SECONDS) == Result.ACCEPTED) accepted++;
        } finally {
            pool.shutdownNow();
        }
        var events = ledger.snapshot();
        var totals = events.stream().collect(Collectors.groupingBy(
            e -> e.key().tenant(), Collectors.summingInt(Event::seats)));
        require(accepted == 7 && events.size() == 9 && ledger.free() == 0);
        require(events.stream().map(Event::key).distinct().count() == 9);
        require(totals.equals(Map.of("north", 8, "west", 1)));
        require(ledger.reserve(first, 1) == Result.REPLAY);
        require(ledger.reserve(new Key("west", "new"), 1) == Result.FULL);
        System.out.println("9 receipts, 9 events, 0 free, 7 new claims");
    }
}
