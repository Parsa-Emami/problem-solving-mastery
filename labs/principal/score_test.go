package principal

import (
	"sync"
	"testing"
)

type counter struct {
	mu    sync.Mutex
	value int
	limit int
}

func (c *counter) claim() bool {
	c.mu.Lock()
	defer c.mu.Unlock()
	if c.value == c.limit {
		return false
	}
	c.value++
	return true
}

func TestConcurrentClaims(t *testing.T) {
	c := &counter{limit: 7}
	start := make(chan struct{})
	results := make(chan bool, 32)
	for i := 0; i < cap(results); i++ {
		go func() {
			<-start
			results <- c.claim()
		}()
	}
	close(start)
	accepted := 0
	for i := 0; i < cap(results); i++ {
		if <-results {
			accepted++
		}
	}
	if accepted != c.limit || c.value != c.limit {
		t.Fatalf("accepted %d, recorded %d, limit %d", accepted, c.value, c.limit)
	}
}
