import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FileText, Printer, Plus } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { INVOICE_STATUS_CONFIG } from '../lib/constants';
import { formatCurrency, formatDate, timeAgo } from '../lib/helpers';
import type { Invoice, Shipment } from '../lib/types';
import { InvoiceModal } from '../components/invoices/InvoiceModal';

export function InvoicesPage() {
  const [invoices, setInvoices] = useState<(Invoice & { shipment: Shipment | null })[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedShipment, setSelectedShipment] = useState<Shipment | null>(null);

  const load = async () => {
    setLoading(true);
    const { data } = await supabase
      .from('invoices')
      .select('*, shipment:shipment_id(*)')
      .order('created_at', { ascending: false });
    setInvoices((data ?? []) as any);
    setLoading(false);
  };

  useEffect(() => { load(); }, []);

  const totalRevenue = invoices.filter(i => i.status === 'paid').reduce((s, i) => s + i.total, 0);
  const unpaid = invoices.filter(i => i.status === 'unpaid').length;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">{invoices.length} Invoices</h2>
          <p className="text-sm text-slate-500 mt-0.5">{unpaid} unpaid · {formatCurrency(totalRevenue)} collected</p>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total', value: invoices.length, color: 'text-blue-600' },
          { label: 'Paid', value: invoices.filter(i => i.status === 'paid').length, color: 'text-emerald-600' },
          { label: 'Unpaid', value: unpaid, color: 'text-amber-600' },
          { label: 'Revenue', value: formatCurrency(totalRevenue), color: 'text-violet-600' },
        ].map(c => (
          <Card key={c.label}>
            <p className="text-xs text-slate-500">{c.label}</p>
            <p className={`text-xl font-bold mt-1 ${c.color}`}>{c.value}</p>
          </Card>
        ))}
      </div>

      <Card padding={false}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/60">
                <th className="text-left px-5 py-3.5 font-semibold text-slate-600 text-xs uppercase tracking-wide">Invoice</th>
                <th className="text-left px-4 py-3.5 font-semibold text-slate-600 text-xs uppercase tracking-wide">Shipment</th>
                <th className="text-left px-4 py-3.5 font-semibold text-slate-600 text-xs uppercase tracking-wide hidden md:table-cell">Recipient</th>
                <th className="text-right px-4 py-3.5 font-semibold text-slate-600 text-xs uppercase tracking-wide">Amount</th>
                <th className="text-left px-4 py-3.5 font-semibold text-slate-600 text-xs uppercase tracking-wide">Status</th>
                <th className="text-left px-4 py-3.5 font-semibold text-slate-600 text-xs uppercase tracking-wide hidden lg:table-cell">Due Date</th>
                <th className="text-left px-4 py-3.5 font-semibold text-slate-600 text-xs uppercase tracking-wide hidden xl:table-cell">Created</th>
                <th className="px-4 py-3.5" />
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} className="px-5 py-16 text-center">
                  <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto" />
                </td></tr>
              ) : invoices.length === 0 ? (
                <tr><td colSpan={8} className="px-5 py-16 text-center">
                  <FileText size={32} className="mx-auto text-slate-300 mb-2" />
                  <p className="text-slate-500">No invoices found</p>
                </td></tr>
              ) : invoices.map(inv => {
                const cfg = INVOICE_STATUS_CONFIG[inv.status];
                return (
                  <tr key={inv.id} className="border-b border-slate-50 hover:bg-slate-50/60 transition-colors">
                    <td className="px-5 py-3.5 font-semibold text-slate-900">{inv.invoice_number}</td>
                    <td className="px-4 py-3.5">
                      {inv.shipment ? (
                        <Link to={`/shipments/${inv.shipment_id}`} className="text-blue-600 hover:underline font-medium">
                          {inv.shipment.tracking_number}
                        </Link>
                      ) : <span className="text-slate-400">—</span>}
                    </td>
                    <td className="px-4 py-3.5 hidden md:table-cell text-slate-700">
                      {inv.shipment?.recipient_name ?? '—'}
                    </td>
                    <td className="px-4 py-3.5 text-right font-bold text-slate-900">{formatCurrency(inv.total)}</td>
                    <td className="px-4 py-3.5">
                      <Badge className={cfg.color} size="sm">{cfg.label}</Badge>
                    </td>
                    <td className="px-4 py-3.5 hidden lg:table-cell text-slate-600 text-xs">
                      {inv.due_date ? formatDate(inv.due_date) : '—'}
                    </td>
                    <td className="px-4 py-3.5 hidden xl:table-cell text-xs text-slate-400">
                      {timeAgo(inv.created_at)}
                    </td>
                    <td className="px-4 py-3.5">
                      {inv.shipment && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedShipment(inv.shipment)}
                        >
                          <Printer size={13} />
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {selectedShipment && (
        <InvoiceModal
          open={!!selectedShipment}
          onClose={() => setSelectedShipment(null)}
          shipment={selectedShipment}
        />
      )}
    </div>
  );
}
