import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus, Search, Filter, Download, Package, ChevronLeft, ChevronRight, RefreshCw
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { DotBadge, Badge } from '../components/ui/Badge';
import { STATUS_CONFIG, SHIPMENT_STATUSES, PAYMENT_METHOD_CONFIG } from '../lib/constants';
import { formatCurrency, formatDateTime, timeAgo } from '../lib/helpers';
import type { Shipment, ShipmentStatus } from '../lib/types';
import { NewShipmentModal } from '../components/shipments/NewShipmentModal';

const PAGE_SIZE = 15;

export function ShipmentsPage() {
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ShipmentStatus | 'all'>('all');
  const [page, setPage] = useState(0);
  const [total, setTotal] = useState(0);
  const [showNew, setShowNew] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    let query = supabase
      .from('shipments')
      .select('*, assigned_agent:assigned_agent_id(id, full_name, phone, role, email, is_active, avatar_url, created_at)', { count: 'exact' });

    if (search) {
      query = query.or(
        `tracking_number.ilike.%${search}%,recipient_name.ilike.%${search}%,sender_name.ilike.%${search}%`
      );
    }
    if (statusFilter !== 'all') {
      query = query.eq('status', statusFilter);
    }

    const { data, count, error } = await query
      .order('created_at', { ascending: false })
      .range(page * PAGE_SIZE, (page + 1) * PAGE_SIZE - 1);

    if (!error) {
      setShipments(data ?? []);
      setTotal(count ?? 0);
    }
    setLoading(false);
  }, [search, statusFilter, page]);

  useEffect(() => { load(); }, [load]);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">{total} shipments total</h2>
          <p className="text-sm text-slate-500 mt-0.5">Manage and track all shipments</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={load}>
            <RefreshCw size={14} />
            Refresh
          </Button>
          <Button size="sm" onClick={() => setShowNew(true)}>
            <Plus size={14} />
            New Shipment
          </Button>
        </div>
      </div>

      {/* Filters */}
      <Card className="py-3.5 px-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={e => { setSearch(e.target.value); setPage(0); }}
              placeholder="Search by tracking number, name..."
              className="w-full pl-9 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all"
            />
          </div>
          <div className="flex items-center gap-2">
            <Filter size={14} className="text-slate-400" />
            <select
              value={statusFilter}
              onChange={e => { setStatusFilter(e.target.value as ShipmentStatus | 'all'); setPage(0); }}
              className="text-sm border border-slate-200 rounded-lg px-3 py-2 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Statuses</option>
              {SHIPMENT_STATUSES.map(s => (
                <option key={s} value={s}>{STATUS_CONFIG[s].label}</option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      {/* Table */}
      <Card padding={false}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/60">
                <th className="text-left px-5 py-3.5 font-semibold text-slate-600 text-xs uppercase tracking-wide">Tracking</th>
                <th className="text-left px-4 py-3.5 font-semibold text-slate-600 text-xs uppercase tracking-wide">Recipient</th>
                <th className="text-left px-4 py-3.5 font-semibold text-slate-600 text-xs uppercase tracking-wide hidden md:table-cell">Sender</th>
                <th className="text-left px-4 py-3.5 font-semibold text-slate-600 text-xs uppercase tracking-wide">Status</th>
                <th className="text-left px-4 py-3.5 font-semibold text-slate-600 text-xs uppercase tracking-wide hidden lg:table-cell">Payment</th>
                <th className="text-left px-4 py-3.5 font-semibold text-slate-600 text-xs uppercase tracking-wide hidden xl:table-cell">Agent</th>
                <th className="text-right px-5 py-3.5 font-semibold text-slate-600 text-xs uppercase tracking-wide">Cost</th>
                <th className="text-left px-4 py-3.5 font-semibold text-slate-600 text-xs uppercase tracking-wide hidden xl:table-cell">Created</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-5 py-16 text-center">
                    <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
                  </td>
                </tr>
              ) : shipments.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-16 text-center">
                    <Package size={36} className="mx-auto text-slate-300 mb-2" />
                    <p className="text-slate-500">No shipments found</p>
                  </td>
                </tr>
              ) : shipments.map(s => {
                const cfg = STATUS_CONFIG[s.status];
                const paymentCfg = PAYMENT_METHOD_CONFIG[s.payment_method];
                return (
                  <tr key={s.id} className="border-b border-slate-50 hover:bg-slate-50/60 transition-colors">
                    <td className="px-5 py-3.5">
                      <Link to={`/shipments/${s.id}`} className="font-semibold text-blue-600 hover:text-blue-700 hover:underline text-sm">
                        {s.tracking_number}
                      </Link>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="font-medium text-slate-900">{s.recipient_name}</div>
                      <div className="text-xs text-slate-500">{s.recipient_city}</div>
                    </td>
                    <td className="px-4 py-3.5 hidden md:table-cell">
                      <div className="font-medium text-slate-900">{s.sender_name}</div>
                      <div className="text-xs text-slate-500">{s.sender_phone}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <DotBadge {...cfg} label={cfg.label} size="sm" />
                    </td>
                    <td className="px-4 py-3.5 hidden lg:table-cell">
                      <Badge className={paymentCfg.color} size="sm">{paymentCfg.label}</Badge>
                      {s.cod_amount > 0 && (
                        <div className="text-xs text-slate-500 mt-0.5">COD: {formatCurrency(s.cod_amount)}</div>
                      )}
                    </td>
                    <td className="px-4 py-3.5 hidden xl:table-cell text-sm text-slate-600">
                      {(s.assigned_agent as any)?.full_name ?? <span className="text-slate-400 italic">Unassigned</span>}
                    </td>
                    <td className="px-5 py-3.5 text-right font-semibold text-slate-900">
                      {formatCurrency(s.shipping_cost)}
                    </td>
                    <td className="px-4 py-3.5 hidden xl:table-cell text-xs text-slate-400">
                      {timeAgo(s.created_at)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-3 border-t border-slate-100 bg-slate-50/50">
            <p className="text-sm text-slate-500">
              Showing {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, total)} of {total}
            </p>
            <div className="flex items-center gap-1">
              <Button variant="ghost" size="sm" onClick={() => setPage(p => p - 1)} disabled={page === 0}>
                <ChevronLeft size={14} />
              </Button>
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + Math.max(0, page - 2)).map(p => (
                <button
                  key={p}
                  onClick={() => setPage(p)}
                  className={`w-8 h-8 text-sm rounded-lg font-medium transition-colors ${
                    p === page
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {p + 1}
                </button>
              ))}
              <Button variant="ghost" size="sm" onClick={() => setPage(p => p + 1)} disabled={page >= totalPages - 1}>
                <ChevronRight size={14} />
              </Button>
            </div>
          </div>
        )}
      </Card>

      <NewShipmentModal open={showNew} onClose={() => setShowNew(false)} onCreated={load} />
    </div>
  );
}
