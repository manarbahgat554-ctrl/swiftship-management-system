import React, { useState } from 'react';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { Input, Select, Textarea } from '../ui/Input';
import { supabase } from '../../lib/supabase';
import { generateTrackingNumber } from '../../lib/helpers';
import { useApp } from '../../context/AppContext';

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}

export function NewShipmentModal({ open, onClose, onCreated }: Props) {
  const { users, currentUser } = useApp();
  const agents = users.filter(u => u.role === 'agent' && u.is_active);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    sender_name: '', sender_phone: '', sender_address: '',
    recipient_name: '', recipient_phone: '', recipient_address: '', recipient_city: '',
    weight: '', dimensions: '', description: '', notes: '',
    cod_amount: '0', shipping_cost: '0',
    payment_method: 'cod', assigned_agent_id: '',
  });

  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const tracking = generateTrackingNumber();
    const payload: Record<string, unknown> = {
      tracking_number: tracking,
      status: 'pending',
      sender_name: form.sender_name,
      sender_phone: form.sender_phone,
      sender_address: form.sender_address,
      recipient_name: form.recipient_name,
      recipient_phone: form.recipient_phone,
      recipient_address: form.recipient_address,
      recipient_city: form.recipient_city,
      weight: form.weight ? Number(form.weight) : null,
      dimensions: form.dimensions || null,
      description: form.description || null,
      notes: form.notes || null,
      cod_amount: Number(form.cod_amount) || 0,
      shipping_cost: Number(form.shipping_cost) || 0,
      payment_method: form.payment_method,
      payment_status: form.payment_method === 'prepaid' ? 'paid' : 'pending',
      assigned_agent_id: form.assigned_agent_id || null,
      created_by: currentUser?.id ?? null,
    };

    const { data } = await supabase.from('shipments').insert(payload).select().maybeSingle();
    if (data) {
      await supabase.from('shipment_timeline').insert({
        shipment_id: data.id,
        status: 'pending',
        note: 'Shipment created',
        created_by_name: currentUser?.full_name ?? 'System',
      });
      await supabase.from('notifications').insert({
        title: 'New Shipment Created',
        message: `Shipment ${tracking} has been created and is awaiting assignment.`,
        type: 'info',
        shipment_id: data.id,
      });
      onCreated();
      onClose();
      setForm({
        sender_name: '', sender_phone: '', sender_address: '',
        recipient_name: '', recipient_phone: '', recipient_address: '', recipient_city: '',
        weight: '', dimensions: '', description: '', notes: '',
        cod_amount: '0', shipping_cost: '0', payment_method: 'cod', assigned_agent_id: '',
      });
    }
    setSaving(false);
  };

  return (
    <Modal open={open} onClose={onClose} title="New Shipment" size="2xl">
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Sender Information</p>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Sender Name" value={form.sender_name} onChange={set('sender_name')} required placeholder="Company or person name" />
            <Input label="Sender Phone" value={form.sender_phone} onChange={set('sender_phone')} required placeholder="+20-xxx-xxx-xxxx" />
            <div className="col-span-2">
              <Input label="Sender Address" value={form.sender_address} onChange={set('sender_address')} required placeholder="Full address" />
            </div>
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Recipient Information</p>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Recipient Name" value={form.recipient_name} onChange={set('recipient_name')} required placeholder="Full name" />
            <Input label="Recipient Phone" value={form.recipient_phone} onChange={set('recipient_phone')} required placeholder="+20-xxx-xxx-xxxx" />
            <Input label="Recipient City" value={form.recipient_city} onChange={set('recipient_city')} required placeholder="Cairo, Giza..." />
            <div />
            <div className="col-span-2">
              <Input label="Recipient Address" value={form.recipient_address} onChange={set('recipient_address')} required placeholder="Full address" />
            </div>
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Package Details</p>
          <div className="grid grid-cols-3 gap-3">
            <Input label="Weight (kg)" type="number" min="0" step="0.1" value={form.weight} onChange={set('weight')} placeholder="0.5" />
            <Input label="Dimensions" value={form.dimensions} onChange={set('dimensions')} placeholder="L×W×H cm" />
            <Input label="Shipping Cost (EGP)" type="number" min="0" value={form.shipping_cost} onChange={set('shipping_cost')} required />
          </div>
          <div className="mt-3">
            <Textarea label="Description" value={form.description} onChange={set('description')} placeholder="Package contents..." rows={2} />
          </div>
        </div>

        <div>
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Payment & Assignment</p>
          <div className="grid grid-cols-3 gap-3">
            <Select label="Payment Method" value={form.payment_method} onChange={set('payment_method')}>
              <option value="cod">COD (Cash on Delivery)</option>
              <option value="prepaid">Prepaid</option>
              <option value="cash">Cash</option>
              <option value="credit">Credit</option>
            </Select>
            <Input label="COD Amount (EGP)" type="number" min="0" value={form.cod_amount} onChange={set('cod_amount')} />
            <Select label="Assign Agent" value={form.assigned_agent_id} onChange={set('assigned_agent_id')}>
              <option value="">Unassigned</option>
              {agents.map(a => <option key={a.id} value={a.id}>{a.full_name}</option>)}
            </Select>
          </div>
          <div className="mt-3">
            <Textarea label="Internal Notes" value={form.notes} onChange={set('notes')} placeholder="Any internal notes..." rows={2} />
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
          <Button variant="outline" onClick={onClose} type="button">Cancel</Button>
          <Button type="submit" loading={saving}>Create Shipment</Button>
        </div>
      </form>
    </Modal>
  );
}
