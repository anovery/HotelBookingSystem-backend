-- =============================================
-- MySQL Event Scheduler
-- Automatically updates order and room status based on dates
-- =============================================

-- Enable event scheduler (run this once in MySQL)
-- SET GLOBAL event_scheduler = ON;

-- ----------------------------
-- Event: Daily Status Update
-- Runs every day at midnight to update expired orders
-- ----------------------------
DROP EVENT IF EXISTS evt_daily_status_update;

CREATE EVENT evt_daily_status_update
ON SCHEDULE EVERY 1 DAY
STARTS (TIMESTAMP(CURRENT_DATE) + INTERVAL 1 DAY)
ON COMPLETION PRESERVE
ENABLE
DO
BEGIN
  -- Cancel reserved orders that missed check-in time by more than 24 hours
  UPDATE Orders 
  SET Order_Status = 'cancelled' 
  WHERE Order_Status = 'reserved' 
  AND Earliest_Check_in_time < NOW() - INTERVAL 1 DAY;
  
  -- Auto checkout orders that passed checkout time
  UPDATE Orders o
  SET o.Order_Status = 'checked-out'
  WHERE o.Order_Status = 'checked-in' 
  AND o.Latest_Check_Out_time < NOW();
  
  -- Update customer stats for auto-checked-out orders
  UPDATE Customers c
  INNER JOIN (
    SELECT Customer_ID, SUM(Price) as total_price, COUNT(*) as order_count
    FROM Orders 
    WHERE Order_Status = 'checked-out' 
    AND DATE(Latest_Check_Out_time) = CURDATE()
    GROUP BY Customer_ID
  ) o ON c.Customer_ID = o.Customer_ID
  SET c.Check_in_Count = c.Check_in_Count + o.order_count,
      c.Total_Amount = c.Total_Amount + o.total_price;
  
  -- Release cabins for completed/cancelled orders
  UPDATE Cabins c
  SET c.Is_Booked = 0
  WHERE c.Cabin_ID NOT IN (
    SELECT DISTINCT Cabin_ID FROM Orders 
    WHERE Order_Status IN ('reserved', 'checked-in')
    AND Earliest_Check_in_time <= NOW() + INTERVAL 1 DAY
    AND Latest_Check_Out_time > NOW()
  );
END;

-- ----------------------------
-- View: Cabin Realtime Status
-- Returns cabin status based on current datetime
-- ----------------------------
DROP VIEW IF EXISTS v_cabin_realtime_status;

CREATE VIEW v_cabin_realtime_status AS
SELECT 
  c.Cabin_ID as id,
  c.Type as type,
  c.Price as price,
  c.Capacity as capacity,
  c.Description as description,
  c.Is_Available as is_available,
  c.Is_Booked as is_booked,
  CASE 
    WHEN c.Is_Available = 0 THEN 'maintenance'
    WHEN EXISTS (
      SELECT 1 FROM Orders o 
      WHERE o.Cabin_ID = c.Cabin_ID 
      AND o.Order_Status = 'checked-in'
    ) THEN 'occupied'
    WHEN EXISTS (
      SELECT 1 FROM Orders o 
      WHERE o.Cabin_ID = c.Cabin_ID 
      AND o.Order_Status = 'reserved'
      AND o.Earliest_Check_in_time <= NOW() + INTERVAL 1 DAY
    ) THEN 'reserved'
    ELSE 'available'
  END AS realtime_status,
  (
    SELECT MIN(o.Earliest_Check_in_time) FROM Orders o 
    WHERE o.Cabin_ID = c.Cabin_ID 
    AND o.Order_Status = 'reserved'
    AND o.Earliest_Check_in_time > NOW()
  ) AS next_checkin_time
FROM Cabins c;

-- ----------------------------
-- View: Today's Orders Summary
-- Shows orders for today
-- ----------------------------
DROP VIEW IF EXISTS v_today_orders;

CREATE VIEW v_today_orders AS
SELECT 
  o.Order_ID as id,
  o.Cabin_ID as cabin_id,
  o.Customer_ID as customer_id,
  c.Customer_Name as customer_name,
  cb.Type as room_type,
  o.Order_Status as status,
  o.Earliest_Check_in_time as check_in_time,
  o.Latest_Check_Out_time as check_out_time,
  o.Guest_Count as guest_count,
  o.Price as price,
  CASE
    WHEN DATE(o.Earliest_Check_in_time) = CURDATE() AND o.Order_Status = 'reserved' THEN 'pending_checkin'
    WHEN DATE(o.Latest_Check_Out_time) = CURDATE() AND o.Order_Status = 'checked-in' THEN 'pending_checkout'
    ELSE 'normal'
  END AS today_action
FROM Orders o
LEFT JOIN Customers c ON o.Customer_ID = c.Customer_ID
LEFT JOIN Cabins cb ON o.Cabin_ID = cb.Cabin_ID
WHERE (DATE(o.Earliest_Check_in_time) = CURDATE() OR DATE(o.Latest_Check_Out_time) = CURDATE())
AND o.Order_Status IN ('reserved', 'checked-in');
