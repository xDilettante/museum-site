# Tickets state contract

## Source of truth

`ticketStore` owns the selected ticket type and both counters. The Tickets section and the
Booking dialog subscribe to the same store; neither component calculates its own total.

State fields:

- `type`: `permanent`, `temporary`, or `combined`;
- `basic`: integer from 0 to 20;
- `senior`: integer from 0 to 20;
- `total`: derived from the selected prices and never persisted separately.

Prices follow `museum-dom.md`: Basic costs 20 €, 25 €, or 40 €; Senior costs half of Basic.
The normalized source fields are persisted under `museum-ticket-selection-v1`.

## Invariants

- counts never become negative or exceed 20;
- the selected type always exists in `TICKET_TYPES`;
- the displayed total is derived from the current store snapshot;
- refresh restores the normalized source fields and recalculates the total;
- every store update synchronizes all subscribed views in the same task.
