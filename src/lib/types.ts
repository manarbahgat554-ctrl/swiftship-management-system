export type UserRole = 'admin' | 'manager' | 'data_entry' | 'agent' | 'customer_service' | 'accountant';

export type ShipmentStatus =
  | 'pending'
  | 'picked_up'
  | 'in_transit'
  | 'out_for_delivery'
  | 'delivered'
  | 'failed'
  | 'returned'
  | 'cancelled';

export type PaymentMethod = 'cash' | 'cod' | 'prepaid' | 'credit';
export type PaymentStatus = 'pending' | 'paid' | 'collected' | 'refunded';
export type InvoiceStatus = 'unpaid' | 'paid' | 'overdue' | 'cancelled';

export interface AppUser {
  id: string;
  full_name: string;
  email: string;
  phone: string | null;
  role: UserRole;
  avatar_url: string | null;
  is_active: boolean;
  created_at: string;
  invite_pending?: boolean;
  last_login?: string | null;
}

export interface Shipment {
  id: string;
  tracking_number: string;
  status: ShipmentStatus;
  sender_name: string;
  sender_phone: string;
  sender_address: string;
  recipient_name: string;
  recipient_phone: string;
  recipient_address: string;
  recipient_city: string;
  weight: number | null;
  dimensions: string | null;
  description: string | null;
  cod_amount: number;
  shipping_cost: number;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  assigned_agent_id: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  delivered_at: string | null;
  assigned_agent?: AppUser | null;
}

export interface TimelineEvent {
  id: string;
  shipment_id: string;
  status: string;
  note: string | null;
  created_by_name: string | null;
  created_at: string;
}

export interface DeliveryAgent {
  id: string;
  user_id: string;
  zone: string | null;
  vehicle_type: string;
  vehicle_plate: string | null;
  is_available: boolean;
  last_lat: number | null;
  last_lng: number | null;
  total_deliveries: number;
  success_rate: number;
  created_at: string;
  user?: AppUser;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  is_read: boolean;
  shipment_id: string | null;
  created_at: string;
}

export interface Invoice {
  id: string;
  invoice_number: string;
  shipment_id: string | null;
  amount: number;
  tax: number;
  total: number;
  status: InvoiceStatus;
  due_date: string | null;
  paid_at: string | null;
  created_at: string;
  shipment?: Shipment | null;
}
