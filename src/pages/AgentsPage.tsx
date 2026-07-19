import React, { useEffect, useState } from 'react';
import {
  Truck, MapPin, Package, Star, Phone, CheckCircle, AlertTriangle, Clock
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge, DotBadge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { Select } from '../components/ui/Input';
import { STATUS_CONFIG } from '../lib/constants';
import { formatNumber } from '../lib/helpers';
import type { DeliveryAgent, Shipment, ShipmentStatus } from '../lib/types';
import { useApp } from '../context/AppContext';

export function AgentsPage() {
  const { refreshUnread } = useApp();
  const [agents, setAgents] = useState<DeliveryAgent[]>([]);
  const [agentShipments, setAgentShipments] = useState<Record<string, Shipment[]>>({});
  const [selectedAgent, setSelectedAgent] = useState<DeliveryAgent | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    const { data: agentData } = await supabase
      .from('delivery_agents')
      .select('*, user:user_id(*)')
      .order('total_deliveries', { ascending: false });

    if (agentData) {
      setAgents(agentData);
      const ids = agentData.map(a => a.user_id);
      if (ids.length > 0) {
        const { data: ships } = await supabase
          .from('shipments')
          .select('*')
          .in('assigned_agent_id', ids)
          .not('status', 'in', '(delivered,returned,cancelled)')
          .order('created_at', { ascending: false });
        const map: Record<string, Shipment[]> = {};
        for (const s of ships ?? []) {
          if (!s.assigned_agent_id) continue;
          map[s.assigned_agent_id] = [...(map[s.assigned_agent_id] ?? []), s];
        }
        setAgentShipments(map);
      }
    }
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const handleStatusUpdate = async (shipment: Shipment, newStatus: ShipmentStatus) => {
    await supabase.from('shipments').update({ status: newStatus, updated_at: new Date().toISOString() }).eq('id', shipment.id);
    await supabase.from('shipment_timeline').insert({
      shipment_id: shipment.id,
      status: newStatus,
      note: STATUS_CONFIG[newStatus].label,
      created_by_name: (selectedAgent as any)?.user?.full_name ?? 'Agent',
    });
    await supabase.from('notifications').insert({
      title: STATUS_CONFIG[newStatus].label,
      message: `Shipment ${shipment.tracking_number}: ${STATUS_CONFIG[newStatus].label}`,
      type: newStatus === 'delivered' ? 'success' : 'warning',
      shipment_id: shipment.id,
    });
    await refreshUnread();
    load();
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">{agents.length} Delivery Agents</h2>
          <p className="text-sm text-slate-500 mt-0.5">Monitor agent performance and assignments</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        {agents.map(agent => {
          const user = (agent as any).user;
          const activeShips = agentShipments[agent.user_id] ?? [];
          const initials = user?.full_name?.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase() ?? 'AG';

          return (
            <Card key={agent.id} padding={false} className="overflow-hidden">
              {/* Header */}
              <div className="bg-gradient-to-br from-slate-800 to-slate-900 p-5">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-xl bg-blue-500 flex items-center justify-center text-white font-bold text-lg">
                      {initials}
                    </div>
                    <div>
                      <p className="font-semibold text-white">{user?.full_name}</p>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <Phone size={11} className="text-slate-400" />
                        <span className="text-xs text-slate-400">{user?.phone}</span>
                      </div>
                    </div>
                  </div>
                  <div className={`w-2.5 h-2.5 rounded-full mt-1 ${agent.is_available ? 'bg-emerald-400' : 'bg-slate-500'}`} />
                </div>
              </div>

              {/* Stats */}
              <div className="grid grid-cols-3 divide-x divide-slate-100 border-b border-slate-100">
                {[
                  { label: 'Deliveries', value: formatNumber(agent.total_deliveries) },
                  { label: 'Success Rate', value: `${agent.success_rate}%` },
                  { label: 'Active', value: activeShips.length.toString() },
                ].map(stat => (
                  <div key={stat.label} className="p-3 text-center">
                    <p className="text-base font-bold text-slate-900">{stat.value}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5">{stat.label}</p>
                  </div>
                ))}
              </div>

              {/* Info */}
              <div className="p-4 space-y-2">
                <div className="flex items-center gap-2 text-sm">
                  <MapPin size={13} className="text-slate-400" />
                  <span className="text-slate-600">{agent.zone ?? 'No zone assigned'}</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <Truck size={13} className="text-slate-400" />
                  <span className="text-slate-600 capitalize">{agent.vehicle_type} · {agent.vehicle_plate ?? '—'}</span>
                </div>
              </div>

              {/* Active shipments */}
              {activeShips.length > 0 && (
                <div className="px-4 pb-3">
                  <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">Active Shipments</p>
                  <div className="space-y-1.5">
                    {activeShips.slice(0, 3).map(s => {
                      const cfg = STATUS_CONFIG[s.status];
                      return (
                        <div key={s.id} className="flex items-center justify-between bg-slate-50 rounded-lg px-3 py-2">
                          <div>
                            <span className="text-xs font-semibold text-slate-800">{s.tracking_number}</span>
                            <span className="text-xs text-slate-500 ml-2">{s.recipient_city}</span>
                          </div>
                          <DotBadge {...cfg} label={cfg.label} size="sm" />
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="px-4 pb-4">
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => setSelectedAgent(agent)}
                >
                  <Package size={13} />
                  Manage Deliveries
                </Button>
              </div>
            </Card>
          );
        })}
      </div>

      {/* Agent delivery management modal */}
      <Modal
        open={!!selectedAgent}
        onClose={() => setSelectedAgent(null)}
        title={`${(selectedAgent as any)?.user?.full_name ?? 'Agent'} — Deliveries`}
        size="xl"
      >
        {selectedAgent && (
          <AgentDeliveryManager
            agent={selectedAgent}
            shipments={agentShipments[selectedAgent.user_id] ?? []}
            onUpdate={handleStatusUpdate}
          />
        )}
      </Modal>
    </div>
  );
}

function AgentDeliveryManager({
  agent, shipments, onUpdate
}: {
  agent: DeliveryAgent;
  shipments: Shipment[];
  onUpdate: (s: Shipment, status: ShipmentStatus) => Promise<void>;
}) {
  const [updating, setUpdating] = useState<string | null>(null);

  if (shipments.length === 0) {
    return (
      <div className="text-center py-12 text-slate-400">
        <Package size={36} className="mx-auto mb-2 text-slate-300" />
        <p>No active shipments assigned.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {shipments.map(s => {
        const cfg = STATUS_CONFIG[s.status];
        return (
          <div key={s.id} className="flex items-center gap-4 p-4 border border-slate-200 rounded-xl hover:border-slate-300 transition-colors">
            <div className="w-10 h-10 bg-blue-50 rounded-lg flex items-center justify-center shrink-0">
              <Package size={18} className="text-blue-600" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-900 text-sm">{s.tracking_number}</span>
                <DotBadge {...cfg} label={cfg.label} size="sm" />
              </div>
              <p className="text-xs text-slate-500 mt-0.5">{s.recipient_name} · {s.recipient_address}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button
                variant="secondary"
                size="sm"
                loading={updating === s.id + 'out'}
                onClick={async () => {
                  setUpdating(s.id + 'out');
                  await onUpdate(s, 'out_for_delivery');
                  setUpdating(null);
                }}
                disabled={s.status === 'out_for_delivery'}
              >
                <Truck size={13} />
                Start
              </Button>
              <Button
                size="sm"
                loading={updating === s.id + 'del'}
                onClick={async () => {
                  setUpdating(s.id + 'del');
                  await onUpdate(s, 'delivered');
                  setUpdating(null);
                }}
                disabled={updating !== null}
              >
                <CheckCircle size={13} />
                Delivered
              </Button>
              <Button
                variant="danger"
                size="sm"
                loading={updating === s.id + 'fail'}
                onClick={async () => {
                  setUpdating(s.id + 'fail');
                  await onUpdate(s, 'failed');
                  setUpdating(null);
                }}
              >
                <AlertTriangle size={13} />
                Failed
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
