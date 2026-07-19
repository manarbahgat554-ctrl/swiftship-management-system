import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  Check,
  CheckCheck,
  Trash2,
  Info,
  CheckCircle,
  AlertTriangle,
  XCircle,
} from 'lucide-react';

import { supabase } from '../lib/supabase';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { timeAgo, formatDateTime } from '../lib/helpers';
import type { Notification } from '../lib/types';
import { useApp } from '../context/AppContext';


const ICONS = [
  Info,
  CheckCircle,
  AlertTriangle,
  XCircle,
];


const COLORS = {
  info: {
    bg: 'bg-blue-50',
    text: 'text-blue-600',
    border: 'border-blue-100',
  },

  success: {
    bg: 'bg-emerald-50',
    text: 'text-emerald-600',
    border: 'border-emerald-100',
  },

  warning: {
    bg: 'bg-amber-50',
    text: 'text-amber-600',
    border: 'border-amber-100',
  },

  error: {
    bg: 'bg-rose-50',
    text: 'text-rose-600',
    border: 'border-rose-100',
  },
};


export function NotificationsPage() {

  const { refreshUnread } = useApp();

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  const [filter, setFilter] = useState<'all' | 'unread'>('all');


  const load = useCallback(async () => {

    setLoading(true);

    let query = supabase
      .from('notifications')
      .select('*')
      .order('created_at', {
        ascending: false,
      });


    if (filter === 'unread') {
      query = query.eq('is_read', false);
    }


    const { data } = await query;


    setNotifications(data ?? []);

    setLoading(false);

  }, [filter]);



  useEffect(() => {

    load();

  }, [load]);



  const markAllRead = async () => {

    await supabase
      .from('notifications')
      .update({
        is_read: true,
      })
      .eq('is_read', false);


    await refreshUnread();

    load();

  };



  const toggleRead = async (n: Notification) => {

    await supabase
      .from('notifications')
      .update({
        is_read: !n.is_read,
      })
      .eq('id', n.id);


    await refreshUnread();

    load();

  };



  const remove = async (id: string) => {

    await supabase
      .from('notifications')
      .delete()
      .eq('id', id);


    await refreshUnread();

    load();

  };



  const unreadCount = notifications.filter(
    n => !n.is_read
  ).length;



  return (

    <div className="space-y-5 max-w-3xl">


      <div className="flex items-center justify-between">

        <div>

          <h2 className="text-base font-semibold text-slate-900">
            Notifications
          </h2>

          <p className="text-sm text-slate-500 mt-0.5">
            {unreadCount} unread of {notifications.length} total
          </p>

        </div>



        <div className="flex items-center gap-2">


          <div className="flex bg-slate-100 rounded-lg p-0.5">


            <button
              onClick={() => setFilter('all')}
              className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                filter === 'all'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500'
              }`}
            >
              All
            </button>



            <button
              onClick={() => setFilter('unread')}
              className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                filter === 'unread'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-500'
              }`}
            >
              Unread
            </button>


          </div>



          <Button
            variant="outline"
            size="sm"
            onClick={markAllRead}
            disabled={unreadCount === 0}
          >

            <CheckCheck size={14} />

            Mark all read

          </Button>


        </div>


      </div>




      {loading ? (

        <div className="flex items-center justify-center h-40">

          <div className="w-6 h-6 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />

        </div>


      ) : notifications.length === 0 ? (


        <Card className="text-center py-16">

          <Bell
            size={40}
            className="mx-auto text-slate-300 mb-2"
          />

          <p className="text-slate-500">
            No notifications
          </p>

        </Card>


      ) : (


        <div className="space-y-2">


          {notifications.map(n => {


            const iconIndex =
              n.type === 'info'
                ? 0
                : n.type === 'success'
                ? 1
                : n.type === 'warning'
                ? 2
                : 3;


            const Icon = ICONS[iconIndex];


            const colors = COLORS[n.type];


            return (

              <Card
                key={n.id}
                className={`flex items-start gap-3 py-3.5 ${
                  !n.is_read
                    ? 'border-l-4 border-l-blue-400'
                    : 'opacity-75'
                }`}
              >


                <div
                  className={`w-9 h-9 rounded-xl ${colors.bg} flex items-center justify-center shrink-0`}
                >

                  <Icon
                    size={17}
                    className={colors.text}
                  />

                </div>



                <div className="flex-1 min-w-0">


                  <div className="flex items-center justify-between gap-2">


                    <p
                      className={`text-sm ${
                        n.is_read
                          ? 'font-medium text-slate-700'
                          : 'font-semibold text-slate-900'
                      }`}
                    >
                      {n.title}
                    </p>


                    <span className="text-xs text-slate-400 shrink-0">
                      {timeAgo(n.created_at)}
                    </span>


                  </div>



                  <p className="text-sm text-slate-500 mt-0.5 leading-relaxed">
                    {n.message}
                  </p>



                  <div className="flex items-center gap-3 mt-2">


                    {n.shipment_id && (

                      <Link
                        to={`/shipments/${n.shipment_id}`}
                        className="text-xs text-blue-600 hover:underline font-medium"
                      >
                        View shipment
                      </Link>

                    )}


                    <span className="text-xs text-slate-400">
                      {formatDateTime(n.created_at)}
                    </span>


                  </div>


                </div>



                <div className="flex items-center gap-1 shrink-0">


                  <button
                    onClick={() => toggleRead(n)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                    title={n.is_read ? 'Mark as unread' : 'Mark as read'}
                  >

                    {n.is_read
                      ? <Bell size={14} />
                      : <Check size={14} />
                    }

                  </button>



                  <button
                    onClick={() => remove(n.id)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                  >

                    <Trash2 size={14} />

                  </button>


                </div>


              </Card>

            );

          })}


        </div>


      )}


    </div>

  );

}