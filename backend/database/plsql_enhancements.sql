-- ============================================
-- OBSOLYX E-COMMERCE - PL/SQL ENHANCEMENTS
-- Demonstrates: Functions, Procedures, Triggers, Exception Handling, Loops, Conditionals
-- ============================================

-- ============================================
-- FUNCTIONS
-- ============================================

-- Function 1: Calculate discounted price
CREATE OR REPLACE FUNCTION calculate_discounted_price(
    p_base_price DECIMAL,
    p_discount_percentage DECIMAL
) RETURNS DECIMAL AS $$
DECLARE
    v_final_price DECIMAL;
BEGIN
    -- Exception handling for invalid inputs
    IF p_base_price IS NULL OR p_base_price < 0 THEN
        RAISE EXCEPTION 'Invalid base price: %', p_base_price;
    END IF;
    
    IF p_discount_percentage IS NULL THEN
        p_discount_percentage := 0;
    END IF;
    
    -- Conditional logic using CASE
    v_final_price := CASE 
        WHEN p_discount_percentage > 0 THEN 
            p_base_price * (1 - p_discount_percentage / 100)
        ELSE 
            p_base_price
    END;
    
    RETURN ROUND(v_final_price, 2);
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Error calculating price: %', SQLERRM;
        RETURN p_base_price;
END;
$$ LANGUAGE plpgsql;

-- Function 2: Get product stock status with CASE statement
CREATE OR REPLACE FUNCTION get_stock_status(p_product_id INTEGER)
RETURNS VARCHAR AS $$
DECLARE
    v_stock_quantity INTEGER;
    v_status VARCHAR(20);
BEGIN
    -- Get stock quantity
    SELECT stock_quantity INTO v_stock_quantity
    FROM products
    WHERE product_id = p_product_id;
    
    -- Exception handling if product not found
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Product with ID % not found', p_product_id;
    END IF;
    
    -- CASE statement for stock status
    v_status := CASE
        WHEN v_stock_quantity = 0 THEN 'Out of Stock'
        WHEN v_stock_quantity < 10 THEN 'Low Stock'
        WHEN v_stock_quantity < 50 THEN 'In Stock'
        ELSE 'Available'
    END;
    
    RETURN v_status;
EXCEPTION
    WHEN NO_DATA_FOUND THEN
        RETURN 'Unknown';
    WHEN OTHERS THEN
        RAISE NOTICE 'Error: %', SQLERRM;
        RETURN 'Error';
END;
$$ LANGUAGE plpgsql;

-- Function 3: Calculate order totals with tax and shipping
CREATE OR REPLACE FUNCTION calculate_order_totals(
    p_subtotal DECIMAL,
    p_tax_rate DECIMAL DEFAULT 0.10,
    p_free_shipping_threshold DECIMAL DEFAULT 100
) RETURNS TABLE(
    subtotal DECIMAL,
    shipping_cost DECIMAL,
    tax_amount DECIMAL,
    total_amount DECIMAL
) AS $$
DECLARE
    v_shipping DECIMAL;
    v_tax DECIMAL;
    v_total DECIMAL;
BEGIN
    -- Conditional shipping calculation
    IF p_subtotal >= p_free_shipping_threshold THEN
        v_shipping := 0;
    ELSE
        v_shipping := 10;
    END IF;
    
    -- Tax calculation
    v_tax := ROUND(p_subtotal * p_tax_rate, 2);
    
    -- Total calculation
    v_total := p_subtotal + v_shipping + v_tax;
    
    -- Return table result
    RETURN QUERY SELECT p_subtotal, v_shipping, v_tax, v_total;
END;
$$ LANGUAGE plpgsql;

-- Function 4: Validate coupon with multiple conditions
CREATE OR REPLACE FUNCTION validate_coupon(
    p_coupon_code VARCHAR,
    p_order_total DECIMAL
) RETURNS TABLE(
    is_valid BOOLEAN,
    discount_amount DECIMAL,
    coupon_id INTEGER,
    message VARCHAR
) AS $$
DECLARE
    v_coupon RECORD;
    v_is_valid BOOLEAN := FALSE;
    v_discount DECIMAL := 0;
    v_message VARCHAR(200);
