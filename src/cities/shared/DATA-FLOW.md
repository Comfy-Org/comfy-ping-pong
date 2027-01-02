# Incoming data meter

Use one writer per city. Register each wired network group in the host's
`feeds` object with a stable id, generic `label`, and `freshMs` long enough
for normal polling jitter. Optional `credit` keys refer to approved names in
`sources`. A provider in `alternatives` can have its own credit and expiry.
Use `live: false` for archives. Never register simulated or placeholder feeds.

1. Give `flowWriter` in `scripts/shared/dataFlow.mjs` the city, IANA time zone,
   feeds and sources, plus file and journal URLs and an atomic JSON publisher.
   Call its tick once on startup and every second from the existing watcher.
   Put the journal outside the build output. The watcher restores today's
   totals there and republishes the public snapshot at least every ten seconds.
2. At each download boundary call `received(writer, id, { attemptedAt, ok,
   records, bytes, source })` from `DataFlow.js` once, even if several consumers
   share the body. Use epoch milliseconds and the byte length of the response
   body after fetch decompression. Ignore Content-Length. For JSON, pass the
   response and sample to `responseJSON` to measure and decode once. An injected
   object with no response body contributes no bytes. Failed requests count
   any bytes received but no records. Successful empty payloads count as fresh.
3. Configure the host's same-origin data URL. Include `DataFlowMeter.css` and
   mount `dataFlowMeter(side, config, credits)` before the support block. The
   credit callback accepts only configured keys. Reuse the host's single
   reserved credit line. The returned function disposes the meter.

Records count each payload's input rows, including repeated rows on later
polls. Count transit entities before filtering, aircraft rows before culling,
weather observations, hourly forecast periods, timed grid field values,
water measurements and prediction rows. The static timetable contributes
bytes only. This is throughput, not unique objects or current measurements.
Never count cache activity, retries without a body, rendered motion, or
computed positions. For a future sensor, road or orbital feed register its
real downloads only and document the payload unit alongside the adapter.

For a private Pacific-time scene pass `America/Los_Angeles` and its own
paths, labels and keys. Its separate bus watcher can own the writer if it
is the only source. Otherwise send just its per-response aggregates over
local IPC to the city's single writer. Never have two watchers replace the
same journal. No private endpoints or configuration belong in this library.
