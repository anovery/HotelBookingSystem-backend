-- =============================================
-- Advanced Database Features
-- Triggers and Stored Procedures
-- Status values: reserved, checked-in, checked-out, cancelled
-- =============================================

-- ----------------------------
-- Stored Procedure: Create Booking
-- Uses transaction to ensure data consistency
-- ----------------------------
DROP PROCEDURE IF EXISTS sp_create_booking;

CREATE PROCEDURE sp_create_booking(
  IN p_cabin_id INT,
  IN p_customer_id INT,
  IN p_guest_count SMALLINT,
  IN p_check_in_time DATETIME,
  IN p_check_out_time DATETIME,
  IN p_price DECIMAL(10,2),
  IN p_check_in_days INT,
  IN p_remarks VARCHAR(100),
  OUT p_order_id INT,
  OUT p_result VARCHAR(100)
)
BEGIN
  DECLARE v_is_available TINYINT;
  DECLARE v_is_booked TINYINT;
  
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    SET p_order_id = -1;
    SET p_result = 'Error';
  END;
  
  START TRANSACTION;
  
  SELECT Is_Available, Is_Booked INTO v_is_available, v_is_booked
  FROM Cabins WHERE Cabin_ID = p_cabin_id FOR UPDATE;
  
  IF v_is_available IS NULL THEN
    SET p_order_id = -1;
    SET p_result = 'RoomNotFound';
    ROLLBACK;
  ELSEIF v_is_available = 0 THEN
    SET p_order_id = -1;
    SET p_result = 'RoomNotAvailable';
    ROLLBACK;
  ELSEIF v_is_booked = 1 THEN
    SET p_order_id = -1;
    SET p_result = 'RoomBooked';
    ROLLBACK;
  ELSE
    INSERT INTO Orders (
      Cabin_ID, Customer_ID, Order_Time, Guest_Count,
      Earliest_Check_in_time, Latest_Check_Out_time,
      Price, Check_in_days, Order_Status, Remarks
    ) VALUES (
      p_cabin_id, p_customer_id, NOW(), p_guest_count,
      p_check_in_time, p_check_out_time,
      p_price, p_check_in_days, 'reserved', p_remarks
    );
    
    SET p_order_id = LAST_INSERT_ID();
    UPDATE Cabins SET Is_Booked = 1 WHERE Cabin_ID = p_cabin_id;
    COMMIT;
    SET p_result = 'Success';
  END IF;
END;

-- ----------------------------
-- Stored Procedure: Cancel Booking
-- ----------------------------
DROP PROCEDURE IF EXISTS sp_cancel_booking;

CREATE PROCEDURE sp_cancel_booking(
  IN p_order_id INT,
  OUT p_result VARCHAR(100)
)
BEGIN
  DECLARE v_cabin_id INT;
  DECLARE v_order_status VARCHAR(20);
  
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    SET p_result = 'Error';
  END;
  
  START TRANSACTION;
  
  SELECT Cabin_ID, Order_Status INTO v_cabin_id, v_order_status
  FROM Orders WHERE Order_ID = p_order_id FOR UPDATE;
  
  IF v_cabin_id IS NULL THEN
    SET p_result = 'OrderNotFound';
    ROLLBACK;
  ELSEIF v_order_status IN ('checked-out', 'cancelled') THEN
    SET p_result = 'CannotCancel';
    ROLLBACK;
  ELSE
    UPDATE Orders SET Order_Status = 'cancelled' WHERE Order_ID = p_order_id;
    UPDATE Cabins SET Is_Booked = 0 WHERE Cabin_ID = v_cabin_id;
    COMMIT;
    SET p_result = 'Success';
  END IF;
END;

-- ----------------------------
-- Stored Procedure: Confirm Check-in
-- ----------------------------
DROP PROCEDURE IF EXISTS sp_confirm_checkin;

CREATE PROCEDURE sp_confirm_checkin(
  IN p_order_id INT,
  IN p_staff_id INT,
  OUT p_result VARCHAR(100)
)
BEGIN
  DECLARE v_order_status VARCHAR(20);
  
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    SET p_result = 'Error';
  END;
  
  START TRANSACTION;
  
  SELECT Order_Status INTO v_order_status
  FROM Orders WHERE Order_ID = p_order_id FOR UPDATE;
  
  IF v_order_status IS NULL THEN
    SET p_result = 'OrderNotFound';
    ROLLBACK;
  ELSEIF v_order_status != 'reserved' THEN
    SET p_result = 'InvalidStatus';
    ROLLBACK;
  ELSE
    UPDATE Orders SET Order_Status = 'checked-in', Staff_ID = p_staff_id WHERE Order_ID = p_order_id;
    COMMIT;
    SET p_result = 'Success';
  END IF;
END;

-- ----------------------------
-- Stored Procedure: Check-out
-- Updates customer stats on checkout
-- ----------------------------
DROP PROCEDURE IF EXISTS sp_checkout;

CREATE PROCEDURE sp_checkout(
  IN p_order_id INT,
  OUT p_result VARCHAR(100)
)
BEGIN
  DECLARE v_cabin_id INT;
  DECLARE v_order_status VARCHAR(20);
  DECLARE v_customer_id INT;
  DECLARE v_price DECIMAL(10,2);
  
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    SET p_result = 'Error';
  END;
  
  START TRANSACTION;
  
  SELECT Cabin_ID, Order_Status, Customer_ID, Price INTO v_cabin_id, v_order_status, v_customer_id, v_price
  FROM Orders WHERE Order_ID = p_order_id FOR UPDATE;
  
  IF v_cabin_id IS NULL THEN
    SET p_result = 'OrderNotFound';
    ROLLBACK;
  ELSEIF v_order_status != 'checked-in' THEN
    SET p_result = 'NotCheckedIn';
    ROLLBACK;
  ELSE
    UPDATE Orders SET Order_Status = 'checked-out' WHERE Order_ID = p_order_id;
    UPDATE Cabins SET Is_Booked = 0 WHERE Cabin_ID = v_cabin_id;
    UPDATE Customers SET Check_in_Count = Check_in_Count + 1, Total_Amount = Total_Amount + v_price WHERE Customer_ID = v_customer_id;
    COMMIT;
    SET p_result = 'Success';
  END IF;
END;
