# Lot-Based Dynamic Profit Tracking: Implementation Plan and Database Changes

## 1. Purpose

This document defines a safe, additive implementation plan for dynamic profit measurement when:

- The same product is procured in multiple lots at different purchase costs.
- Product selling price can change over time.
- Order fulfillment may consume inventory from more than one lot.
- Returns must reverse realized profit and restore stock accurately.

The design is based on FIFO lot consumption and delivery-time profit realization.

## 2. Business Rules

### 2.1 Costing Method
- FIFO (first in, first out).
- Oldest available lot is consumed first.
- If one lot is insufficient, allocation spills to the next lot.

### 2.2 Profit Recognition
- Provisional profit is computed at order placement.
- Realized profit is recognized when order status becomes delivered.
- Return approvals create profit reversal events.

### 2.3 Historical Data Strategy
- Existing historical orders are backfilled with estimated costs.
- Backfilled rows are marked explicitly as estimated for analytics transparency.

## 3. Current System Constraints

Current schema and flow limitations:

- Product stock is stored as aggregate quantity, not by lot.
- Order items capture selling price but not unit cost snapshot.
- No native lot-to-order allocation table exists.
- No dedicated realized profit event ledger exists.
- Returns are tracked but not fully tied to profit reversal and lot restoration.

This plan preserves existing behavior during migration and introduces lot-costing in parallel.

## 4. High-Level Architecture

### 4.1 New Data Components
- product_lots: inventory lots with cost and available quantity.
- order_item_lot_allocations: per-order-item lot consumption map.
- order_profit_events: immutable profit ledger by lifecycle event.

### 4.2 Extended Existing Data
- products: optional fallback purchase_cost.
- order_items: cost snapshot and derived profit fields.
- orders: optional summarized realized profit and timestamp.

### 4.3 Processing Flow
1. Stock inbound creates product lot rows.
2. Order placement allocates quantities by FIFO lots.
3. Order item stores weighted unit cost snapshot.
4. Delivery transition writes realized profit events.
5. Returns write reversal events and restock lot quantities.

## 5. Detailed Database Changes

All changes are additive and use IF NOT EXISTS where possible.

## 5.1 Migration 01: Foundation Fields

```sql
-- products: fallback cost for non-lot paths and backfill defaults
ALTER TABLE products
  ADD COLUMN IF NOT EXISTS purchase_cost DECIMAL(12,2),
  ADD COLUMN IF NOT EXISTS cost_updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

-- order_items: immutable cost snapshot captured at order creation
ALTER TABLE order_items
  ADD COLUMN IF NOT EXISTS unit_cost_at_purchase DECIMAL(12,2),
  ADD COLUMN IF NOT EXISTS cost_source VARCHAR(30) DEFAULT 'unknown',
  ADD COLUMN IF NOT EXISTS cost_estimated BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS line_profit_provisional DECIMAL(14,2);

-- orders: optional summary fields for quick dashboards
ALTER TABLE orders
  ADD COLUMN IF NOT EXISTS realized_profit_total DECIMAL(14,2),
  ADD COLUMN IF NOT EXISTS realized_profit_at TIMESTAMP;
```

## 5.2 Migration 02: Product Lots

```sql
CREATE TABLE IF NOT EXISTS product_lots (
  lot_id SERIAL PRIMARY KEY,
  product_id INTEGER NOT NULL REFERENCES products(product_id) ON DELETE CASCADE,
  lot_number VARCHAR(100) NOT NULL,
  lot_received_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  unit_cost DECIMAL(12,2) NOT NULL,
  quantity_received INTEGER NOT NULL CHECK (quantity_received > 0),
  quantity_available INTEGER NOT NULL CHECK (quantity_available >= 0),
  warehouse_location VARCHAR(120),
  supplier_name VARCHAR(120),
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_product_lot UNIQUE (product_id, lot_number)
);

CREATE INDEX IF NOT EXISTS idx_product_lots_product_received
  ON product_lots(product_id, lot_received_at, lot_id);

CREATE INDEX IF NOT EXISTS idx_product_lots_available
  ON product_lots(product_id, quantity_available);
```

## 5.3 Migration 03: Order Item to Lot Allocations

