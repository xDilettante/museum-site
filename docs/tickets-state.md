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

## Booking dialog states

- `closed`: dialog is absent from the top layer and page scrolling is enabled;
- `opening`: dialog entered the top layer and starts its left-to-right transition;
- `open`: fields, counters, backdrop close, Escape, and focus trap are active;
- `validating`: one synchronous validation pass is running on submit;
- `closing`: reverse transition is running; a second close request is ignored.

Closing always returns focus to the element that opened the dialog. The dialog subscribes to the
same store as Tickets, so a type or counter update is reflected in both views immediately.
