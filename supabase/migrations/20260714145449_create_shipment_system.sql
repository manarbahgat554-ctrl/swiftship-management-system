/*
# SwiftShip — Full Logistics Management System Schema

## Overview
Complete database schema for a professional shipping/courier management platform.

## New Tables

### 1. `app_users`
Staff accounts with role-based access. Roles: admin, manager, data_entry, agent, customer_service, accountant.
Columns: id, auth_id, full_name, email, phone, role, avatar_url, is_active, created_at

### 2. `shipments`
Core shipment records. Tracks sender, recipient, cargo details, payment, status.
Columns: id, tracking_number, status, sender_name, sender_phone, sender_address, recipient_name, recipient_phone, recipient_address, recipient_city, weight, dimensions, description, cod_amount, shipping_cost, payment_method, payment_status, assigned_agent_id, notes, created_by, created_at, updated_at, delivered_at

### 3. `shipment_timeline`
Full audit trail of every status change per shipment.
Columns: id, shipment_id, status, note, created_by_name, created_at

### 4. `delivery_agents`
Extended profile for delivery staff: zone, vehicle, stats.
Columns: id, user_id, zone, vehicle_type, vehicle_plate, is_available, last_lat, last_lng, total_deliveries, success_rate, created_at

### 5. `notifications`
In-app notifications for staff.
Columns: id, user_id, title, message, type, is_read, shipment_id, created_at

### 6. `invoices`
Invoice records linked to shipments.
Columns: id, invoice_number, shipment_id, amount, tax, total, status, due_date, paid_at, created_at

## Security
- RLS enabled on all tables.
- All policies use TO anon, authenticated (no sign-in required for this demo build).
*/

-- =====================
-- APP USERS
-- =====================
CREATE TABLE IF NOT EXISTS app_users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  email text UNIQUE NOT NULL,
  phone text,
  role text NOT NULL DEFAULT 'data_entry' CHECK (role IN ('admin','manager','data_entry','agent','customer_service','accountant')),
  avatar_url text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE app_users ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_app_users" ON app_users;
CREATE POLICY "anon_select_app_users" ON app_users FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_app_users" ON app_users;
CREATE POLICY "anon_insert_app_users" ON app_users FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_app_users" ON app_users;
CREATE POLICY "anon_update_app_users" ON app_users FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_app_users" ON app_users;
CREATE POLICY "anon_delete_app_users" ON app_users FOR DELETE TO anon, authenticated USING (true);

