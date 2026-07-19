import { useState, useEffect } from 'react';
import { MapPin, Truck, Navigation, Wifi } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { Card } from '../components/ui/Card';
import { formatNumber } from '../lib/helpers';
import type { DeliveryAgent } from '../lib/types';
import type { AppUser } from '../lib/types';

export function TrackingPage() {
  const [agents, setAgents] = useState<DeliveryAgent[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const { data } = await supabase.from('delivery_agents').select('*, user:user_id(*)');
      setAgents(data ?? []);
      setLoading(false);
    };
    load();
    const interval = setInterval(load, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Live Map</h2>
          <p className="text-sm text-slate-500 mt-0.5">Real-time agent locations and route tracking</p>
        </div>
        <div className="flex items-center gap-2 text-sm text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-lg">
          <Wifi size={13} className="animate-pulse" />
          <span className="font-medium">Live — updates every 30s</span>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-5">
        {/* Agent list */}
        <div className="space-y-3">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Agents on Field</p>
          {loading ? (
            <div className="flex justify-center py-8">
              <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : agents.map(agent => {
            const user = (agent as { user?: AppUser }).user;
            const isSelected = selected === agent.id;
            return (
              <Card
                key={agent.id}
                className={`cursor-pointer transition-all ${isSelected ? 'border-blue-400 ring-2 ring-blue-100' : 'hover:border-slate-300'}`}
                onClick={() => setSelected(isSelected ? null : agent.id)}
              >
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold text-sm ${agent.is_available ? 'bg-emerald-500' : 'bg-slate-400'}`}>
                      {user?.full_name?.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()}
                    </div>
                    <div className={`absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full border-2 border-white ${agent.is_available ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{user?.full_name}</p>
                    <p className="text-xs text-slate-500">{agent.zone ?? 'No zone'}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-slate-900">{formatNumber(agent.total_deliveries)}</p>
                    <p className="text-[10px] text-slate-400">deliveries</p>
                  </div>
                </div>
                {agent.last_lat && agent.last_lng && (
                  <div className="flex items-center gap-1.5 mt-2 text-xs text-slate-500">
                    <MapPin size={11} />
                    <span>{agent.last_lat.toFixed(4)}, {agent.last_lng.toFixed(4)}</span>
                  </div>
                )}
              </Card>
            );
          })}
        </div>

        {/* Map placeholder */}
        <div className="xl:col-span-3">
          <Card padding={false} className="overflow-hidden">
            <div className="bg-gradient-to-br from-slate-100 to-slate-200 h-[520px] relative flex items-center justify-center">
              {/* Simulated map grid */}
              <div className="absolute inset-0 opacity-20">
                <svg width="100%" height="100%">
                  <defs>
                    <pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse">
                      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="#94a3b8" strokeWidth="0.5" />
                    </pattern>
                  </defs>
                  <rect width="100%" height="100%" fill="url(#grid)" />
                  {/* Simulated roads */}
                  <line x1="0" y1="35%" x2="100%" y2="35%" stroke="#cbd5e1" strokeWidth="3" />
                  <line x1="0" y1="65%" x2="100%" y2="65%" stroke="#cbd5e1" strokeWidth="2" />
                  <line x1="30%" y1="0" x2="30%" y2="100%" stroke="#cbd5e1" strokeWidth="3" />
                  <line x1="70%" y1="0" x2="70%" y2="100%" stroke="#cbd5e1" strokeWidth="2" />
                  <line x1="50%" y1="0" x2="50%" y2="100%" stroke="#e2e8f0" strokeWidth="1" />
                  <line x1="0" y1="50%" x2="100%" y2="50%" stroke="#e2e8f0" strokeWidth="1" />
                </svg>
              </div>

              {/* Agent markers */}
              {agents.filter(a => a.last_lat && a.last_lng).map((agent, i) => {
                const user = (agent as { user?: AppUser }).user;
                const positions = [
                  { left: '35%', top: '40%' },
                  { left: '62%', top: '55%' },
                  { left: '48%', top: '30%' },
                ];
                const pos = positions[i % positions.length];
                const isSelected = selected === agent.id;
                return (
                  <div
                    key={agent.id}
                    className="absolute cursor-pointer group"
                    style={pos}
                    onClick={() => setSelected(isSelected ? null : agent.id)}
                  >
                    <div className={`relative flex items-center justify-center w-10 h-10 rounded-full border-2 border-white shadow-lg transition-transform group-hover:scale-110 ${
                      agent.is_available ? 'bg-emerald-500' : 'bg-slate-500'
                    } ${isSelected ? 'scale-125 ring-4 ring-blue-200' : ''}`}>
                      <Truck size={16} className="text-white" />
                    </div>
                    {/* Ping animation */}
                    {agent.is_available && (
                      <div className="absolute inset-0 rounded-full bg-emerald-400 animate-ping opacity-30" />
                    )}
                    {/* Label */}
                    <div className="absolute top-full left-1/2 -translate-x-1/2 mt-1 bg-white px-2 py-0.5 rounded-lg shadow text-xs font-medium text-slate-800 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                      {user?.full_name?.split(' ')[0]}
                    </div>
                  </div>
                );
              })}

              {/* Map label */}
              <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-sm px-3 py-2 rounded-xl shadow text-xs font-medium text-slate-600 flex items-center gap-2">
                <Navigation size={13} className="text-blue-600" />
                Cairo Metropolitan Area
              </div>

              {/* Legend */}
              <div className="absolute bottom-4 right-4 bg-white/90 backdrop-blur-sm px-3 py-2 rounded-xl shadow text-xs space-y-1">
                <div className="flex items-center gap-2 font-semibold text-slate-700 mb-1">Map Legend</div>
                <div className="flex items-center gap-2 text-slate-600">
                  <div className="w-3 h-3 rounded-full bg-emerald-500" />
                  <span>Available Agent</span>
                </div>
                <div className="flex items-center gap-2 text-slate-600">
                  <div className="w-3 h-3 rounded-full bg-slate-400" />
                  <span>Unavailable</span>
                </div>
              </div>

              {/* No agents notice */}
              {agents.filter(a => a.last_lat).length === 0 && (
                <div className="text-center">
                  <MapPin size={40} className="mx-auto text-slate-400 mb-2" />
                  <p className="text-slate-500 font-medium">No agent location data</p>
                  <p className="text-xs text-slate-400 mt-1">Locations update when agents use the mobile app</p>
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
