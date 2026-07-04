import { Save, Settings } from "lucide-react";
import { useEffect, useState } from "react";
import Button from "../../components/Button";
import Card from "../../components/Card";
import Input from "../../components/Input";
import LoadingSpinner from "../../components/LoadingSpinner";
import { Alert, PageHeader } from "../../components/ui";
import { errorMessage, systemApi } from "../../services/api";

const defaults = {
  platform_name: "LearnAI",
  support_email: "",
  registration_enabled: true,
  maintenance_mode: false,
  ai_enabled: true,
  max_upload_mb: 50,
};

export default function SystemSettings() {
  const [settings, setSettings] = useState(defaults);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  useEffect(() => {
    systemApi.settings().then(({ data }) => setSettings({ ...defaults, ...data.settings })).catch((requestError) => setError(errorMessage(requestError))).finally(() => setLoading(false));
  }, []);
  const save = async (event) => {
    event.preventDefault();
    setSaving(true); setError(""); setSuccess("");
    try {
      await systemApi.updateSettings({ ...settings, max_upload_mb: Number(settings.max_upload_mb) });
      setSuccess("System settings saved successfully");
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setSaving(false);
    }
  };
  if (loading) return <LoadingSpinner label="Loading system settings" />;
  return <>
    <PageHeader eyebrow="Super Admin" title="System Settings" description="Control platform identity, registration, AI availability, and upload limits." />
    <div className="mb-5 space-y-3">{error && <Alert>{error}</Alert>}{success && <Alert type="success">{success}</Alert>}</div>
    <form onSubmit={save} className="grid gap-6 xl:grid-cols-2">
      <Card className="p-6">
        <div className="mb-5 flex items-center gap-3"><span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-600"><Settings size={20} /></span><div><h2 className="font-bold">General settings</h2><p className="text-sm text-slate-500">Platform-facing information and limits</p></div></div>
        <div className="space-y-4">
          <Input label="Platform name" required value={settings.platform_name} onChange={(event) => setSettings({ ...settings, platform_name: event.target.value })} />
          <Input label="Support email" type="email" value={settings.support_email} onChange={(event) => setSettings({ ...settings, support_email: event.target.value })} />
          <Input label="Maximum upload size (MB)" type="number" min="1" max="500" value={settings.max_upload_mb} onChange={(event) => setSettings({ ...settings, max_upload_mb: event.target.value })} />
        </div>
      </Card>
      <Card className="p-6">
        <h2 className="font-bold">Feature availability</h2>
        <p className="mt-1 text-sm text-slate-500">Enable or temporarily suspend platform capabilities.</p>
        <div className="mt-5 space-y-3">
          {[["registration_enabled", "Public registration", "Allow new student and teacher registrations."], ["ai_enabled", "Gemini AI features", "Allow authorized users to access AI tools."], ["maintenance_mode", "Maintenance mode", "Signal that the platform is undergoing maintenance."]].map(([key, label, text]) => (
            <label key={key} className="flex items-start justify-between gap-4 rounded-xl border border-slate-100 p-4">
              <span><strong className="block text-sm text-ink">{label}</strong><span className="mt-1 block text-xs text-slate-500">{text}</span></span>
              <input type="checkbox" className="mt-1 size-5 accent-brand-600" checked={Boolean(settings[key])} onChange={(event) => setSettings({ ...settings, [key]: event.target.checked })} />
            </label>
          ))}
        </div>
      </Card>
      <div className="xl:col-span-2 flex justify-end"><Button type="submit" loading={saving}><Save size={18} /> Save settings</Button></div>
    </form>
  </>;
}
