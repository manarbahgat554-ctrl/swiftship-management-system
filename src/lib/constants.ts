import type { ShipmentStatus, PaymentMethod, PaymentStatus, InvoiceStatus, UserRole } from './types';

export const STATUS_CONFIG: Record<ShipmentStatus, { label: string; color: string; bg: string; text: string; dot: string }> = {
  pending: { label: 'Pending', color: 'amber', bg: 'bg-amber-50', text: 'text-amber-700', dot: 'bg-amber-500' },
  picked_up: { label: 'Picked Up', color: 'blue', bg: 'bg-blue-50', text: 'text-blue-700', dot: 'bg-blue-500' },
  in_transit: { label: 'In Transit', color: 'cyan', bg: 'bg-cyan-50', text: 'text-cyan-700', dot: 'bg-cyan-500' },
  out_for_delivery: { label: 'Out for Delivery', color: 'violet', bg: 'bg-violet-50', text: 'text-violet-700', dot: 'bg-violet-500' },
  delivered: { label: 'Delivered', color: 'emerald', bg: 'bg-emerald-50', text: 'text-emerald-700', dot: 'bg-emerald-500' },
  failed: { label: 'Failed', color: 'rose', bg: 'bg-rose-50', text: 'text-rose-700', dot: 'bg-rose-500' },
  returned: { label: 'Returned', color: 'orange', bg: 'bg-orange-50', text: 'text-orange-700', dot: 'bg-orange-500' },
  cancelled: { label: 'Cancelled', color: 'slate', bg: 'bg-slate-100', text: 'text-slate-600', dot: 'bg-slate-400' },
};

export const PAYMENT_METHOD_CONFIG: Record<PaymentMethod, { label: string; color: string }> = {
  cash: { label: 'Cash', color: 'bg-slate-100 text-slate-700' },
  cod: { label: 'COD', color: 'bg-amber-100 text-amber-700' },
  prepaid: { label: 'Prepaid', color: 'bg-emerald-100 text-emerald-700' },
  credit: { label: 'Credit', color: 'bg-blue-100 text-blue-700' },
};

export const PAYMENT_STATUS_CONFIG: Record<PaymentStatus, { label: string; color: string }> = {
  pending: { label: 'Pending', color: 'bg-amber-100 text-amber-700' },
  paid: { label: 'Paid', color: 'bg-emerald-100 text-emerald-700' },
  collected: { label: 'Collected', color: 'bg-blue-100 text-blue-700' },
  refunded: { label: 'Refunded', color: 'bg-rose-100 text-rose-700' },
};

export const INVOICE_STATUS_CONFIG: Record<InvoiceStatus, { label: string; color: string }> = {
  unpaid: { label: 'Unpaid', color: 'bg-amber-100 text-amber-700' },
  paid: { label: 'Paid', color: 'bg-emerald-100 text-emerald-700' },
  overdue: { label: 'Overdue', color: 'bg-rose-100 text-rose-700' },
  cancelled: { label: 'Cancelled', color: 'bg-slate-100 text-slate-600' },
};

export const ROLE_CONFIG: Record<UserRole, { label: string; color: string }> = {
  admin: { label: 'Administrator', color: 'bg-blue-100 text-blue-700' },
  manager: { label: 'Manager', color: 'bg-cyan-100 text-cyan-700' },
  data_entry: { label: 'Data Entry', color: 'bg-slate-100 text-slate-700' },
  agent: { label: 'Delivery Agent', color: 'bg-emerald-100 text-emerald-700' },
  customer_service: { label: 'Customer Service', color: 'bg-amber-100 text-amber-700' },
  accountant: { label: 'Accountant', color: 'bg-violet-100 text-violet-700' },
};

export const SHIPMENT_STATUSES: ShipmentStatus[] = [
  'pending', 'picked_up', 'in_transit', 'out_for_delivery', 'delivered', 'failed', 'returned', 'cancelled'
];

export const STATUS_FLOW: { status: ShipmentStatus; label: string; description: string }[] = [
  { status: 'pending', label: 'Pending', description: 'Shipment created, awaiting pickup' },
  { status: 'picked_up', label: 'Picked Up', description: 'Package collected from sender' },
  { status: 'in_transit', label: 'In Transit', description: 'Moving through the network' },
  { status: 'out_for_delivery', label: 'Out for Delivery', description: 'Agent heading to recipient' },
  { status: 'delivered', label: 'Delivered', description: 'Successfully delivered' },
];

export const NOTIFICATION_TYPE_CONFIG = {
  info: { color: 'text-blue-600', bg: 'bg-blue-50', icon: 'Info' },
  success: { color: 'text-emerald-600', bg: 'bg-emerald-50', icon: 'CheckCircle' },
  warning: { color: 'text-amber-600', bg: 'bg-amber-50', icon: 'AlertTriangle' },
  error: { color: 'text-rose-600', bg: 'bg-rose-50', icon: 'XCircle' },
};
