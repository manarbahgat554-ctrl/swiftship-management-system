import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Package, CheckCircle, Truck, AlertTriangle, TrendingUp,
  TrendingDown, Clock, ArrowRight, DollarSign, RotateCcw
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell, Legend
} from 'recharts';
import { supabase } from '../lib/supabase';
import { Card } from '../components/ui/Card';
import { DotBadge } from '../components/ui/Badge';
import { STATUS_CONFIG } from '../lib/constants';
import { formatCurrency, formatDateTime, timeAgo } from '../lib/helpers';
import type { Shipment, Notification } from '../lib/types';

interface KPI {
  label: string;
  value: string | number;
  sub: string;
  icon: React.ElementType;
  color: string;
  bg: string;
  trend?: number;
}

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

export function Dashboard() {
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const [{ data: s }, { data: n }] = await Promise.all([
        supabase.from('shipments').select('*').order('created_at', { ascending: false }),
        supabase.from('notifications').select('*').order('created_at', { ascending: false }).limit(6),
      ]);
      setShipments(s ?? []);
      setNotifications(n ?? []);
      setLoading(false);
    };
    load();
  }, []);

  const counts = {
    total: shipments.length,
    delivered: shipments.filter(s => s.status === 'delivered').length,
    pending: shipments.filter(s => s.status === 'pending').length,
    inTransit: shipments.filter(s => ['picked_up', 'in_transit', 'out_for_delivery'].includes(s.status)).length,
    failed: shipments.filter(s => s.status === 'failed').length,
    returned: shipments.filter(s => s.status === 'returned').length,
  };

  const totalRevenue = shipments
    .filter(s => s.payment_status === 'paid' || s.payment_status === 'collected')
    .reduce((sum, s) => sum + (s.shipping_cost || 0), 0);

  const successRate = counts.total > 0
    ? Math.round((counts.delivered / counts.total) * 100)
    : 0;

  const kpis: KPI[] = [
    {
      label: 'Total Shipments',
      value: counts.total,
      sub: 'All time',
      icon: Package,
      color: 'text-blue-600',
      bg: 'bg-blue-50',
      trend: 12,
    },
    {
      label: 'Delivered',
      value: counts.delivered,
      sub: `${successRate}% success rate`,
      icon: CheckCircle,
      color: 'text-emerald-600',
      bg: 'bg-emerald-50',
      trend: 8,
    },
    {
      label: 'In Transit',
      value: counts.inTransit,
      sub: 'Active deliveries',
      icon: Truck,
      color: 'text-cyan-600',
      bg: 'bg-cyan-50',
    },
    {
      label: 'Total Revenue',
      value: formatCurrency(totalRevenue),
      sub: 'Collected payments',
      icon: DollarSign,
      color: 'text-violet-600',
      bg: 'bg-violet-50',
      trend: 5,
    },
    {
      label: 'Pending',
      value: counts.pending,
      sub: 'Awaiting pickup',
      icon: Clock,
      color: 'text-amber-600',
      bg: 'bg-amber-50',
    },
    {
      label: 'Returns',
      value: counts.returned + counts.failed,
      sub: 'Failed + returned',
      icon: RotateCcw,
      color: 'text-rose-600',
      bg: 'bg-rose-50',
      trend: -3,
    },
  ];

  // Chart data from shipments
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const label = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    const dayShipments = shipments.filter(s => {
      const sd = new Date(s.created_at);
      return sd.toDateString() === d.toDateString();
    });
    return {
      date: label,
      created: dayShipments.length,
      delivered: dayShipments.filter(s => s.status === 'delivered').length,
    };
  });

  const statusDist = Object.entries(STATUS_CONFIG).map(([key, cfg]) => ({
    name: cfg.label,
    value: shipments.filter(s => s.status === key).length,
  })).filter(d => d.value > 0);

  const cityData = Object.entries(
    shipments.reduce<Record<string, number>>((acc, s) => {
      const city = s.recipient_city || 'Unknown';
      acc[city] = (acc[city] || 0) + 1;
      return acc;
    }, {})
  ).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([city, count]) => ({ city, count }));

  const recentShipments = shipments.slice(0, 6);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpis.map(kpi => (
          <Card key={kpi.label} className="relative overflow-hidden">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-medium text-slate-500">{kpi.label}</p>
                <p className="text-2xl font-bold text-slate-900 mt-1 leading-none">{kpi.value}</p>
                <p className="text-xs text-slate-500 mt-1.5">{kpi.sub}</p>
              </div>
              <div className={`w-9 h-9 rounded-xl ${kpi.bg} flex items-center justify-center shrink-0`}>
                <kpi.icon size={18} className={kpi.color} />
              </div>
            </div>
            {kpi.trend !== undefined && (
              <div className={`flex items-center gap-1 mt-2 text-xs font-medium ${kpi.trend >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
                {kpi.trend >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                {Math.abs(kpi.trend)}% vs last month
              </div>
            )}
          </Card>
        ))}
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Area chart */}
        <Card padding={false} className="xl:col-span-2 p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-semibold text-slate-900">Shipment Activity</h3>
              <p className="text-xs text-slate-500 mt-0.5">Last 7 days</p>
            </div>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={last7Days} margin={{ top: 5, right: 5, bottom: 0, left: -20 }}>
              <defs>
                <linearGradient id="colorCreated" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="colorDelivered" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="#cbd5e1" />
              <YAxis tick={{ fontSize: 11 }} stroke="#cbd5e1" allowDecimals={false} />
              <Tooltip
                contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e2e8f0' }}
              />
              <Area type="monotone" dataKey="created" name="Created" stroke="#3b82f6" fill="url(#colorCreated)" strokeWidth={2} dot={{ r: 3 }} />
              <Area type="monotone" dataKey="delivered" name="Delivered" stroke="#10b981" fill="url(#colorDelivered)" strokeWidth={2} dot={{ r: 3 }} />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        {/* Pie chart */}
        <Card padding={false} className="p-5">
          <div className="mb-4">
            <h3 className="font-semibold text-slate-900">Status Distribution</h3>
            <p className="text-xs text-slate-500 mt-0.5">All shipments</p>
          </div>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie
                data={statusDist}
                cx="50%"
                cy="50%"
                innerRadius={55}
                outerRadius={85}
                paddingAngle={3}
                dataKey="value"
              >
                {statusDist.map((_, index) => (
                  <Cell key={index} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Recent shipments */}
        <div className="xl:col-span-2">
          <Card padding={false}>
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h3 className="font-semibold text-slate-900">Recent Shipments</h3>
              <Link to="/shipments" className="text-sm text-blue-600 hover:text-blue-700 flex items-center gap-1 font-medium">
                View all <ArrowRight size={14} />
              </Link>
            </div>
            <div className="divide-y divide-slate-50">
              {recentShipments.map(s => {
                const cfg = STATUS_CONFIG[s.status];
                return (
                  <Link
                    to={`/shipments/${s.id}`}
                    key={s.id}
                    className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50 transition-colors"
                  >
                    <div className="w-9 h-9 bg-blue-50 rounded-lg flex items-center justify-center shrink-0">
                      <Package size={16} className="text-blue-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900">{s.tracking_number}</span>
                        <DotBadge {...cfg} label={cfg.label} size="sm" />
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 truncate">
                        {s.recipient_name} · {s.recipient_city}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-semibold text-slate-900">{formatCurrency(s.shipping_cost)}</p>
                      <p className="text-xs text-slate-400">{timeAgo(s.created_at)}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </Card>
        </div>

        {/* Right column: notifications + bar chart */}
        <div className="space-y-6">
          {/* Bar chart */}
          <Card padding={false} className="p-5">
            <div className="mb-4">
              <h3 className="font-semibold text-slate-900">Top Cities</h3>
              <p className="text-xs text-slate-500 mt-0.5">Shipment destinations</p>
            </div>
            <ResponsiveContainer width="100%" height={170}>
              <BarChart data={cityData} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="city" tick={{ fontSize: 10 }} stroke="#cbd5e1" />
                <YAxis tick={{ fontSize: 10 }} stroke="#cbd5e1" allowDecimals={false} />
                <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }} />
                <Bar dataKey="count" name="Shipments" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card>

          {/* Notifications */}
          <Card padding={false}>
            <div className="flex items-center justify-between px-4 py-3.5 border-b border-slate-100">
              <h3 className="font-semibold text-slate-900 text-sm">Recent Alerts</h3>
              <Link to="/notifications" className="text-xs text-blue-600 hover:underline">See all</Link>
            </div>
            <div className="divide-y divide-slate-50">
              {notifications.slice(0, 4).map(n => (
                <div key={n.id} className={`flex items-start gap-3 px-4 py-3 ${!n.is_read ? 'bg-blue-50/50' : ''}`}>
                  <div className={`w-1.5 h-1.5 rounded-full mt-1.5 shrink-0 ${
                    n.type === 'success' ? 'bg-emerald-500' :
                    n.type === 'warning' ? 'bg-amber-500' :
                    n.type === 'error' ? 'bg-rose-500' :
                    'bg-blue-500'
                  }`} />
                  <div>
                    <p className="text-xs font-semibold text-slate-800">{n.title}</p>
                    <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{n.message}</p>
                    <p className="text-[11px] text-slate-400 mt-1">{timeAgo(n.created_at)}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
