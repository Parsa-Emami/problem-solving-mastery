"""Replace each deliberately incomplete query, then run python3 lab.py --mine."""
# One row per office in city order, including empty offices.
# Return city, number of slot records, remaining capacity.
TOTALS = "SELECT city,0,0 FROM offices ORDER BY city"
# Bind the last start time, last slot ID and limit. Return (starts,id) in order.
PAGE = "SELECT starts,id FROM slots WHERE starts>? AND id>? ORDER BY starts,id LIMIT ?"
# Bind one slot id. Decrement exactly one positive counter. Never go below zero.
CLAIM = "UPDATE slots SET remaining=remaining WHERE id=?"
