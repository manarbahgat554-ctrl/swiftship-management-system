import { useState } from "react";
import { Save } from "lucide-react";

import { supabase } from "../../lib/supabase";
import { useApp } from "../../context/AppContext";

export function ProfileForm() {
  const { currentUser, setCurrentUser } = useApp();

  const [fullName, setFullName] = useState(
    currentUser?.full_name ?? ""
  );

  const [phone, setPhone] = useState(
    currentUser?.phone ?? ""
  );

  const [loading, setLoading] = useState(false);

  const [message, setMessage] = useState("");

  const [error, setError] = useState("");

  if (!currentUser) return null;

  const user = currentUser;


  async function uploadAvatar(file: File) {
    setLoading(true);
    setError("");
    setMessage("");

    const extension = file.name.split(".").pop();

    const fileName = `${user.id}.${extension}`;


    const { error: uploadError } =
      await supabase.storage
        .from("avatars")
        .upload(fileName, file, {
          upsert: true,
        });


    if (uploadError) {
      setLoading(false);
      setError(uploadError.message);
      return;
    }


    const { data } =
      supabase.storage
        .from("avatars")
        .getPublicUrl(fileName);


    const avatarUrl = data.publicUrl;


    const { error: dbError } =
      await supabase
        .from("app_users")
        .update({
          avatar_url: avatarUrl,
        })
        .eq("id", user.id);


    if (dbError) {
      setLoading(false);
      setError(dbError.message);
      return;
    }


    setCurrentUser({
      ...user,
      avatar_url: avatarUrl,
    });


    setLoading(false);

    setMessage("Profile photo updated.");
  }



  async function saveProfile() {
    setLoading(true);

    setError("");
    setMessage("");


    const { error } =
      await supabase
        .from("app_users")
        .update({
          full_name: fullName,
          phone,
        })
        .eq("id", user.id);



    setLoading(false);


    if (error) {
      setError(error.message);
      return;
    }



    setCurrentUser({
      ...user,
      full_name: fullName,
      phone,
    });


    setMessage(
      "Profile updated successfully."
    );
  }



  return (
    <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-6">


      <h2 className="text-xl font-semibold mb-6">
        Profile Information
      </h2>



      {error && (
        <div className="mb-4 rounded-lg bg-red-50 border border-red-200 p-3 text-red-700">
          {error}
        </div>
      )}



      {message && (
        <div className="mb-4 rounded-lg bg-green-50 border border-green-200 p-3 text-green-700">
          {message}
        </div>
      )}



      <div className="space-y-5">


        <div>

          <label className="block mb-2 text-sm font-medium">
            Full Name
          </label>


          <input
            className="w-full border rounded-lg px-4 py-3"
            value={fullName}
            onChange={(e) =>
              setFullName(e.target.value)
            }
          />


        </div>




        <div>

          <label className="block mb-2 text-sm font-medium">
            Phone
          </label>


          <input
            className="w-full border rounded-lg px-4 py-3"
            value={phone}
            onChange={(e) =>
              setPhone(e.target.value)
            }
          />


        </div>




        <div>

          <label className="block mb-2 text-sm font-medium">
            Profile Photo
          </label>


          <input
            type="file"
            accept="image/*"
            onChange={(e) => {

              if (!e.target.files?.length)
                return;


              uploadAvatar(
                e.target.files[0]
              );

            }}
          />


        </div>




        <button
          onClick={saveProfile}
          disabled={loading}
          className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-lg flex items-center gap-2"
        >

          <Save size={18} />


          {loading
            ? "Saving..."
            : "Save Changes"
          }


        </button>


      </div>


    </div>
  );
}