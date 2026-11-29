import { RefreshCw } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';

/** Yeni sürüm yayınlandığında kullanıcıya yenileme önerir */
export default function UpdatePrompt() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, reg) {
      // saatte bir güncelleme kontrolü
      if (reg) setInterval(() => reg.update().catch(() => {}), 60 * 60 * 1000);
    },
  });
  if (!needRefresh) return null;
  return (
    <div className="fixed inset-x-4 top-4 z-[90] mx-auto flex max-w-md items-center gap-3 bg-secondary p-3 pl-4 text-sm text-white shadow-xl lg:left-auto lg:right-8">
      <RefreshCw size={18} className="shrink-0 text-primary" />
      <span className="flex-1">Uygulamanın yeni sürümü hazır.</span>
      <button onClick={() => setNeedRefresh(false)} className="px-2 py-1.5 text-white/70">Sonra</button>
      <button onClick={() => updateServiceWorker(true)} className="bg-primary px-3 py-1.5 font-semibold">Yenile</button>
    </div>
  );
}
