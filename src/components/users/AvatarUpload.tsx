import { useRef, useState } from "react";
import { Upload } from "lucide-react";
import { supabase } from "../../lib/supabase";

interface Props {
  value?: string | null;
  onChange: (url: string) => void;
}

export function AvatarUpload({
  value,
  onChange,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);

  const [loading, setLoading] =
    useState(false);

  const upload = async (
    file: File
  ) => {
    if (!file) return;

    setLoading(true);

    try {
      const ext =
        file.name.split(".").pop();

      const fileName = `${crypto.randomUUID()}.${ext}`;

      const { error } =
        await supabase.storage
          .from("avatars")
          .upload(fileName, file);

      if (error) throw error;

      const {
        data: { publicUrl },
      } = supabase.storage
        .from("avatars")
        .getPublicUrl(fileName);

      onChange(publicUrl);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-center gap-3">

      <div
        className="cursor-pointer"
        onClick={() =>
          inputRef.current?.click()
        }
      >
        {value ? (
          <img
            src={value}
            className="w-24 h-24 rounded-full object-cover border"
          />
        ) : (
          <div className="w-24 h-24 rounded-full bg-slate-100 flex items-center justify-center">
            <Upload />
          </div>
        )}
      </div>

      <button
        type="button"
        className="text-sm text-blue-600"
        onClick={() =>
          inputRef.current?.click()
        }
      >
        {loading
          ? "Uploading..."
          : "Upload Photo"}
      </button>

      <input
        ref={inputRef}
        hidden
        type="file"
        accept="image/*"
        onChange={(e) => {
          if (
            e.target.files &&
            e.target.files[0]
          ) {
            upload(e.target.files[0]);
          }
        }}
      />

    </div>
  );
}