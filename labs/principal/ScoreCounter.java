import java.util.concurrent.CountDownLatch;
import java.util.concurrent.atomic.AtomicInteger;

class ScoreCounter {
    private final AtomicInteger value = new AtomicInteger();
    private final int capacity;

    ScoreCounter(int capacity) {
        this.capacity = capacity;
    }

    boolean claim() {
        int current = value.get();
        while (current < capacity) {
            if (value.compareAndSet(current, current + 1)) {
                return true;
            }
            current = value.get();
        }
        return false;
    }

    public static void main(String[] args) throws InterruptedException {
        var counter = new ScoreCounter(7);
        var start = new CountDownLatch(1);
        var accepted = new AtomicInteger();
        var workers = new Thread[32];
        for (int i = 0; i < workers.length; i++) {
            workers[i] = new Thread(() -> {
                try {
                    start.await();
                    if (counter.claim()) {
                        accepted.incrementAndGet();
                    }
                } catch (InterruptedException interrupted) {
                    Thread.currentThread().interrupt();
                }
            });
            workers[i].start();
        }
        start.countDown();
        for (var worker : workers) {
            worker.join();
        }
        if (accepted.get() != 7 || counter.value.get() != 7) {
            throw new AssertionError("Concurrent claims exceeded or failed to reach capacity");
        }
        System.out.println("Confirmed 7 of 32 concurrent claims");
    }
}