BEGIN
    -- Subquery to get active coupon
    SELECT * INTO v_coupon
    FROM coupons
    WHERE code = UPPER(p_coupon_code) AND is_active = TRUE;
    
    IF NOT FOUND THEN
        v_message := 'Coupon not found or inactive';
        RETURN QUERY SELECT v_is_valid, v_discount, NULL::INTEGER, v_message;
        RETURN;
    END IF;
    
    -- Multiple conditional validations
    IF v_coupon.start_date IS NOT NULL AND v_coupon.start_date > CURRENT_DATE THEN
        v_message := 'Coupon not yet valid';
    ELSIF v_coupon.end_date IS NOT NULL AND v_coupon.end_date < CURRENT_DATE THEN
        v_message := 'Coupon has expired';
    ELSIF p_order_total < v_coupon.minimum_order_amount THEN
        v_message := 'Order total below minimum requirement';
    ELSIF v_coupon.max_uses IS NOT NULL AND v_coupon.used_count >= v_coupon.max_uses THEN
        v_message := 'Coupon usage limit reached';
    ELSE
        v_is_valid := TRUE;
        v_message := 'Coupon valid';
        
        -- Calculate discount using CASE
        v_discount := CASE v_coupon.discount_type
            WHEN 'percentage' THEN ROUND(p_order_total * v_coupon.discount_value / 100, 2)
            WHEN 'fixed' THEN v_coupon.discount_value
            ELSE 0
        END;
    END IF;
    
    RETURN QUERY SELECT v_is_valid, v_discount, v_coupon.coupon_id, v_message;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- STORED PROCEDURES
-- ============================================

-- Procedure 1: Process order with full transaction and exception handling
CREATE OR REPLACE PROCEDURE process_order(
    p_user_id INTEGER,
    p_shipping_address_id INTEGER,
    p_billing_address_id INTEGER,
    p_payment_method VARCHAR,
    OUT p_order_id INTEGER,
    OUT p_message VARCHAR,
    p_coupon_code VARCHAR DEFAULT NULL
) AS $$
DECLARE
    v_cart_id INTEGER;
    v_item RECORD;
    v_subtotal DECIMAL := 0;
    v_shipping DECIMAL;
    v_tax DECIMAL;
    v_discount DECIMAL := 0;
    v_total DECIMAL;
    v_coupon_id INTEGER;
    v_item_count INTEGER := 0;
BEGIN
    -- Get cart ID
    SELECT cart_id INTO v_cart_id
    FROM shopping_cart WHERE user_id = p_user_id;
    
    IF v_cart_id IS NULL THEN
        RAISE EXCEPTION 'Cart not found for user %', p_user_id;
    END IF;
    
    -- Loop through cart items with cursor-like behavior
    FOR v_item IN (
        SELECT ci.*, p.name, p.base_price, p.discount_percentage, p.stock_quantity
        FROM cart_items ci
        JOIN products p ON ci.product_id = p.product_id
        WHERE ci.cart_id = v_cart_id
    ) LOOP
        v_item_count := v_item_count + 1;
        
        -- Check stock availability
        IF v_item.stock_quantity < v_item.quantity THEN
            RAISE EXCEPTION 'Insufficient stock for product: %', v_item.name;
        END IF;
        
        -- Calculate item total
        v_subtotal := v_subtotal + calculate_discounted_price(
            v_item.base_price, 
            v_item.discount_percentage
        ) * v_item.quantity;
    END LOOP;
    
    -- Validate we have items
    IF v_item_count = 0 THEN
        RAISE EXCEPTION 'Cart is empty';
    END IF;
    
    -- Calculate shipping and tax using function
    SELECT shipping_cost, tax_amount INTO v_shipping, v_tax
    FROM calculate_order_totals(v_subtotal);
    
    -- Validate coupon if provided
    IF p_coupon_code IS NOT NULL THEN
        SELECT discount_amount, coupon_id INTO v_discount, v_coupon_id
        FROM validate_coupon(p_coupon_code, v_subtotal)
        WHERE is_valid = TRUE;
    END IF;
    
    v_total := v_subtotal + v_shipping + v_tax - COALESCE(v_discount, 0);
    
    -- Create order
    INSERT INTO orders (
        user_id, shipping_address_id, billing_address_id, 
        order_status, subtotal, shipping_cost, tax_amount, total_amount
    ) VALUES (
        p_user_id, p_shipping_address_id, 
        COALESCE(p_billing_address_id, p_shipping_address_id),
        'pending', v_subtotal, v_shipping, v_tax, v_total
    ) RETURNING order_id INTO p_order_id;
    
    -- Create order items with loop
    FOR v_item IN (
        SELECT ci.*, p.name, p.base_price, p.discount_percentage
        FROM cart_items ci
        JOIN products p ON ci.product_id = p.product_id
        WHERE ci.cart_id = v_cart_id
    ) LOOP
        INSERT INTO order_items (
            order_id, product_id, product_name, quantity, unit_price, total_price
        ) VALUES (
            p_order_id,
            v_item.product_id,
            v_item.name,
            v_item.quantity,
            calculate_discounted_price(v_item.base_price, v_item.discount_percentage),
            calculate_discounted_price(v_item.base_price, v_item.discount_percentage) * v_item.quantity
        );
        
        -- Update stock
        UPDATE products 
        SET stock_quantity = stock_quantity - v_item.quantity
        WHERE product_id = v_item.product_id;
    END LOOP;
    
    -- Clear cart
    DELETE FROM cart_items WHERE cart_id = v_cart_id;
    
    -- Create payment record
    INSERT INTO payments (order_id, payment_method, payment_status, amount)
    VALUES (p_order_id, COALESCE(p_payment_method, 'cash_on_delivery'), 'pending', v_total);
    
    -- Update coupon usage if applied
    IF v_coupon_id IS NOT NULL THEN
        UPDATE coupons SET used_count = used_count + 1 WHERE coupon_id = v_coupon_id;
    END IF;
    
    p_message := 'Order processed successfully';
    
