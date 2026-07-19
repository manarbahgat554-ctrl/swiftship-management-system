import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Package, ArrowLeft, MapPin, Phone, User, Clock, Edit3,
  CheckCircle, Truck, AlertTriangle, FileText, RefreshCw
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { DotBadge, Badge } from '../components/ui/Badge';
import { Select } from '../components/ui/Input';
import { Modal } from '../components/ui/Modal';
import {
  STATUS_CONFIG, SHIPMENT_STATUSES, PAYMENT_METHOD_CONFIG, PAYMENT_STATUS_CONFIG
} from '../lib/constants';
import { formatCurrency, formatDateTime, timeAgo } from '../lib/helpers';
import type { Shipment, TimelineEvent, AppUser, ShipmentStatus } from '../lib/types';
import { InvoiceModal } from '../components/invoices/InvoiceModal';
import { useApp } from '../context/AppContext';

export function ShipmentDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { users, currentUser, refreshUnread } = useApp();
  const agents = users.filter(u => u.role === 'agent');

  const [shipment, setShipment] = useState<Shipment | null>(null);
  const [timeline, setTimeline] = useState<TimelineEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [showStatusModal, setShowStatusModal] = useState(false);
  const [showInvoice, setShowInvoice] = useState(false);
  const [newStatus, setNewStatus] = useState<ShipmentStatus>('pending');
  const [statusNote, setStatusNote] = useState('');
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const load = async () => {
    if (!id) return;
    setLoading(true);
    const [{ data: s }, { data: t }] = await Promise.all([
      supabase.from('shipments').select('*, assigned_agent:assigned_agent_id(*)').eq('id', id).maybeSingle(),
      supabase.from('shipment_timeline').select('*').eq('shipment_id', id).order('created_at', { ascending: true }),
    ]);
    setShipment(s);
    setTimeline(t ?? []);
    if (s) setNewStatus(s.status);
    setLoading(false);
  };

  useEffect(() => { load(); }, [id]);

  const handleStatusUpdate = async () => {
    if (!shipment) return;
    setUpdatingStatus(true);
    const updates: Record<string, unknown> = {
      status: newStatus,
      updated_at: new Date().toISOString(),
    };
    if (newStatus === 'delivered') {
      updates.delivered_at = new Date().toISOString();
      updates.payment_status = shipment.payment_method === 'cod' ? 'collected' : 'paid';
    }

    await supabase.from('shipments').update(updates).eq('id', shipment.id);
    await supabase.from('shipment_timeline').insert({
      shipment_id: shipment.id,
      status: newStatus,
      note: statusNote || STATUS_CONFIG[newStatus].label,
      created_by_name: currentUser?.full_name ?? 'System',
    });

    const notifMessages: Partial<Record<ShipmentStatus, string>> = {
      out_for_delivery: `Shipment ${shipment.tracking_number} is out for delivery.`,
      delivered: `Shipment ${shipment.tracking_number} was successfully delivered.`,
      failed: `Delivery attempt failed for ${shipment.tracking_number}.`,
      returned: `Shipment ${shipment.tracking_number} has been returned.`,
    };
    if (notifMessages[newStatus]) {
      await supabase.from('notifications').insert({
        title: STATUS_CONFIG[newStatus].label,
        message: notifMessages[newStatus],
        type: newStatus === 'delivered' ? 'success' : newStatus === 'failed' ? 'warning' : 'info',
        shipment_id: shipment.id,
      });
      await refreshUnread();
    }

    setShowStatusModal(false);
    setStatusNote('');
    load();
    setUpdatingStatus(false);
  };

  const handleAssignAgent = async (agentId: string) => {
    if (!shipment) return;
    await supabase.from('shipments').update({ assigned_agent_id: agentId || null }).eq('id', shipment.id);
    load();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!shipment) {
    return (
      <div className="text-center py-20">
        <Package size={48} className="mx-auto text-slate-300 mb-3" />
        <p className="text-slate-500">Shipment not found.</p>
        <Link to="/shipments" className="text-blue-600 text-sm hover:underline mt-2 inline-block">Back to list</Link>
      </div>
    );
  }

  const cfg = STATUS_CONFIG[shipment.status];
  const agent = shipment.assigned_agent as AppUser | null;

  const ORDERED_STATUSES: ShipmentStatus[] = ['pending', 'picked_up', 'in_transit', 'out_for_delivery', 'delivered'];
  const currentFlowIndex = ORDERED_STATUSES.indexOf(shipment.status);

  return (
    <div className="space-y-5 max-w-6xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link to="/shipments" className="p-2 rounded-lg text-slate-500 hover:text-slate-700 hover:bg-slate-100 transition-colors">
            <ArrowLeft size={18} />
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h2 className="text-xl font-bold text-slate-900">{shipment.tracking_number}</h2>
              <DotBadge {...cfg} label={cfg.label} />
            </div>
            <p className="text-sm text-slate-500 mt-0.5">Created {formatDateTime(shipment.created_at)}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setShowInvoice(true)}>
            <FileText size={14} />
            Invoice / PDF
          </Button>
          <Button size="sm" onClick={() => { setShowStatusModal(true); }}>
            <Edit3 size={14} />
            Update Status
          </Button>
        </div>
      </div>

      {/* Progress bar */}
      {!['failed', 'returned', 'cancelled'].includes(shipment.status) && (
        <Card>
          <div className="flex items-center gap-0">
            {ORDERED_STATUSES.map((s, i) => {
              const isActive = i <= currentFlowIndex;
              const isCurrent = i === currentFlowIndex;
              const scfg = STATUS_CONFIG[s];
              return (
                <React.Fragment key={s}>
                  <div className="flex flex-col items-center gap-1.5 flex-1 min-w-0">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${
                      isCurrent ? 'bg-blue-600 text-white ring-4 ring-blue-100' :
                      isActive ? 'bg-blue-600 text-white' :
                      'bg-slate-100 text-slate-400'
                    }`}>
                      {isActive && !isCurrent ? <CheckCircle size={16} /> : i + 1}
                    </div>
                    <span className={`text-xs font-medium text-center leading-tight ${isActive ? 'text-slate-900' : 'text-slate-400'}`}>
                      {scfg.label}
                    </span>
                  </div>
                  {i < ORDERED_STATUSES.length - 1 && (
                    <div className={`flex-1 h-0.5 mx-1 mt-[-18px] ${isActive && i < currentFlowIndex ? 'bg-blue-600' : 'bg-slate-200'}`} />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left: details */}
        <div className="lg:col-span-2 space-y-5">
          {/* Sender / Recipient */}
          <Card>
            <div className="grid grid-cols-2 gap-6">
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Sender</p>
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-sm">
                    <User size={14} className="text-slate-400" />
                    <span className="font-medium text-slate-900">{shipment.sender_name}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Phone size={14} className="text-slate-400" />
                    <span className="text-slate-600">{shipment.sender_phone}</span>
                  </div>
                  <div className="flex items-start gap-2 text-sm">
                    <MapPin size={14} className="text-slate-400 mt-0.5 shrink-0" />
                    <span className="text-slate-600">{shipment.sender_address}</span>
                  </div>
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Recipient</p>
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-sm">
                    <User size={14} className="text-slate-400" />
                    <span className="font-medium text-slate-900">{shipment.recipient_name}</span>
                  </div>
                  <div className="flex items-center gap-2 text-sm">
                    <Phone size={14} className="text-slate-400" />
                    <span className="text-slate-600">{shipment.recipient_phone}</span>
                  </div>
                  <div className="flex items-start gap-2 text-sm">
                    <MapPin size={14} className="text-slate-400 mt-0.5 shrink-0" />
                    <span className="text-slate-600">{shipment.recipient_address}, {shipment.recipient_city}</span>
                  </div>
                </div>
              </div>
            </div>
          </Card>

          {/* Package info */}
          <Card>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-3">Package Details</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {[
                { label: 'Weight', value: shipment.weight ? `${shipment.weight} kg` : '—' },
                { label: 'Dimensions', value: shipment.dimensions ?? '—' },
                { label: 'Description', value: shipment.description ?? '—' },
                { label: 'Notes', value: shipment.notes ?? '—' },
              ].map(item => (
                <div key={item.label}>
                  <p className="text-xs text-slate-400">{item.label}</p>
                  <p className="text-sm text-slate-800 font-medium mt-0.5">{item.value}</p>
                </div>
              ))}
            </div>
          </Card>

          {/* Payment */}
          <Card>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-3">Payment</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <p className="text-xs text-slate-400">Method</p>
                <Badge className={PAYMENT_METHOD_CONFIG[shipment.payment_method].color} size="sm">
                  {PAYMENT_METHOD_CONFIG[shipment.payment_method].label}
                </Badge>
              </div>
              <div>
                <p className="text-xs text-slate-400">Status</p>
                <Badge className={PAYMENT_STATUS_CONFIG[shipment.payment_status].color} size="sm">
                  {PAYMENT_STATUS_CONFIG[shipment.payment_status].label}
                </Badge>
              </div>
              <div>
                <p className="text-xs text-slate-400">COD Amount</p>
                <p className="text-sm font-bold text-slate-900 mt-0.5">{formatCurrency(shipment.cod_amount)}</p>
              </div>
              <div>
                <p className="text-xs text-slate-400">Shipping Cost</p>
                <p className="text-sm font-bold text-slate-900 mt-0.5">{formatCurrency(shipment.shipping_cost)}</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Right: timeline + agent */}
        <div className="space-y-5">
          {/* Agent */}
          <Card>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-3">Delivery Agent</p>
            {agent ? (
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-full bg-emerald-500 flex items-center justify-center text-white font-bold text-sm shrink-0">
                  {agent.full_name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900">{agent.full_name}</p>
                  <p className="text-xs text-slate-500">{agent.phone}</p>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-slate-400 mb-3">
                <Truck size={16} />
                <span className="text-sm italic">No agent assigned</span>
              </div>
            )}
            <Select
              value={shipment.assigned_agent_id ?? ''}
              onChange={e => handleAssignAgent(e.target.value)}
              label="Change Agent"
            >
              <option value="">Unassigned</option>
              {agents.map(a => (
                <option key={a.id} value={a.id}>{a.full_name}</option>
              ))}
            </Select>
          </Card>

          {/* Timeline */}
          <Card>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-4">Timeline</p>
            <div className="relative">
              <div className="absolute left-3 top-0 bottom-0 w-px bg-slate-100" />
              <div className="space-y-4">
                {timeline.map((event, i) => {
                  const eCfg = STATUS_CONFIG[event.status as ShipmentStatus] ?? { dot: 'bg-slate-400', label: event.status };
                  const isLast = i === timeline.length - 1;
                  return (
                    <div key={event.id} className="flex items-start gap-3 relative pl-6">
                      <div className={`absolute left-1.5 w-3 h-3 rounded-full border-2 border-white ${eCfg.dot} shrink-0 mt-0.5`} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className={`text-xs font-semibold ${isLast ? 'text-blue-700' : 'text-slate-700'}`}>
                            {eCfg.label}
                          </span>
                          <span className="text-[11px] text-slate-400 shrink-0">{timeAgo(event.created_at)}</span>
                        </div>
                        {event.note && <p className="text-xs text-slate-500 mt-0.5">{event.note}</p>}
                        {event.created_by_name && (
                          <p className="text-[11px] text-slate-400 mt-0.5">by {event.created_by_name}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Status update modal */}
      <Modal open={showStatusModal} onClose={() => setShowStatusModal(false)} title="Update Shipment Status" size="sm">
        <div className="space-y-4">
          <Select
            label="New Status"
            value={newStatus}
            onChange={e => setNewStatus(e.target.value as ShipmentStatus)}
          >
            {SHIPMENT_STATUSES.map(s => (
              <option key={s} value={s}>{STATUS_CONFIG[s].label}</option>
            ))}
          </Select>
          <div>
            <label className="text-sm font-medium text-slate-700 block mb-1">Note (optional)</label>
            <textarea
              value={statusNote}
              onChange={e => setStatusNote(e.target.value)}
              placeholder="Add a note about this status change..."
              rows={3}
              className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div className="flex gap-3 pt-1">
            <Button variant="outline" onClick={() => setShowStatusModal(false)} className="flex-1">Cancel</Button>
            <Button onClick={handleStatusUpdate} loading={updatingStatus} className="flex-1">
              Update Status
            </Button>
          </div>
        </div>
      </Modal>

      <InvoiceModal open={showInvoice} onClose={() => setShowInvoice(false)} shipment={shipment} />
    </div>
  );
}