```sql
CREATE TABLE IF NOT EXISTS order_item_lot_allocations (
  allocation_id SERIAL PRIMARY KEY,
  order_item_id INTEGER NOT NULL REFERENCES order_items(order_item_id) ON DELETE CASCADE,
  lot_id INTEGER NOT NULL REFERENCES product_lots(lot_id) ON DELETE RESTRICT,
  quantity_allocated INTEGER NOT NULL CHECK (quantity_allocated > 0),
  unit_cost_at_allocation DECIMAL(12,2) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_oila_order_item
  ON order_item_lot_allocations(order_item_id);

CREATE INDEX IF NOT EXISTS idx_oila_lot
  ON order_item_lot_allocations(lot_id);
```

## 5.4 Migration 04: Profit Event Ledger

```sql
CREATE TABLE IF NOT EXISTS order_profit_events (
  profit_event_id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(order_id) ON DELETE CASCADE,
  order_item_id INTEGER REFERENCES order_items(order_item_id) ON DELETE SET NULL,
  event_type VARCHAR(40) NOT NULL,
  amount DECIMAL(14,2) NOT NULL,
  currency_code VARCHAR(3) NOT NULL DEFAULT 'USD',
  metadata JSONB,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_profit_event_type CHECK (
    event_type IN (
      'provisional',
      'realized_delivery',
      'return_reversal',
      'manual_adjustment'
    )
  )
);

CREATE INDEX IF NOT EXISTS idx_order_profit_events_order
  ON order_profit_events(order_id, created_at);

CREATE INDEX IF NOT EXISTS idx_order_profit_events_type
  ON order_profit_events(event_type, created_at);
```

## 5.5 Migration 05: Optional Restock Traceability

```sql
CREATE TABLE IF NOT EXISTS return_lot_restock_events (
  restock_event_id SERIAL PRIMARY KEY,
  return_id INTEGER NOT NULL REFERENCES returns(return_id) ON DELETE CASCADE,
  order_item_id INTEGER NOT NULL REFERENCES order_items(order_item_id) ON DELETE RESTRICT,
  lot_id INTEGER REFERENCES product_lots(lot_id) ON DELETE SET NULL,
  quantity_restocked INTEGER NOT NULL CHECK (quantity_restocked > 0),
  restock_method VARCHAR(40) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

## 5.6 Derived Views for Analytics

```sql
CREATE OR REPLACE VIEW v_order_item_margin AS
SELECT
  oi.order_item_id,
  oi.order_id,
  oi.product_id,
  oi.quantity,
  oi.unit_price,
  oi.unit_cost_at_purchase,
  (oi.unit_price - oi.unit_cost_at_purchase) AS margin_per_unit,
  ((oi.unit_price - oi.unit_cost_at_purchase) * oi.quantity) AS margin_total,
  oi.cost_estimated,
  oi.cost_source
FROM order_items oi;

CREATE OR REPLACE VIEW v_realized_profit_by_order AS
SELECT
  o.order_id,
  COALESCE(SUM(CASE WHEN ope.event_type = 'realized_delivery' THEN ope.amount ELSE 0 END), 0) AS realized_profit,
  COALESCE(SUM(CASE WHEN ope.event_type = 'return_reversal' THEN ope.amount ELSE 0 END), 0) AS return_reversal,
  COALESCE(SUM(ope.amount), 0) AS net_profit