-- =====================
-- SHIPMENTS
-- =====================
CREATE TABLE IF NOT EXISTS shipments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tracking_number text UNIQUE NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','picked_up','in_transit','out_for_delivery','delivered','failed','returned','cancelled')),
  sender_name text NOT NULL,
  sender_phone text NOT NULL,
  sender_address text NOT NULL,
  recipient_name text NOT NULL,
  recipient_phone text NOT NULL,
  recipient_address text NOT NULL,
  recipient_city text NOT NULL DEFAULT '',
  weight numeric(8,2),
  dimensions text,
  description text,
  cod_amount numeric(10,2) NOT NULL DEFAULT 0,
  shipping_cost numeric(10,2) NOT NULL DEFAULT 0,
  payment_method text NOT NULL DEFAULT 'cash' CHECK (payment_method IN ('cash','cod','prepaid','credit')),
  payment_status text NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending','paid','collected','refunded')),
  assigned_agent_id uuid REFERENCES app_users(id) ON DELETE SET NULL,
  notes text,
  created_by uuid REFERENCES app_users(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  delivered_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_shipments_tracking ON shipments(tracking_number);
CREATE INDEX IF NOT EXISTS idx_shipments_status ON shipments(status);
CREATE INDEX IF NOT EXISTS idx_shipments_agent ON shipments(assigned_agent_id);
CREATE INDEX IF NOT EXISTS idx_shipments_created_at ON shipments(created_at);

ALTER TABLE shipments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_shipments" ON shipments;
CREATE POLICY "anon_select_shipments" ON shipments FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_shipments" ON shipments;
CREATE POLICY "anon_insert_shipments" ON shipments FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_shipments" ON shipments;
CREATE POLICY "anon_update_shipments" ON shipments FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_shipments" ON shipments;
CREATE POLICY "anon_delete_shipments" ON shipments FOR DELETE TO anon, authenticated USING (true);

-- =====================
-- SHIPMENT TIMELINE
-- =====================
CREATE TABLE IF NOT EXISTS shipment_timeline (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id uuid NOT NULL REFERENCES shipments(id) ON DELETE CASCADE,
  status text NOT NULL,
  note text,
  created_by_name text,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_timeline_shipment ON shipment_timeline(shipment_id);

ALTER TABLE shipment_timeline ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_timeline" ON shipment_timeline;
CREATE POLICY "anon_select_timeline" ON shipment_timeline FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_timeline" ON shipment_timeline;
CREATE POLICY "anon_insert_timeline" ON shipment_timeline FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_timeline" ON shipment_timeline;
CREATE POLICY "anon_update_timeline" ON shipment_timeline FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_timeline" ON shipment_timeline;
CREATE POLICY "anon_delete_timeline" ON shipment_timeline FOR DELETE TO anon, authenticated USING (true);

-- =====================
-- DELIVERY AGENTS
-- =====================
CREATE TABLE IF NOT EXISTS delivery_agents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid UNIQUE NOT NULL REFERENCES app_users(id) ON DELETE CASCADE,
  zone text,
  vehicle_type text DEFAULT 'motorcycle' CHECK (vehicle_type IN ('motorcycle','car','van','truck')),
  vehicle_plate text,
  is_available boolean NOT NULL DEFAULT true,
  last_lat numeric(10,7),
  last_lng numeric(10,7),
  total_deliveries integer NOT NULL DEFAULT 0,
  success_rate numeric(5,2) NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE delivery_agents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_agents" ON delivery_agents;
CREATE POLICY "anon_select_agents" ON delivery_agents FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_agents" ON delivery_agents;
CREATE POLICY "anon_insert_agents" ON delivery_agents FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_agents" ON delivery_agents;
CREATE POLICY "anon_update_agents" ON delivery_agents FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_agents" ON delivery_agents;
CREATE POLICY "anon_delete_agents" ON delivery_agents FOR DELETE TO anon, authenticated USING (true);

-- =====================
-- NOTIFICATIONS
-- =====================
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  message text NOT NULL,
  type text NOT NULL DEFAULT 'info' CHECK (type IN ('info','success','warning','error')),
  is_read boolean NOT NULL DEFAULT false,
  shipment_id uuid REFERENCES shipments(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(is_read);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_notifications" ON notifications;
CREATE POLICY "anon_select_notifications" ON notifications FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_notifications" ON notifications;
CREATE POLICY "anon_insert_notifications" ON notifications FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_notifications" ON notifications;
CREATE POLICY "anon_update_notifications" ON notifications FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_notifications" ON notifications;
CREATE POLICY "anon_delete_notifications" ON notifications FOR DELETE TO anon, authenticated USING (true);

-- =====================
-- INVOICES
-- =====================
CREATE TABLE IF NOT EXISTS invoices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_number text UNIQUE NOT NULL,
  shipment_id uuid REFERENCES shipments(id) ON DELETE SET NULL,
  amount numeric(10,2) NOT NULL DEFAULT 0,
  tax numeric(10,2) NOT NULL DEFAULT 0,
  total numeric(10,2) NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'unpaid' CHECK (status IN ('unpaid','paid','overdue','cancelled')),
  due_date date,
  paid_at timestamptz,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_invoices_shipment ON invoices(shipment_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);

ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "anon_select_invoices" ON invoices;
CREATE POLICY "anon_select_invoices" ON invoices FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "anon_insert_invoices" ON invoices;
CREATE POLICY "anon_insert_invoices" ON invoices FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "anon_update_invoices" ON invoices;
CREATE POLICY "anon_update_invoices" ON invoices FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "anon_delete_invoices" ON invoices;
CREATE POLICY "anon_delete_invoices" ON invoices FOR DELETE TO anon, authenticated USING (true);

-- =====================
-- SEED DATA
-- =====================
INSERT INTO app_users (full_name, email, phone, role) VALUES
  ('Ahmed Hassan', 'admin@swiftship.com', '+20-100-000-0001', 'admin'),
  ('Sara Khalil', 'manager@swiftship.com', '+20-100-000-0002', 'manager'),
  ('Omar Nabil', 'agent1@swiftship.com', '+20-100-000-0003', 'agent'),
  ('Rania Mostafa', 'agent2@swiftship.com', '+20-100-000-0004', 'agent'),
  ('Maged Fawzy', 'entry@swiftship.com', '+20-100-000-0005', 'data_entry'),
  ('Nour Ibrahim', 'cs@swiftship.com', '+20-100-000-0006', 'customer_service'),
  ('Tarek Saad', 'accountant@swiftship.com', '+20-100-000-0007', 'accountant')
ON CONFLICT (email) DO NOTHING;

-- Seed delivery agent profiles
INSERT INTO delivery_agents (user_id, zone, vehicle_type, vehicle_plate, is_available, total_deliveries, success_rate, last_lat, last_lng)
SELECT id, 'Cairo - Nasr City', 'motorcycle', 'ABC-1234', true, 148, 94.5, 30.0626, 31.3219
FROM app_users WHERE email = 'agent1@swiftship.com'
ON CONFLICT (user_id) DO NOTHING;

INSERT INTO delivery_agents (user_id, zone, vehicle_type, vehicle_plate, is_available, total_deliveries, success_rate, last_lat, last_lng)
SELECT id, 'Cairo - Maadi', 'car', 'XYZ-5678', true, 203, 97.0, 29.9602, 31.2569
FROM app_users WHERE email = 'agent2@swiftship.com'
ON CONFLICT (user_id) DO NOTHING;

-- Seed shipments
DO $$
DECLARE
  admin_id uuid;
  agent1_id uuid;
  agent2_id uuid;
  s1 uuid; s2 uuid; s3 uuid; s4 uuid; s5 uuid; s6 uuid; s7 uuid; s8 uuid;
BEGIN
  SELECT id INTO admin_id FROM app_users WHERE email = 'admin@swiftship.com';
  SELECT id INTO agent1_id FROM app_users WHERE email = 'agent1@swiftship.com';
  SELECT id INTO agent2_id FROM app_users WHERE email = 'agent2@swiftship.com';

  INSERT INTO shipments (tracking_number, status, sender_name, sender_phone, sender_address, recipient_name, recipient_phone, recipient_address, recipient_city, weight, cod_amount, shipping_cost, payment_method, payment_status, assigned_agent_id, created_by, created_at)
  VALUES ('SW-2024-001', 'delivered', 'Cairo Electronics', '+20-112-345-6789', '15 Tahrir Sq, Cairo', 'Mohamed Ali', '+20-109-876-5432', '22 Nile St, Giza', 'Giza', 2.5, 0, 45, 'prepaid', 'paid', agent1_id, admin_id, now() - interval '5 days')
  RETURNING id INTO s1;

  INSERT INTO shipments (tracking_number, status, sender_name, sender_phone, sender_address, recipient_name, recipient_phone, recipient_address, recipient_city, weight, cod_amount, shipping_cost, payment_method, payment_status, assigned_agent_id, created_by, created_at)
  VALUES ('SW-2024-002', 'out_for_delivery', 'Fashion Hub', '+20-111-222-3333', '5 Downtown Ave, Cairo', 'Layla Hassan', '+20-100-111-2222', '8 Garden City, Cairo', 'Cairo', 1.2, 350, 25, 'cod', 'pending', agent1_id, admin_id, now() - interval '1 day')
  RETURNING id INTO s2;

  INSERT INTO shipments (tracking_number, status, sender_name, sender_phone, sender_address, recipient_name, recipient_phone, recipient_address, recipient_city, weight, cod_amount, shipping_cost, payment_method, payment_status, assigned_agent_id, created_by, created_at)
  VALUES ('SW-2024-003', 'in_transit', 'TechWorld Store', '+20-115-777-8888', '10 Heliopolis Ave', 'Karim Samir', '+20-122-333-4444', '30 Mohandiseen, Giza', 'Giza', 3.8, 0, 60, 'prepaid', 'paid', agent2_id, admin_id, now() - interval '2 days')
  RETURNING id INTO s3;

  INSERT INTO shipments (tracking_number, status, sender_name, sender_phone, sender_address, recipient_name, recipient_phone, recipient_address, recipient_city, weight, cod_amount, shipping_cost, payment_method, payment_status, assigned_agent_id, created_by, created_at)
  VALUES ('SW-2024-004', 'pending', 'BookMart', '+20-106-999-0000', '3 Zamalek, Cairo', 'Nadia Fares', '+20-114-555-6666', '45 Helwan St', 'Cairo', 0.8, 120, 20, 'cod', 'pending', NULL, admin_id, now() - interval '3 hours')
  RETURNING id INTO s4;

  INSERT INTO shipments (tracking_number, status, sender_name, sender_phone, sender_address, recipient_name, recipient_phone, recipient_address, recipient_city, weight, cod_amount, shipping_cost, payment_method, payment_status, assigned_agent_id, created_by, created_at)
  VALUES ('SW-2024-005', 'delivered', 'Home Decor', '+20-101-234-5678', '7 Dokki, Giza', 'Samy Khalid', '+20-128-765-4321', '12 New Cairo', 'Cairo', 5.0, 0, 80, 'prepaid', 'paid', agent2_id, admin_id, now() - interval '3 days')
  RETURNING id INTO s5;

  INSERT INTO shipments (tracking_number, status, sender_name, sender_phone, sender_address, recipient_name, recipient_phone, recipient_address, recipient_city, weight, cod_amount, shipping_cost, payment_method, payment_status, assigned_agent_id, created_by, created_at)
  VALUES ('SW-2024-006', 'returned', 'SportZone', '+20-116-321-6549', '20 Nasr City', 'Amr Hosny', '+20-103-852-9637', '5 10th of Ramadan', 'Cairo', 2.0, 200, 35, 'cod', 'refunded', agent1_id, admin_id, now() - interval '4 days')
  RETURNING id INTO s6;

  INSERT INTO shipments (tracking_number, status, sender_name, sender_phone, sender_address, recipient_name, recipient_phone, recipient_address, recipient_city, weight, cod_amount, shipping_cost, payment_method, payment_status, assigned_agent_id, created_by, created_at)
  VALUES ('SW-2024-007', 'picked_up', 'Pharma Plus', '+20-117-456-7890', '33 Maadi Corniche', 'Hend Youssef', '+20-120-147-2589', '90 Shoubra', 'Cairo', 0.5, 0, 15, 'prepaid', 'paid', agent2_id, admin_id, now() - interval '6 hours')
  RETURNING id INTO s7;

  INSERT INTO shipments (tracking_number, status, sender_name, sender_phone, sender_address, recipient_name, recipient_phone, recipient_address, recipient_city, weight, cod_amount, shipping_cost, payment_method, payment_status, assigned_agent_id, created_by, created_at)
  VALUES ('SW-2024-008', 'failed', 'GiftBox', '+20-118-963-2580', '11 Imbaba', 'Wael Nasser', '+20-125-741-9630', '66 Ain Shams', 'Cairo', 1.5, 450, 30, 'cod', 'pending', agent1_id, admin_id, now() - interval '2 days')
  RETURNING id INTO s8;

  -- Timeline for s1 (delivered)
  INSERT INTO shipment_timeline (shipment_id, status, note, created_by_name, created_at) VALUES
    (s1, 'pending', 'Shipment created', 'Ahmed Hassan', now() - interval '5 days'),
    (s1, 'picked_up', 'Package picked up from sender', 'Omar Nabil', now() - interval '4 days 18 hours'),
    (s1, 'in_transit', 'Package arrived at sorting facility', 'System', now() - interval '4 days 12 hours'),
    (s1, 'out_for_delivery', 'Out for delivery with agent', 'Omar Nabil', now() - interval '4 days 8 hours'),
    (s1, 'delivered', 'Successfully delivered', 'Omar Nabil', now() - interval '4 days 2 hours');

  -- Timeline for s2
  INSERT INTO shipment_timeline (shipment_id, status, note, created_by_name, created_at) VALUES
    (s2, 'pending', 'Shipment created', 'Ahmed Hassan', now() - interval '1 day'),
    (s2, 'picked_up', 'Package picked up', 'Omar Nabil', now() - interval '20 hours'),
    (s2, 'in_transit', 'In transit to destination', 'System', now() - interval '14 hours'),
    (s2, 'out_for_delivery', 'Agent heading to recipient', 'Omar Nabil', now() - interval '2 hours');

  -- Timeline for s3
  INSERT INTO shipment_timeline (shipment_id, status, note, created_by_name, created_at) VALUES
    (s3, 'pending', 'Shipment created', 'Maged Fawzy', now() - interval '2 days'),
    (s3, 'picked_up', 'Package picked up', 'Rania Mostafa', now() - interval '1 day 22 hours'),
    (s3, 'in_transit', 'In transit', 'System', now() - interval '1 day 15 hours');

  -- Invoices
  INSERT INTO invoices (invoice_number, shipment_id, amount, tax, total, status, due_date, paid_at) VALUES
    ('INV-2024-001', s1, 45, 4.5, 49.5, 'paid', (now() - interval '4 days')::date, now() - interval '4 days'),
    ('INV-2024-002', s2, 25, 2.5, 27.5, 'unpaid', (now() + interval '7 days')::date, NULL),
    ('INV-2024-003', s3, 60, 6, 66, 'unpaid', (now() + interval '7 days')::date, NULL),
    ('INV-2024-004', s5, 80, 8, 88, 'paid', (now() - interval '2 days')::date, now() - interval '2 days');

  -- Notifications
  INSERT INTO notifications (title, message, type, is_read, shipment_id) VALUES
    ('New Shipment Created', 'Shipment SW-2024-004 has been created and is awaiting assignment.', 'info', false, s4),
    ('Shipment Delivered', 'SW-2024-001 was successfully delivered to Mohamed Ali.', 'success', false, s1),
    ('Delivery Failed', 'SW-2024-008 delivery attempt failed. Customer not available.', 'warning', false, s8),
    ('Out for Delivery', 'SW-2024-002 is now out for delivery with agent Omar Nabil.', 'info', true, s2),
    ('25 Shipments Today', 'Your team has completed 25 deliveries today.', 'success', true, NULL),
    ('Shipment Returned', 'SW-2024-006 has been returned by the customer.', 'error', false, s6);

END $$;