EXCEPTION
    WHEN OTHERS THEN
        p_message := 'Error: ' || SQLERRM;
        RAISE;
END;
$$ LANGUAGE plpgsql;

-- Procedure 2: Update order status with validation
CREATE OR REPLACE PROCEDURE update_order_status(
    p_order_id INTEGER,
    p_new_status VARCHAR,
    OUT p_success BOOLEAN,
    OUT p_message VARCHAR
) AS $$
DECLARE
    v_current_status VARCHAR;
    v_valid_next_status BOOLEAN := FALSE;
BEGIN
    -- Get current status
    SELECT order_status INTO v_current_status
    FROM orders WHERE order_id = p_order_id;
    
    IF v_current_status IS NULL THEN
        RAISE EXCEPTION 'Order % not found', p_order_id;
    END IF;
    
    -- Validate status transition using CASE
    v_valid_next_status := CASE v_current_status
        WHEN 'pending' THEN p_new_status IN ('processing', 'cancelled')
        WHEN 'processing' THEN p_new_status IN ('shipped', 'cancelled')
        WHEN 'shipped' THEN p_new_status IN ('delivered', 'returned')
        WHEN 'delivered' THEN p_new_status = 'returned'
        ELSE FALSE
    END;
    
    IF NOT v_valid_next_status THEN
        RAISE EXCEPTION 'Invalid status transition from % to %', v_current_status, p_new_status;
    END IF;
    
    -- Update order status
    UPDATE orders SET order_status = p_new_status WHERE order_id = p_order_id;
    
    p_success := TRUE;
    p_message := FORMAT('Order status updated from %s to %s', v_current_status, p_new_status);
    
EXCEPTION
    WHEN OTHERS THEN
        p_success := FALSE;
        p_message := 'Error: ' || SQLERRM;
END;
$$ LANGUAGE plpgsql;

-- Procedure 3: Generate sales report with advanced queries
CREATE OR REPLACE PROCEDURE generate_sales_report(
    p_start_date DATE,
    p_end_date DATE
) AS $$
DECLARE
    v_total_revenue DECIMAL;
    v_total_orders INTEGER;
    v_avg_order_value DECIMAL;
    v_category RECORD;
