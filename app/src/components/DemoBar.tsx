import { FlaskConical, RefreshCw, UserCog } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useApp } from '@/lib/store';
import { Avatar, Sheet } from './ui';
import { roleLabel } from '@/lib/format';

/** Demo modunda: örnek veri uyarısı + "başka üye gözüyle bak" (ziyaret onayı akışını göstermek için) */
export default function DemoBar() {
  const { api, user, data, refresh, toast } = useApp();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  if (api.mode !== 'demo' || !user) return null;
  const active = data.members.filter((m) => m.status === 'active');

  return (
    <>
      <div className="flex items-center gap-2 bg-secondary px-4 py-1.5 text-xs text-white/80 lg:px-8">
        <FlaskConical size={14} className="shrink-0 text-primary" />
        <span className="min-w-0 flex-1 truncate">
          <span className="font-semibold text-white">Demo</span>
          <span className="hidden sm:inline"> · örnek verilerle çalışıyor, kişiler kurgusaldır</span>
        </span>
        <button onClick={() => setOpen(true)} className="inline-flex shrink-0 items-center gap-1.5 font-semibold text-white hover:text-primary">
          <UserCog size={14} /> Üye değiştir
        </button>
      </div>

      <Sheet open={open} onClose={() => setOpen(false)} title="Başka bir üyenin gözünden bak">
        <p className="mb-4 text-sm text-muted-foreground">
          Ziyaret onayı gibi iki taraflı akışları denemek için başka bir üyeye geçin. Örneğin bir üyeye “ziyarete geldim”
          bildirin, sonra o üyeye geçip onaylayın.
        </p>
        <ul className="divide-y divide-border border border-border">
          {active.map((m) => (
            <li key={m.id}>
              <button
                onClick={async () => {
                  await api.switchUser?.(m.id);
                  await refresh();
                  setOpen(false);
                  navigate('/');
                  toast(`${m.name} olarak devam ediyorsunuz.`);
                }}
                className={`flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-muted ${m.id === user.id ? 'bg-muted' : ''}`}
              >
                <Avatar member={m} size={34} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{m.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">{m.category}</span>
                </span>
                {m.role !== 'member' && <span className="text-xs font-semibold text-primary">{roleLabel[m.role]}</span>}
              </button>
            </li>
          ))}
        </ul>
        <button
          onClick={async () => {
            api.resetDemo?.();
            await refresh();
            setOpen(false);
            toast('Demo verileri sıfırlandı.');
          }}
          className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-muted-foreground hover:text-primary"
        >
          <RefreshCw size={14} /> Demo verilerini sıfırla
        </button>
      </Sheet>
    </>
  );
}
