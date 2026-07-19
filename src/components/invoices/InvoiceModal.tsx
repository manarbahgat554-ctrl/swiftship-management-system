import React, { useEffect, useRef, useState } from 'react';
import { Printer, Download, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { formatCurrency, formatDate, generateInvoiceNumber } from '../../lib/helpers';
import type { Shipment, Invoice } from '../../lib/types';
import { PAYMENT_METHOD_CONFIG, PAYMENT_STATUS_CONFIG, STATUS_CONFIG } from '../../lib/constants';

interface Props {
  open: boolean;
  onClose: () => void;
  shipment: Shipment;
}

export function InvoiceModal({ open, onClose, shipment }: Props) {
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [loading, setLoading] = useState(false);
  const printRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const loadOrCreate = async () => {
      setLoading(true);
      const { data } = await supabase
        .from('invoices')
        .select('*, shipment:shipment_id(*)')
        .eq('shipment_id', shipment.id)
        .maybeSingle();

      if (data) {
        setInvoice(data);
      } else {
        const tax = shipment.shipping_cost * 0.1;
        const total = shipment.shipping_cost + tax;
        const { data: newInv } = await supabase.from('invoices').insert({
          invoice_number: generateInvoiceNumber(),
          shipment_id: shipment.id,
          amount: shipment.shipping_cost,
          tax,
          total,
          status: shipment.payment_status === 'paid' || shipment.payment_status === 'collected' ? 'paid' : 'unpaid',
          due_date: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          paid_at: shipment.delivered_at ?? null,
        }).select().maybeSingle();
        setInvoice(newInv);
      }
      setLoading(false);
    };
    loadOrCreate();
  }, [open, shipment.id]);

  const handlePrint = () => {
    const content = printRef.current;
    if (!content) return;
    const win = window.open('', '_blank', 'width=800,height=900');
    if (!win) return;
    win.document.write(`
      <!DOCTYPE html><html><head>
      <meta charset="UTF-8" />
      <title>Invoice ${invoice?.invoice_number}</title>
      <style>
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body { font-family: 'Segoe UI', Arial, sans-serif; color: #1e293b; background: white; }
        .container { max-width: 800px; margin: 0 auto; padding: 40px; }
        .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 40px; padding-bottom: 24px; border-bottom: 2px solid #e2e8f0; }
        .logo { display: flex; align-items: center; gap: 12px; }
        .logo-icon { width: 48px; height: 48px; background: #2563eb; border-radius: 12px; display: flex; align-items: center; justify-content: center; color: white; font-size: 22px; font-weight: 800; }
        .company-name { font-size: 22px; font-weight: 800; color: #1e293b; }
        .company-sub { font-size: 12px; color: #64748b; margin-top: 2px; }
        .invoice-meta { text-align: right; }
        .invoice-title { font-size: 28px; font-weight: 800; color: #2563eb; letter-spacing: -0.5px; }
        .invoice-num { font-size: 13px; color: #64748b; margin-top: 4px; }
        .section { margin-bottom: 28px; }
        .section-title { font-size: 11px; font-weight: 700; color: #94a3b8; text-transform: uppercase; letter-spacing: 0.08em; margin-bottom: 10px; }
        .grid2 { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
        .grid4 { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
        .info-block p { font-size: 13px; color: #64748b; margin-bottom: 4px; }
        .info-block strong { font-size: 14px; color: #1e293b; font-weight: 600; }
        table { width: 100%; border-collapse: collapse; }
        thead tr { background: #f8fafc; }
        th { text-align: left; padding: 10px 14px; font-size: 11px; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.06em; border-bottom: 1px solid #e2e8f0; }
        td { padding: 12px 14px; font-size: 13px; color: #334155; border-bottom: 1px solid #f1f5f9; }
        .totals { display: flex; flex-direction: column; align-items: flex-end; gap: 6px; margin-top: 16px; }
        .total-row { display: flex; gap: 48px; font-size: 13px; color: #64748b; }
        .total-row.grand { font-size: 16px; font-weight: 800; color: #1e293b; padding-top: 8px; border-top: 2px solid #e2e8f0; }
        .badge { display: inline-flex; align-items: center; padding: 2px 10px; border-radius: 999px; font-size: 11px; font-weight: 600; }
        .badge-paid { background: #d1fae5; color: #065f46; }
        .badge-unpaid { background: #fef3c7; color: #92400e; }
        .footer { margin-top: 40px; padding-top: 20px; border-top: 1px solid #e2e8f0; text-align: center; font-size: 11px; color: #94a3b8; }
        @media print { body { print-color-adjust: exact; -webkit-print-color-adjust: exact; } }
      </style>
      </head><body><div class="container">${content.innerHTML}</div></body></html>
    `);
    win.document.close();
    setTimeout(() => { win.focus(); win.print(); }, 500);
  };

  if (loading || !invoice) {
    return (
      <Modal open={open} onClose={onClose} title="Invoice" size="xl">
        <div className="flex items-center justify-center py-16">
          <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
        </div>
      </Modal>
    );
  }

  const isPaid = invoice.status === 'paid';

  return (
    <Modal open={open} onClose={onClose} size="xl">
      {/* Modal actions */}
      <div className="flex items-center justify-between mb-4 pb-4 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <h2 className="text-lg font-semibold text-slate-900">{invoice.invoice_number}</h2>
          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${isPaid ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
            {invoice.status.toUpperCase()}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={handlePrint}>
            <Printer size={14} />
            Print / PDF
          </Button>
        </div>
      </div>

      {/* Printable invoice */}
      <div ref={printRef}>
        {/* Header */}
        <div className="header flex items-start justify-between mb-8 pb-6 border-b-2 border-slate-200">
          <div className="logo flex items-center gap-3">
            <div className="logo-icon w-12 h-12 bg-blue-600 rounded-xl flex items-center justify-center text-white font-bold text-xl">S</div>
            <div>
              <div className="company-name font-bold text-xl text-slate-900 leading-none">SwiftShip</div>
              <div className="company-sub text-xs text-slate-500 mt-1">Logistics &amp; Courier Services</div>
              <div className="text-xs text-slate-500 mt-0.5">info@swiftship.com | +20-100-000-0001</div>
            </div>
          </div>
          <div className="invoice-meta text-right">
            <div className="invoice-title text-3xl font-black text-blue-600">INVOICE</div>
            <div className="text-sm text-slate-600 mt-1">{invoice.invoice_number}</div>
            <div className="text-xs text-slate-400 mt-0.5">Issued: {formatDate(invoice.created_at)}</div>
            {invoice.due_date && <div className="text-xs text-slate-400">Due: {formatDate(invoice.due_date)}</div>}
          </div>
        </div>

        {/* Bill To / Shipment Info */}
        <div className="section grid grid-cols-2 gap-8 mb-6">
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Bill To</p>
            <div className="space-y-1">
              <p className="font-bold text-slate-900">{shipment.recipient_name}</p>
              <p className="text-sm text-slate-600">{shipment.recipient_phone}</p>
              <p className="text-sm text-slate-600">{shipment.recipient_address}</p>
              <p className="text-sm text-slate-600">{shipment.recipient_city}</p>
            </div>
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Shipment Details</p>
            <div className="space-y-1">
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Tracking</span>
                <span className="font-semibold text-slate-900">{shipment.tracking_number}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Status</span>
                <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${STATUS_CONFIG[shipment.status].bg} ${STATUS_CONFIG[shipment.status].text}`}>
                  {STATUS_CONFIG[shipment.status].label}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Payment</span>
                <span className="font-medium text-slate-700">{PAYMENT_METHOD_CONFIG[shipment.payment_method].label}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-500">Weight</span>
                <span className="font-medium text-slate-700">{shipment.weight ? `${shipment.weight} kg` : '—'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Items table */}
        <table className="w-full mb-5">
          <thead>
            <tr className="bg-slate-50 border-y border-slate-200">
              <th className="text-left px-4 py-3 text-xs font-bold text-slate-500 uppercase tracking-wide">Description</th>
              <th className="text-left px-4 py-3 text-xs font-bold text-slate-500 uppercase tracking-wide">From</th>
              <th className="text-left px-4 py-3 text-xs font-bold text-slate-500 uppercase tracking-wide">To</th>
              <th className="text-right px-4 py-3 text-xs font-bold text-slate-500 uppercase tracking-wide">Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-slate-100">
              <td className="px-4 py-3.5">
                <div className="font-medium text-slate-900">Delivery Service</div>
                <div className="text-xs text-slate-500 mt-0.5">{shipment.description || 'Standard Shipment'}</div>
              </td>
              <td className="px-4 py-3.5 text-sm text-slate-600">{shipment.sender_name}</td>
              <td className="px-4 py-3.5 text-sm text-slate-600">{shipment.recipient_city}</td>
              <td className="px-4 py-3.5 text-right font-semibold text-slate-900">{formatCurrency(invoice.amount)}</td>
            </tr>
            {shipment.cod_amount > 0 && (
              <tr className="border-b border-slate-100">
                <td className="px-4 py-3 text-sm text-slate-600">COD Collection Fee</td>
                <td className="px-4 py-3 text-sm text-slate-500" />
                <td className="px-4 py-3 text-sm text-slate-500" />
                <td className="px-4 py-3 text-right text-sm text-slate-600">{formatCurrency(0)}</td>
              </tr>
            )}
          </tbody>
        </table>

        {/* Totals */}
        <div className="flex justify-end">
          <div className="w-64 space-y-2">
            <div className="flex justify-between text-sm text-slate-600">
              <span>Subtotal</span>
              <span>{formatCurrency(invoice.amount)}</span>
            </div>
            <div className="flex justify-between text-sm text-slate-600">
              <span>Tax (10%)</span>
              <span>{formatCurrency(invoice.tax)}</span>
            </div>
            {shipment.cod_amount > 0 && (
              <div className="flex justify-between text-sm text-slate-600">
                <span>COD Amount</span>
                <span>{formatCurrency(shipment.cod_amount)}</span>
              </div>
            )}
            <div className="flex justify-between font-bold text-base text-slate-900 pt-2 border-t border-slate-200">
              <span>Total</span>
              <span className="text-blue-600">{formatCurrency(invoice.total)}</span>
            </div>
            <div className="flex justify-between text-sm text-slate-600">
              <span>Payment Status</span>
              <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${isPaid ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                {invoice.status.toUpperCase()}
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="mt-8 pt-6 border-t border-slate-200 text-center text-xs text-slate-400">
          <p>Thank you for choosing SwiftShip — Egypt's Premier Logistics Partner</p>
          <p className="mt-1">For inquiries: support@swiftship.com | +20-100-000-0001 | www.swiftship.com</p>
        </div>
      </div>
    </Modal>
  );
}