BEGIN
    RAISE NOTICE '========================================';
    RAISE NOTICE 'SALES REPORT: % to %', p_start_date, p_end_date;
    RAISE NOTICE '========================================';
    
    -- Aggregate calculations with subquery
    SELECT 
        COUNT(*) as order_count,
        SUM(total_amount) as revenue,
        AVG(total_amount) as avg_value
    INTO v_total_orders, v_total_revenue, v_avg_order_value
    FROM orders
    WHERE created_at::DATE BETWEEN p_start_date AND p_end_date
        AND order_status NOT IN ('cancelled');
    
    RAISE NOTICE 'Total Orders: %', v_total_orders;
    RAISE NOTICE 'Total Revenue: $%', ROUND(v_total_revenue, 2);
    RAISE NOTICE 'Average Order Value: $%', ROUND(v_avg_order_value, 2);
    RAISE NOTICE '----------------------------------------';
    
    -- Sales by category using JOIN and GROUP BY
    RAISE NOTICE 'Sales by Category:';
    FOR v_category IN (
        SELECT 
            c.name as category_name,
            COUNT(DISTINCT o.order_id) as order_count,
            SUM(oi.total_price) as category_revenue
        FROM order_items oi
        JOIN products p ON oi.product_id = p.product_id
        JOIN categories c ON p.category_id = c.category_id
        JOIN orders o ON oi.order_id = o.order_id
        WHERE o.created_at::DATE BETWEEN p_start_date AND p_end_date
            AND o.order_status NOT IN ('cancelled')
        GROUP BY c.category_id, c.name
        ORDER BY category_revenue DESC
    ) LOOP
        RAISE NOTICE '  %: % orders, $% revenue', 
            v_category.category_name, 
            v_category.order_count, 
            ROUND(v_category.category_revenue, 2);
    END LOOP;
    
    RAISE NOTICE '========================================';
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- TRIGGERS
-- ============================================

