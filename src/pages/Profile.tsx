import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "../contexts/AuthContext";
import { supabase } from "../lib/supabase";
import type { Profile } from "../types";

const defaultProfile: Profile = {
  id: "",
  full_name: "",
  phone: "",
  currency: "MZN",
  date_format: "dd/MM/yyyy",
  time_format: "HH:mm",
  avatar_url: null
};

export default function ProfilePage() {
  const { user } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [err, setErr] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!user) return;
    load();
  }, [user]);

  async function load() {
    if (!user) return;
    setErr("");
    const { data, error } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
    if (error) {
      setErr(error.message);
      return;
    }
    setProfile((data as Profile | null) ?? { ...defaultProfile, id: user.id });
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!user || !profile) return;
    setSaving(true);
    const { error, data } = await supabase
      .from("profiles")
      .upsert({ ...profile, id: user.id })
      .select("*")
      .single();
    setSaving(false);
    if (error) {
      setErr(error.message);
      return;
    }
    setProfile(data as Profile);
  }

  async function uploadAvatar(file: File) {
    if (!user) return;
    setUploading(true);
    const fileExt = file.name.split(".").pop();
    const fileName = `${user.id}-${Date.now()}.${fileExt}`;
    const { error: uploadErr } = await supabase.storage.from("avatars").upload(fileName, file, { upsert: true });
    if (uploadErr) {
      setErr(uploadErr.message);
      setUploading(false);
      return;
    }
    const { data } = supabase.storage.from("avatars").getPublicUrl(fileName);
    const url = data.publicUrl;
    const { error: updateErr } = await supabase.from("profiles").update({ avatar_url: url }).eq("id", user.id);
    setUploading(false);
    if (updateErr) {
      setErr(updateErr.message);
      return;
    }
    setProfile((prev) => (prev ? { ...prev, avatar_url: url } : prev));
  }

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold">Perfil</h1>
        <p className="text-sm app-muted">Atualize seus dados e avatar</p>
      </div>

      {err && <div className="text-red-600">{err}</div>}

      {profile && (
        <form onSubmit={onSubmit} className="app-surface rounded-xl p-4 space-y-4">
          <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
            {profile.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt="Avatar"
                className="w-16 h-16 rounded-full object-cover border"
                style={{ borderColor: "var(--app-border)" }}
              />
            ) : (
              <div className="w-16 h-16 rounded-full app-surface shadow-none" />
            )}
            <label className="px-3 py-2 rounded app-outline-btn cursor-pointer">
              {uploading ? "Enviando..." : "Trocar avatar"}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) uploadAvatar(file);
                }}
                disabled={uploading}
              />
            </label>
          </div>

          <div className="grid md:grid-cols-2 gap-3">
            <div>
              <label className="block text-sm mb-1">Nome completo</label>
              <input
                className="w-full border border-gray-200 dark:border-gray-700 rounded px-3 py-2 bg-transparent"
                value={profile.full_name || ""}
                onChange={(e) => setProfile((p) => (p ? { ...p, full_name: e.target.value } : p))}
              />
            </div>
            <div>
              <label className="block text-sm mb-1">Telefone</label>
              <input
                className="w-full border border-gray-200 dark:border-gray-700 rounded px-3 py-2 bg-transparent"
                value={profile.phone || ""}
                onChange={(e) => setProfile((p) => (p ? { ...p, phone: e.target.value } : p))}
              />
            </div>
            <div>
              <label className="block text-sm mb-1">Moeda</label>
              <input
                className="w-full border border-gray-200 dark:border-gray-700 rounded px-3 py-2 bg-transparent"
                value={profile.currency || ""}
                onChange={(e) => setProfile((p) => (p ? { ...p, currency: e.target.value } : p))}
              />
            </div>
            <div>
              <label className="block text-sm mb-1">Formato de data</label>
              <input
                className="w-full border border-gray-200 dark:border-gray-700 rounded px-3 py-2 bg-transparent"
                value={profile.date_format || ""}
                onChange={(e) => setProfile((p) => (p ? { ...p, date_format: e.target.value } : p))}
              />
            </div>
            <div>
              <label className="block text-sm mb-1">Formato de hora</label>
              <input
                className="w-full border border-gray-200 dark:border-gray-700 rounded px-3 py-2 bg-transparent"
                value={profile.time_format || ""}
                onChange={(e) => setProfile((p) => (p ? { ...p, time_format: e.target.value } : p))}
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full sm:w-auto px-3 py-2 rounded primary-btn"
            disabled={saving}
          >
            {saving ? "Salvando..." : "Salvar perfil"}
          </button>
        </form>
      )}
    </div>
  );
}

