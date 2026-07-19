import {
  Plus,
  Mail,
  Phone,
  Shield,
  Edit3,
  Camera,
} from 'lucide-react';

import { supabase } from '../lib/supabase';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { Input, Select } from '../components/ui/Input';
import { ROLE_CONFIG } from '../lib/constants';
import { formatDate } from '../lib/helpers';
import type { AppUser, UserRole } from '../lib/types';
import { useApp } from '../context/AppContext';
import { useState } from "react";

export function UsersPage() {
  const { users, loadUsers, currentUser } = useApp();

  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<AppUser | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    role: 'data_entry' as UserRole,
    avatar_url:"",
  });

  const [saving, setSaving] = useState(false);

  if (currentUser?.role !== 'admin') {
    return (
      <div className="text-center py-20">
        <h2 className="text-3xl font-bold text-slate-900">
          403
        </h2>

        <p className="text-slate-500 mt-2">
          You don't have permission to access this page.
        </p>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setSaving(true);

    try {
      if (editingUser) {
        await supabase
          .from('app_users')
          .update({
            full_name: form.full_name,
            email: form.email,
            phone: form.phone,
            role: form.role,
            avatar_url: form.avatar_url,
            updated_at: new Date().toISOString(),
          })
          .eq('id', editingUser.id);

      } else {
        

const { error: inviteError } = await supabase.functions.invoke(
  "invite-user",
  {
    body: {
      full_name: form.full_name,
      email: form.email,
      phone: form.phone,
      role: form.role,
      avatar_url: form.avatar_url,
      created_by: currentUser?.id,
    },
  }
);

if (inviteError) throw inviteError;
      }

      await loadUsers();

      setEditingUser(null);

      setForm({
        full_name: '',
        email: '',
        phone: '',
        role: 'data_entry',
        avatar_url: '',
      });

      setShowModal(false);

    } catch (error) {
      console.error(error);
    } finally {
      setSaving(false);
    }
  };


  const openNew = () => {
    setEditingUser(null);

    setForm({
      full_name: '',
      email: '',
      phone: '',
      role: 'data_entry',
      avatar_url: '',
    });

    setShowModal(true);
  };


  const openEdit = (user: AppUser) => {
    if (user.id === currentUser.id) return;

    setEditingUser(user);

    setForm({
      full_name: user.full_name,
      email: user.email,
      phone: user.phone ?? '',
      role: user.role,
      avatar_url: user.avatar_url ?? "",
    });

    setShowModal(true);
  };


  const handleDelete = async () => {
    if (!deleteId) return;

    await supabase
      .from('app_users')
      .delete()
      .eq('id', deleteId);

    await loadUsers();

    setDeleteId(null);
  };

     const handleAvatarUpload = async (
  file: File
) => {
  try {
    const ext = file.name.split(".").pop();

    const fileName =
      `${Date.now()}.${ext}`;

    const { error } =
      await supabase.storage
        .from("avatars")
        .upload(fileName, file);

    if (error) throw error;

    const { data } =
      supabase.storage
        .from("avatars")
        .getPublicUrl(fileName);

    setForm({
      ...form,
      avatar_url: data.publicUrl,
    });

  } catch (err) {
    console.error(err);
    alert("Image upload failed");
  }
};
  return (
    <div className="space-y-5">

      <div className="flex items-center justify-between">

        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            {users.length} Users
          </h2>

          <p className="text-sm text-slate-500">
            Manage staff accounts and permissions
          </p>
        </div>


        <Button size="sm" onClick={openNew}>
          <Plus size={15} />
          Invite User
        </Button>

      </div>


      <div className="flex flex-wrap gap-2">

        {Object.entries(ROLE_CONFIG).map(([key, cfg]) => {

          const count = users.filter(
            u => u.role === key
          ).length;

          return (
            <Badge
              key={key}
              className={cfg.color}
              size="sm"
            >
              {cfg.label} ({count})
            </Badge>
          );

        })}

      </div>


      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">

        {users.map(user => {

          const role = ROLE_CONFIG[user.role];

          const initials = user.full_name
            .split(' ')
            .map(n => n[0])
            .join('')
            .slice(0,2)
            .toUpperCase();


          return (

            <Card key={user.id}>

              <div className="flex justify-between items-start">

                <div className="flex gap-3">

                  <div className="w-11 h-11">

  {user.avatar_url ? (

    <img
      src={user.avatar_url}
      alt={user.full_name}
      className="w-11 h-11 rounded-xl object-cover border"
    />

  ) : (

    <div className="w-11 h-11 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold">
      {initials}
    </div>

  )}

</div>


                  <div>

                    <h3 className="font-semibold">
                      {user.full_name}
                    </h3>


                    <Badge
                      className={role.color}
                      size="sm"
                    >
                      {role.label}
                    </Badge>


                    <div className="mt-2">

                      {user.invite_pending ? (

                        <Badge
                          className="bg-amber-100 text-amber-700"
                          size="sm"
                        >
                          Pending Invitation
                        </Badge>

                      ) : (

                        <Badge
                          className="bg-emerald-100 text-emerald-700"
                          size="sm"
                        >
                          Active
                        </Badge>

                      )}

                    </div>

                  </div>

                </div>


                <div className="flex gap-1">

  {currentUser.id !== user.id && (
    <button
      onClick={() => openEdit(user)}
      className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
    >
      <Edit3 size={14} />
    </button>
  )}

  {user.id !== currentUser.id && (
    <Button
      variant="danger"
      onClick={() => setDeleteId(user.id)}
    >
      Delete
    </Button>
  )}

</div>
              </div>


              <div className="mt-4 space-y-2 border-t pt-4">

                <div className="flex items-center gap-2 text-sm text-slate-600">
                  <Mail size={14}/>
                  {user.email}
                </div>


                <div className="flex items-center gap-2 text-sm text-slate-600">
                  <Phone size={14}/>
                  {user.phone || '-'}
                </div>


                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <Shield size={13}/>
                  Joined {formatDate(user.created_at)}
                  <p className="text-xs text-slate-400">
  Last Login:
  {user.last_login
    ? formatDate(user.last_login)
    : " Never"}
</p>
                </div>

              </div>

            </Card>

          );

        })}

      </div>


      <Modal
        open={showModal}
        onClose={() => setShowModal(false)}
        title={editingUser ? 'Edit User' : 'Invite User'}
        size="md"
      >

        <form
          onSubmit={handleSubmit}
          className="space-y-4"
        >

          <Input
            label="Full Name"
            required
            value={form.full_name}
            onChange={e =>
              setForm({
                ...form,
                full_name:e.target.value
              })
            }
          />


          <Input
            label="Email"
            required
            type="email"
            value={form.email}
            onChange={e =>
              setForm({
                ...form,
                email:e.target.value
              })
            }
          />


          <Input
            label="Phone"
            value={form.phone}
            onChange={e =>
              setForm({
                ...form,
                phone:e.target.value
              })
            }
          />

        <div>

  <label className="block text-sm font-medium mb-2">
    Profile Photo
  </label>

  <div className="flex items-center gap-4">

    {form.avatar_url ? (
      <img
        src={form.avatar_url}
        alt="Profile"
        className="w-16 h-16 rounded-full object-cover border"
      />
    ) : (
      <div className="w-16 h-16 rounded-full bg-slate-200 flex items-center justify-center">
        <Camera size={22} />
      </div>
    )}

    <input
      type="file"
      accept="image/*"
      onChange={(e) => {
        if (e.target.files?.[0]) {
          handleAvatarUpload(e.target.files[0]);
        }
      }}
    />

  </div>

</div>
          <Select
          disabled={editingUser?.id === currentUser.id}
            label="Role"
            value={form.role}
            onChange={e =>
              setForm({
                ...form,
                role:e.target.value as UserRole
              })
            }
          >

            {Object.entries(ROLE_CONFIG).map(([key,role]) => (

              <option key={key} value={key}>
                {role.label}
              </option>

            ))}

          </Select>


          <div className="flex gap-3 pt-3">

            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => setShowModal(false)}
            >
              Cancel
            </Button>


            <Button
              type="submit"
              className="flex-1"
              loading={saving}
            >
              {editingUser ? 'Save Changes' : 'Send Invitation'}
            </Button>

          </div>

        </form>

      </Modal>


      <Modal
        open={!!deleteId}
        onClose={() => setDeleteId(null)}
        title="Delete User"
        size="sm"
      >

        <p className="text-sm text-slate-600">
          Are you sure you want to delete this user?
        </p>


        <div className="flex gap-3 mt-5">

          <Button
            variant="outline"
            className="flex-1"
            onClick={() => setDeleteId(null)}
          >
            Cancel
          </Button>


          <Button
            variant="danger"
            className="flex-1"
            onClick={handleDelete}
          >
            Delete
          </Button>

        </div>

      </Modal>


    </div>
  );
}