FROM orders o
LEFT JOIN order_profit_events ope ON ope.order_id = o.order_id
GROUP BY o.order_id;
```

## 6. Application Layer Implementation Plan

## 6.1 Phase A: Schema Deployment Only
- Deploy migrations 01-05 and views.
- No controller logic changes yet.
- Verify no endpoint regressions.

## 6.2 Phase B: Lot Inbound Workflow
- Add admin/inventory API to create product lots when stock is received.
- Keep existing stock update path active.
- During this phase, update both aggregate stock and lot stock.

## 6.3 Phase C: FIFO Allocation on Order Placement
- On order creation:
  1. Lock candidate lots with available quantity.
  2. Allocate quantity FIFO.
  3. Insert order_item_lot_allocations rows.
  4. Compute weighted cost and set order_items.unit_cost_at_purchase.
  5. Set line_profit_provisional.
  6. Insert provisional event in order_profit_events.
- Keep legacy aggregate stock decrement for compatibility until verification completes.

## 6.4 Phase D: Delivery-Time Realization
- On order status transition to delivered:
  1. Insert realized_delivery event(s) into order_profit_events.
  2. Update orders.realized_profit_total and realized_profit_at.
- Ensure idempotency by guarding against duplicate event insertion.

## 6.5 Phase E: Returns and Reversals
- When return is approved:
  1. Calculate affected profit portion from returned quantity.
  2. Insert return_reversal event.
  3. Restock quantity to original lot(s) if allocation map exists.
  4. If original lot cannot be restored, use deterministic fallback and log restock method.

## 6.6 Phase F: Historical Backfill
- Scripted, chunked process by date ranges:
  1. Determine estimated unit cost baseline per product and period.
  2. Populate order_items.unit_cost_at_purchase when null.
  3. Mark cost_estimated = true and cost_source = 'historical_backfill'.
  4. Recompute line_profit_provisional.
- Keep detailed logs for reconciliation.

## 7. UI and Analytics Plan

## 7.1 Admin Dashboard Widgets
- Revenue, COGS, gross margin, realized profit, reversal totals.
- Realized vs provisional toggle.
- Estimated vs exact data badge.

## 7.2 Profit Timeline
- Daily, weekly, monthly trends from order_profit_events.
- Separate series for realized_delivery and return_reversal.

## 7.3 Product Profitability Table
- Product, units sold, revenue, COGS, margin percent, net profit.
- Filter by time range and data quality (exact or estimated).

## 7.4 Lot Performance Panel
- Lot number, received date, unit cost, sold quantity, remaining quantity, realized contribution.

## 7.5 Order Detail Enhancements
- Display cost basis method (FIFO).
- Show provisional or realized profit state.
- Show reversal note when return affects net profit.

## 8. Feature Flags and Safe Rollout

Introduce backend feature flags:

- enable_lot_allocation
- enable_profit_events
- enable_delivery_realization
- enable_return_reversal
- enable_profit_analytics_v2

Rollout strategy:
1. Flags off after schema deployment.
2. Enable shadow writes for lot allocation and profit events.
3. Reconcile legacy and new outputs daily.
4. Enable analytics v2 only after reconciliation passes.
5. Cut over write authority when stable.

## 9. Rollback Plan

## 9.1 Fast Operational Rollback
If issue is detected:
1. Turn off all new feature flags.
2. Continue legacy stock and analytics paths.
3. Preserve new lot/profit tables for postmortem.

## 9.2 Database Safety
- Take full backup before each migration phase.
- Keep reverse scripts per migration batch.
- Avoid dropping legacy columns/tables during initial rollout window.

## 9.3 Rollback Criteria
Trigger rollback if any occurs:
- Negative quantity_available in product_lots.
- Allocation sum mismatch against order item quantity.
- Profit event duplication on single delivery transition.
- Material dashboard drift versus expected baselines.

## 10. Testing and Validation

## 10.1 Functional Scenarios
- Single lot sales.
- Multi-lot FIFO split allocation.
- Price change after first lot depletion.
- Partial and full returns.
- Cancellation before delivery.

## 10.2 Concurrency
- Simultaneous orders on same product.
- Verify lot row locking and no double allocation.

## 10.3 Reconciliation Checks
- Sum of lot allocations per order_item equals ordered quantity.
- Sum of lot availability plus consumed equals received quantity.
- Net realized profit equals realized events plus reversal events.

## 10.4 User Example Validation
Given:
- Lot 1: 30 units at 10
- Sell 20 units at 40
- Lot 2: 30 units at 20
- Raise sell price to 60
Expected:
- Remaining 10 units from lot 1 yield 50 profit each when sold at 60.
- Lot 2 units yield 40 profit each when sold at 60.

## 11. Suggested Migration File Sequence

1. 2026_04_XX_01_profit_foundation.sql
2. 2026_04_XX_02_product_lots.sql
3. 2026_04_XX_03_order_item_lot_allocations.sql
4. 2026_04_XX_04_order_profit_events.sql
5. 2026_04_XX_05_return_lot_restock_events.sql
6. 2026_04_XX_06_profit_views.sql

## 12. Post-Stabilization Cleanup (Later Release)

Only after at least one stable business cycle:
- Deprecate legacy-only stock write paths.
- Remove temporary reconciliation code.
- Consider consolidating aggregate inventory fields if desired.

Do not perform cleanup in the same release as initial lot/profit rollout.
