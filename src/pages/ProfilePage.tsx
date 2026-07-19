import { UserCircle } from "lucide-react";

import { useApp } from '../context/AppContext';

import { ProfileForm } from "../components/profile/ProfileForm";
import { ChangePassword } from "../components/profile/ChangePassword";

export function ProfilePage() {
  const { currentUser } = useApp();

  if (!currentUser) {
    return (
      <div className="flex justify-center items-center h-full">
        <p className="text-slate-500">
          Loading profile...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">

      {/* Header */}

      <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">

        <div className="flex items-center gap-5">

          {currentUser.avatar_url ? (

            <img
              src={currentUser.avatar_url}
              alt={currentUser.full_name}
              className="w-24 h-24 rounded-full object-cover border-4 border-blue-100"
            />

          ) : (

            <div className="w-24 h-24 rounded-full bg-blue-600 flex items-center justify-center">

              <UserCircle
                size={60}
                className="text-white"
              />

            </div>

          )}

          <div>

            <h1 className="text-3xl font-bold">

              {currentUser.full_name}

            </h1>

            <p className="text-slate-500 mt-1">

              {currentUser.email}

            </p>

            <div className="mt-3 inline-flex px-3 py-1 rounded-full bg-blue-100 text-blue-700 text-sm font-medium capitalize">

              {currentUser.role}

            </div>

          </div>

        </div>

      </div>

      {/* Information */}

      <ProfileForm />

      {/* Password */}

      <ChangePassword />

    </div>
  );
}