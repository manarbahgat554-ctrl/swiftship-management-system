import React, { useEffect, useState } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, LineChart, Line, AreaChart, Area
} from 'recharts';
import { supabase } from '../lib/supabase';
import { Card } from '../components/ui/Card';
import { formatCurrency, formatNumber } from '../lib/helpers';
import type { Shipment, AppUser } from '../lib/types';

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#f97316'];

export function ReportsPage() {
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [agents, setAgents] = useState<AppUser[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      const [{ data: s }, { data: a }] = await Promise.all([
        supabase.from('shipments').select('*').order('created_at', { ascending: true }),
        supabase.from('app_users').select('*').eq('role', 'agent'),
      ]);
      setShipments(s ?? []);
      setAgents(a ?? []);
      setLoading(false);
    };
    load();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  // ---- compute metrics ----
  const total = shipments.length;
  const delivered = shipments.filter(s => s.status === 'delivered').length;
  const returned = shipments.filter(s => s.status === 'returned').length;
  const failed = shipments.filter(s => s.status === 'failed').length;
  const successRate = total > 0 ? ((delivered / total) * 100).toFixed(1) : '0';
  const returnRate = total > 0 ? (((returned + failed) / total) * 100).toFixed(1) : '0';
  const totalRevenue = shipments
    .filter(s => ['paid', 'collected'].includes(s.payment_status))
    .reduce((sum, s) => sum + s.shipping_cost, 0);
  const totalCOD = shipments
    .filter(s => s.payment_method === 'cod' && s.status === 'delivered')
    .reduce((sum, s) => sum + s.cod_amount, 0);

  // Monthly data (last 6 months)
  const monthlyData = (() => {
    const months: Record<string, { month: string; total: number; delivered: number; revenue: number }> = {};
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      months[key] = {
        month: d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
        total: 0,
        delivered: 0,
        revenue: 0,
      };
    }
    for (const s of shipments) {
      const d = new Date(s.created_at);
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      if (months[key]) {
        months[key].total++;
        if (s.status === 'delivered') months[key].delivered++;
        if (['paid', 'collected'].includes(s.payment_status)) months[key].revenue += s.shipping_cost;
      }
    }
    return Object.values(months);
  })();

  // Status distribution
  const statusDist = [
    { name: 'Delivered', value: delivered },
    { name: 'In Transit', value: shipments.filter(s => ['in_transit', 'picked_up'].includes(s.status)).length },
    { name: 'Out for Delivery', value: shipments.filter(s => s.status === 'out_for_delivery').length },
    { name: 'Pending', value: shipments.filter(s => s.status === 'pending').length },
    { name: 'Failed', value: failed },
    { name: 'Returned', value: returned },
  ].filter(d => d.value > 0);

  // City distribution
  const cityDist = Object.entries(
    shipments.reduce<Record<string, number>>((acc, s) => {
      const city = s.recipient_city || 'Unknown';
      acc[city] = (acc[city] || 0) + 1;
      return acc;
    }, {})
  ).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([city, count]) => ({ city, count }));

  // Agent performance
  const agentPerf = agents.map(a => {
    const agentShips = shipments.filter(s => s.assigned_agent_id === a.id);
    const agentDelivered = agentShips.filter(s => s.status === 'delivered').length;
    return {
      name: a.full_name.split(' ')[0],
      total: agentShips.length,
      delivered: agentDelivered,
      failed: agentShips.filter(s => s.status === 'failed').length,
      rate: agentShips.length > 0 ? Math.round((agentDelivered / agentShips.length) * 100) : 0,
    };
  }).sort((a, b) => b.total - a.total);

  // Payment method breakdown
  const paymentDist = ['cod', 'prepaid', 'cash', 'credit'].map(method => ({
    method: method.toUpperCase(),
    count: shipments.filter(s => s.payment_method === method).length,
    revenue: shipments.filter(s => s.payment_method === method && ['paid', 'collected'].includes(s.payment_status))
      .reduce((sum, s) => sum + s.shipping_cost, 0),
  })).filter(d => d.count > 0);

  const summaryCards = [
    { label: 'Total Shipments', value: formatNumber(total), color: 'text-blue-600', bg: 'bg-blue-50' },
    { label: 'Delivered', value: formatNumber(delivered), color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { label: 'Success Rate', value: `${successRate}%`, color: 'text-cyan-600', bg: 'bg-cyan-50' },
    { label: 'Return Rate', value: `${returnRate}%`, color: 'text-rose-600', bg: 'bg-rose-50' },
    { label: 'Total Revenue', value: formatCurrency(totalRevenue), color: 'text-violet-600', bg: 'bg-violet-50' },
    { label: 'COD Collected', value: formatCurrency(totalCOD), color: 'text-amber-600', bg: 'bg-amber-50' },
  ];

  return (
    <div className="space-y-6">
      {/* Summary */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4">
        {summaryCards.map(c => (
          <Card key={c.label}>
            <p className="text-xs text-slate-500 font-medium">{c.label}</p>
            <p className={`text-2xl font-bold mt-1 ${c.color}`}>{c.value}</p>
          </Card>
        ))}
      </div>

      {/* Monthly trend */}
      <Card padding={false} className="p-5">
        <div className="mb-4">
          <h3 className="font-semibold text-slate-900">Monthly Trend</h3>
          <p className="text-xs text-slate-500 mt-0.5">Shipments created vs delivered over last 6 months</p>
        </div>
        <ResponsiveContainer width="100%" height={240}>
          <AreaChart data={monthlyData} margin={{ top: 5, right: 5, bottom: 0, left: -15 }}>
            <defs>
              <linearGradient id="rTotal" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.1} />
                <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="rDelivered" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#10b981" stopOpacity={0.1} />
                <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
            <XAxis dataKey="month" tick={{ fontSize: 12 }} stroke="#cbd5e1" />
            <YAxis tick={{ fontSize: 12 }} stroke="#cbd5e1" allowDecimals={false} />
            <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
            <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
            <Area type="monotone" dataKey="total" name="Created" stroke="#3b82f6" fill="url(#rTotal)" strokeWidth={2} />
            <Area type="monotone" dataKey="delivered" name="Delivered" stroke="#10b981" fill="url(#rDelivered)" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </Card>

      {/* Row 2 */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Status distribution */}
        <Card padding={false} className="p-5">
          <div className="mb-4">
            <h3 className="font-semibold text-slate-900">Status Distribution</h3>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <PieChart>
              <Pie data={statusDist} cx="50%" cy="50%" outerRadius={90} dataKey="value" paddingAngle={2}>
                {statusDist.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </Card>

        {/* Top cities */}
        <Card padding={false} className="p-5">
          <div className="mb-4">
            <h3 className="font-semibold text-slate-900">Top Destination Cities</h3>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={cityDist} layout="vertical" margin={{ top: 0, right: 20, bottom: 0, left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11 }} stroke="#cbd5e1" allowDecimals={false} />
              <YAxis type="category" dataKey="city" tick={{ fontSize: 11 }} stroke="#cbd5e1" width={70} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} />
              <Bar dataKey="count" name="Shipments" fill="#3b82f6" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* Row 3 */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Agent performance */}
        <Card padding={false} className="p-5">
          <div className="mb-4">
            <h3 className="font-semibold text-slate-900">Agent Performance</h3>
          </div>
          {agentPerf.length === 0 ? (
            <p className="text-sm text-slate-500 text-center py-8">No agent data</p>
          ) : (
            <div className="space-y-3">
              {agentPerf.map(a => (
                <div key={a.name} className="flex items-center gap-4">
                  <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white font-bold text-xs shrink-0">
                    {a.name[0]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-baseline mb-1">
                      <span className="text-sm font-medium text-slate-800">{a.name}</span>
                      <span className="text-xs text-slate-500">{a.delivered}/{a.total} ({a.rate}%)</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-1.5">
                      <div
                        className="bg-emerald-500 h-1.5 rounded-full transition-all"
                        style={{ width: `${a.rate}%` }}
                      />
                    </div>
                  </div>
                  {a.failed > 0 && (
                    <span className="text-xs text-rose-600 font-medium shrink-0">{a.failed} failed</span>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Payment methods */}
        <Card padding={false} className="p-5">
          <div className="mb-4">
            <h3 className="font-semibold text-slate-900">Payment Methods</h3>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={paymentDist} margin={{ top: 5, right: 5, bottom: 0, left: -15 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="method" tick={{ fontSize: 12 }} stroke="#cbd5e1" />
              <YAxis tick={{ fontSize: 12 }} stroke="#cbd5e1" allowDecimals={false} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8 }} formatter={(val, name) =>
                name === 'Revenue' ? formatCurrency(Number(val)) : val
              } />
              <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="count" name="Shipments" fill="#3b82f6" radius={[4, 4, 0, 0]} />
              <Bar dataKey="revenue" name="Revenue" fill="#10b981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      </div>

      {/* Revenue details table */}
      <Card padding={false}>
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <h3 className="font-semibold text-slate-900">Payment Method Breakdown</h3>
        </div>
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50/80 border-b border-slate-100">
              <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Method</th>
              <th className="text-right px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Shipments</th>
              <th className="text-right px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Revenue Collected</th>
              <th className="text-right px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Avg/Shipment</th>
            </tr>
          </thead>
          <tbody>
            {paymentDist.map(p => (
              <tr key={p.method} className="border-b border-slate-50 hover:bg-slate-50">
                <td className="px-5 py-3 font-medium text-slate-900">{p.method}</td>
                <td className="px-5 py-3 text-right text-slate-700">{formatNumber(p.count)}</td>
                <td className="px-5 py-3 text-right text-slate-700">{formatCurrency(p.revenue)}</td>
                <td className="px-5 py-3 text-right text-slate-700">
                  {p.count > 0 ? formatCurrency(p.revenue / p.count) : '—'}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-slate-200 bg-slate-50">
              <td className="px-5 py-3 font-bold text-slate-900">Total</td>
              <td className="px-5 py-3 text-right font-bold text-slate-900">{formatNumber(total)}</td>
              <td className="px-5 py-3 text-right font-bold text-blue-700">{formatCurrency(totalRevenue)}</td>
              <td className="px-5 py-3 text-right font-bold text-slate-900">
                {total > 0 ? formatCurrency(totalRevenue / total) : '—'}
              </td>
            </tr>
          </tfoot>
        </table>
      </Card>
    </div>
  );
}