-- Trigger 1: Log product changes (products table doesn't have updated_at)
CREATE OR REPLACE FUNCTION log_product_update()
RETURNS TRIGGER AS $$
BEGIN
    
    -- Log price changes
    IF OLD.base_price != NEW.base_price THEN
        RAISE NOTICE 'Price changed for product %: $% -> $%', 
            NEW.product_id, OLD.base_price, NEW.base_price;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_log_product_update
BEFORE UPDATE ON products
FOR EACH ROW
EXECUTE FUNCTION log_product_update();

-- Trigger 2: Prevent negative stock quantities
CREATE OR REPLACE FUNCTION check_stock_quantity()
RETURNS TRIGGER AS $$
BEGIN
    IF NEW.stock_quantity < 0 THEN
        RAISE EXCEPTION 'Stock quantity cannot be negative for product %', NEW.product_id;
    END IF;
    
    -- Raise warning for low stock
    IF NEW.stock_quantity < 10 AND NEW.stock_quantity > 0 THEN
        RAISE NOTICE 'Low stock alert: Product % has only % units remaining', 
            NEW.product_id, NEW.stock_quantity;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_check_stock_quantity
BEFORE INSERT OR UPDATE ON products
FOR EACH ROW
EXECUTE FUNCTION check_stock_quantity();

-- Trigger 3: Validate order status changes and update payment
CREATE OR REPLACE FUNCTION handle_order_update()
RETURNS TRIGGER AS $$
BEGIN
    
    -- Log status changes
    IF TG_OP = 'UPDATE' AND OLD.order_status != NEW.order_status THEN
        RAISE NOTICE 'Order % status changed: % -> %', 
            NEW.order_id, OLD.order_status, NEW.order_status;
            
        -- Update payment status based on order status
        IF NEW.order_status = 'delivered' THEN
            UPDATE payments 
            SET payment_status = 'completed' 
            WHERE order_id = NEW.order_id;
        END IF;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_handle_order_update
BEFORE UPDATE ON orders
FOR EACH ROW
EXECUTE FUNCTION handle_order_update();

-- Trigger 4: Restore stock on order cancellation
CREATE OR REPLACE FUNCTION restore_stock_on_cancel()
RETURNS TRIGGER AS $$
DECLARE
    v_item RECORD;
BEGIN
    -- Only restore stock if order is being cancelled
    IF NEW.order_status = 'cancelled' AND OLD.order_status != 'cancelled' THEN
        RAISE NOTICE 'Restoring stock for cancelled order %', NEW.order_id;
        
        -- Loop through order items and restore stock
        FOR v_item IN (
            SELECT product_id, quantity 
            FROM order_items 
            WHERE order_id = NEW.order_id
        ) LOOP
            UPDATE products 
            SET stock_quantity = stock_quantity + v_item.quantity
            WHERE product_id = v_item.product_id;
            
            RAISE NOTICE 'Restored % units of product %', 
                v_item.quantity, v_item.product_id;
        END LOOP;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_restore_stock_on_cancel
AFTER UPDATE ON orders
FOR EACH ROW
WHEN (NEW.order_status = 'cancelled')
EXECUTE FUNCTION restore_stock_on_cancel();

-- Trigger 5: Validate cart item quantity before insert/update
CREATE OR REPLACE FUNCTION validate_cart_item()
RETURNS TRIGGER AS $$
DECLARE
    v_available_stock INTEGER;
    v_product_name VARCHAR;
BEGIN
    -- Get available stock
    SELECT stock_quantity, name INTO v_available_stock, v_product_name
    FROM products WHERE product_id = NEW.product_id;
    
    IF v_available_stock IS NULL THEN
        RAISE EXCEPTION 'Product % does not exist', NEW.product_id;
    END IF;
    
    -- Check if requested quantity is available
    IF NEW.quantity > v_available_stock THEN
        RAISE EXCEPTION 'Insufficient stock for %. Available: %, Requested: %', 
            v_product_name, v_available_stock, NEW.quantity;
    END IF;
    
    -- Ensure quantity is positive
    IF NEW.quantity <= 0 THEN
        RAISE EXCEPTION 'Quantity must be greater than 0';
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_validate_cart_item
BEFORE INSERT OR UPDATE ON cart_items
FOR EACH ROW
EXECUTE FUNCTION validate_cart_item();

-- ============================================
-- VIEWS WITH ADVANCED SQL
-- ============================================

-- View 1: Product catalog with computed fields using CASE
CREATE OR REPLACE VIEW v_product_catalog AS
SELECT 
    p.product_id,
    p.name,
    p.brand,
    c.name as category_name,
    p.base_price,
    p.discount_percentage,
    calculate_discounted_price(p.base_price, p.discount_percentage) as discounted_price,
    p.stock_quantity,
    CASE 
        WHEN p.stock_quantity = 0 THEN 'Out of Stock'
        WHEN p.stock_quantity < 10 THEN 'Low Stock'
        WHEN p.stock_quantity < 50 THEN 'In Stock'
        ELSE 'Available'
    END as stock_status,
    CASE 
        WHEN p.discount_percentage > 0 THEN TRUE
        ELSE FALSE
    END as on_sale,
    COALESCE(AVG(r.rating), 0) as avg_rating,
    COUNT(r.review_id) as review_count,
    (SELECT image_url FROM product_images WHERE product_id = p.product_id LIMIT 1) as image_url
FROM products p
LEFT JOIN categories c ON p.category_id = c.category_id
LEFT JOIN reviews r ON p.product_id = r.product_id
GROUP BY p.product_id, p.name, p.brand, c.name, p.base_price, 
         p.discount_percentage, p.stock_quantity;

-- View 2: Order summary with customer details using JOINs
CREATE OR REPLACE VIEW v_order_summary AS
SELECT 
    o.order_id,
    o.created_at as order_date,
    o.order_status,
    u.first_name || ' ' || u.last_name as customer_name,
    u.email as customer_email,
    u.phone as customer_phone,
    a.street_address || ', ' || a.city || ', ' || a.state as shipping_address,
    o.subtotal,
    o.shipping_cost,
    o.tax_amount,
    o.total_amount,
    p.payment_method,
    p.payment_status,
    COUNT(oi.order_item_id) as item_count,
    CASE 
        WHEN o.order_status = 'delivered' THEN 'Completed'
        WHEN o.order_status = 'cancelled' THEN 'Cancelled'
        WHEN o.order_status = 'returned' THEN 'Returned'
        ELSE 'In Progress'
    END as order_state
FROM orders o
JOIN users u ON o.user_id = u.user_id
JOIN addresses a ON o.shipping_address_id = a.address_id
LEFT JOIN payments p ON o.order_id = p.order_id
LEFT JOIN order_items oi ON o.order_id = oi.order_id
GROUP BY o.order_id, u.first_name, u.last_name, u.email, u.phone,
         a.street_address, a.city, a.state, p.payment_method, p.payment_status;

-- View 3: Top selling products using subquery and aggregation
CREATE OR REPLACE VIEW v_top_selling_products AS
SELECT 
    p.product_id,
    p.name,
    p.brand,
    c.name as category_name,
    SUM(oi.quantity) as total_sold,
    SUM(oi.total_price) as total_revenue,
    COUNT(DISTINCT oi.order_id) as order_count,
    AVG(oi.unit_price) as avg_selling_price
FROM products p
JOIN order_items oi ON p.product_id = oi.product_id
JOIN orders o ON oi.order_id = o.order_id
JOIN categories c ON p.category_id = c.category_id
WHERE o.order_status NOT IN ('cancelled')
GROUP BY p.product_id, p.name, p.brand, c.name
HAVING SUM(oi.quantity) > 0
ORDER BY total_sold DESC, total_revenue DESC;

-- View 4: Customer purchase history with SET operations concept
CREATE OR REPLACE VIEW v_customer_statistics AS
SELECT 
    u.user_id,
    u.first_name || ' ' || u.last_name as customer_name,
    u.email,
    COUNT(DISTINCT o.order_id) as total_orders,
    COALESCE(SUM(o.total_amount), 0) as total_spent,
    COALESCE(AVG(o.total_amount), 0) as avg_order_value,
    MAX(o.created_at) as last_order_date,
    CASE 
        WHEN COUNT(o.order_id) = 0 THEN 'New Customer'
        WHEN COUNT(o.order_id) = 1 THEN 'One Time Buyer'
        WHEN COUNT(o.order_id) < 5 THEN 'Regular Customer'
        ELSE 'VIP Customer'
    END as customer_segment
FROM users u
LEFT JOIN orders o ON u.user_id = o.user_id 
    AND o.order_status NOT IN ('cancelled')
WHERE u.role_id = 1  -- Only regular users, not admins
GROUP BY u.user_id, u.first_name, u.last_name, u.email;

-- ============================================
-- COMPLEX QUERIES DEMONSTRATING ADVANCED SQL
-- ============================================

-- Example 1: Products with stock below average using subquery
CREATE OR REPLACE FUNCTION get_below_average_stock_products()
RETURNS TABLE(
    product_id INTEGER,
    name VARCHAR,
    stock_quantity INTEGER,
    avg_stock DECIMAL
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        p.product_id,
        p.name,
        p.stock_quantity,
        (SELECT AVG(stock_quantity) FROM products)::DECIMAL as avg_stock
    FROM products p
    WHERE p.stock_quantity < (SELECT AVG(stock_quantity) FROM products)
    ORDER BY p.stock_quantity ASC;
END;
$$ LANGUAGE plpgsql;

-- Example 2: Category-wise revenue comparison using UNION
CREATE OR REPLACE FUNCTION get_category_performance_comparison()
RETURNS TABLE(
    category_name VARCHAR,
    metric_type VARCHAR,
    metric_value DECIMAL
) AS $$
BEGIN
    RETURN QUERY
    -- Revenue by category
    SELECT 
        c.name,
        'Revenue'::VARCHAR as metric_type,
        COALESCE(SUM(oi.total_price), 0) as metric_value
    FROM categories c
    LEFT JOIN products p ON c.category_id = p.category_id
    LEFT JOIN order_items oi ON p.product_id = oi.product_id
    GROUP BY c.category_id, c.name
    
    UNION ALL
    
    -- Product count by category
    SELECT 
        c.name,
        'Product Count'::VARCHAR,
        COUNT(p.product_id)::DECIMAL
    FROM categories c
    LEFT JOIN products p ON c.category_id = p.category_id
    GROUP BY c.category_id, c.name
    
    ORDER BY category_name, metric_type;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- SUCCESS MESSAGE
-- ============================================
DO $$
BEGIN
    RAISE NOTICE '✅ PL/SQL enhancements created successfully!';
    RAISE NOTICE '   - Functions: 4 (price calculation, stock status, order totals, coupon validation)';
    RAISE NOTICE '   - Procedures: 3 (order processing, status updates, sales reports)';
    RAISE NOTICE '   - Triggers: 5 (timestamps, stock validation, order automation)';
    RAISE NOTICE '   - Views: 4 (product catalog, order summary, top products, customer stats)';
    RAISE NOTICE '   - Advanced features: Loops, Conditionals, Exception Handling, CASE statements';
END $$;
