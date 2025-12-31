SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- ----------------------------
-- Table: Cabins
-- ----------------------------
DROP TABLE IF EXISTS Cabins;
CREATE TABLE Cabins (
  Cabin_ID int(11) NOT NULL AUTO_INCREMENT,
  Is_Booked tinyint(1) DEFAULT 0,
  Is_Available tinyint(1) DEFAULT 1,
  Price decimal(10, 2) DEFAULT NULL,
  Type varchar(100) DEFAULT NULL,
  Capacity smallint(6) DEFAULT NULL,
  Description varchar(255) DEFAULT NULL,
  PRIMARY KEY (Cabin_ID)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------
-- Table: Customers
-- ----------------------------
DROP TABLE IF EXISTS Customers;
CREATE TABLE Customers (
  Customer_ID int(11) NOT NULL AUTO_INCREMENT,
  Email varchar(100) NOT NULL,
  Password varchar(100) NOT NULL,
  ID_Card varchar(18) NOT NULL,
  Phone_Number varchar(11) DEFAULT NULL,
  Customer_Name varchar(100) DEFAULT NULL,
  Gender varchar(20) DEFAULT NULL,
  Check_in_Count int(11) DEFAULT 0,
  Total_Amount decimal(10, 2) DEFAULT 0.00,
  PRIMARY KEY (Customer_ID),
  UNIQUE KEY (ID_Card),
  UNIQUE KEY (Email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------
-- Table: Staff
-- ----------------------------
DROP TABLE IF EXISTS Staff;
CREATE TABLE Staff (
  Staff_ID int(11) NOT NULL AUTO_INCREMENT,
  Staff_name varchar(100) NOT NULL,
  Email varchar(100) NOT NULL,
  Password varchar(100) NOT NULL,
  Gender varchar(20) DEFAULT NULL,
  Department varchar(100) DEFAULT NULL,
  Position varchar(100) DEFAULT NULL,
  Hire_Date date DEFAULT NULL,
  Phone_Number varchar(11) DEFAULT NULL,
  PRIMARY KEY (Staff_ID)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------
-- Table: Notices
-- ----------------------------
DROP TABLE IF EXISTS Notices;
CREATE TABLE Notices (
  Notice_ID int(11) NOT NULL AUTO_INCREMENT,
  Staff_ID int(11) DEFAULT NULL,
  Title text NOT NULL,
  Context text NOT NULL,
  Publish_time datetime NOT NULL,
  End_time datetime NOT NULL,
  Notice_Status varchar(20) NOT NULL,
  PRIMARY KEY (Notice_ID),
  CONSTRAINT FK_publish FOREIGN KEY (Staff_ID) REFERENCES Staff (Staff_ID)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------
-- Table: Orders
-- ----------------------------
DROP TABLE IF EXISTS Orders;
CREATE TABLE Orders (
  Order_ID int(11) NOT NULL AUTO_INCREMENT,
  Staff_ID int(11) DEFAULT NULL,
  Cabin_ID int(11) DEFAULT NULL,
  Customer_ID int(11) DEFAULT NULL,
  Order_Time datetime NOT NULL,
  Guest_Count smallint(6) DEFAULT 1,
  Earliest_Check_in_time datetime NOT NULL DEFAULT '2025-01-01 12:00:00',
  Latest_Check_Out_time datetime NOT NULL DEFAULT '2025-01-01 12:00:00',
  Price decimal(10, 2) NOT NULL,
  Check_in_days int(11) NOT NULL,
  Order_Status varchar(20) NOT NULL,
  Remarks varchar(100) DEFAULT NULL,
  PRIMARY KEY (Order_ID),
  CONSTRAINT FK_book FOREIGN KEY (Customer_ID) REFERENCES Customers (Customer_ID),
  CONSTRAINT FK_confirms FOREIGN KEY (Staff_ID) REFERENCES Staff (Staff_ID),
  CONSTRAINT FK_corresponds FOREIGN KEY (Cabin_ID) REFERENCES Cabins (Cabin_ID)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- ----------------------------
-- Table: manage
-- ----------------------------
DROP TABLE IF EXISTS manage;
CREATE TABLE manage (
  Staff_ID int(11) NOT NULL,
  Cabin_ID int(11) NOT NULL,
  PRIMARY KEY (Staff_ID, Cabin_ID),
  CONSTRAINT FK_manage_cabin FOREIGN KEY (Cabin_ID) REFERENCES Cabins (Cabin_ID),
  CONSTRAINT FK_manage_staff FOREIGN KEY (Staff_ID) REFERENCES Staff (Staff_ID)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

SET FOREIGN_KEY_CHECKS = 1;

-- =============================================
-- View: Order Details View
-- =============================================
DROP VIEW IF EXISTS v_order_details;
CREATE VIEW v_order_details AS
SELECT 
  o.Order_ID,
  o.Order_Time,
  o.Guest_Count,
  o.Earliest_Check_in_time,
  o.Latest_Check_Out_time,
  o.Price AS Order_Price,
  o.Check_in_days,
  o.Order_Status,
  o.Remarks,
  c.Customer_ID,
  c.Customer_Name,
  c.Email AS Customer_Email,
  c.Phone_Number AS Customer_Phone,
  cb.Cabin_ID,
  cb.Type AS Room_Type,
  cb.Price AS Room_Price,
  cb.Capacity,
  s.Staff_ID,
  s.Staff_name,
  s.Department
FROM Orders o
LEFT JOIN Customers c ON o.Customer_ID = c.Customer_ID
LEFT JOIN Cabins cb ON o.Cabin_ID = cb.Cabin_ID
LEFT JOIN Staff s ON o.Staff_ID = s.Staff_ID;
