import { ArrowRight, Eye, EyeOff, Info, Lock, Mail, MailCheck } from 'lucide-react';
import { motion } from 'motion/react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { Button, Field } from '@/components/ui';
import { AUTH_ENABLED, CONTACT } from '@/config/env';
import { useApp } from '@/lib/store';

const base = import.meta.env.BASE_URL;

function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[1.1fr_1fr]">
      {/* Masaüstü: sitedeki hero diliyle görsel panel */}
      <aside className="sticky top-0 hidden h-dvh overflow-hidden lg:block">
        <img src={base + 'images/hero.webp'} alt="" className="absolute inset-0 h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-br from-black/85 via-black/70 to-primary/60" />
        <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-40" viewBox="0 0 600 800" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <g stroke="white" strokeWidth="1" strokeDasharray="6 10">
            <line x1="80" y1="140" x2="300" y2="300" />
            <line x1="300" y1="300" x2="220" y2="560" />
            <line x1="300" y1="300" x2="520" y2="200" />
            <line x1="520" y1="200" x2="480" y2="520" />
            <line x1="220" y1="560" x2="480" y2="520" />
          </g>
          <g fill="hsl(0 65% 51%)">
            <circle cx="80" cy="140" r="6" />
            <circle cx="300" cy="300" r="9" />
            <circle cx="220" cy="560" r="6" />
            <circle cx="520" cy="200" r="7" />
            <circle cx="480" cy="520" r="8" />
          </g>
        </svg>
        <div className="relative flex h-full flex-col justify-between p-12 text-white">
          <div className="flex items-center gap-3">
            <img src={base + 'pomegranate.webp'} alt="" className="h-12 w-auto" />
            <div>
              <p className="font-heading text-2xl font-extrabold leading-none">GBN</p>
              <p className="text-sm text-white/70">Güç Birliği Networking</p>
            </div>
          </div>
          <div className="max-w-lg">
            <p className="kicker text-white/80">
              <span className="h-1.5 w-1.5 bg-primary" /> Üye uygulaması
            </p>
            <h1 className="mt-4 font-heading text-4xl font-extrabold leading-[1.08] tracking-tight">
              Daha fazla nitelikli müşteri
              <br />
              <span className="text-primary">almaya hazır mısınız?</span>
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-white/75">
              Ziyaretlerini, iş yönlendirmelerini ve misafirlerini tek yerden takip et. Grubundaki her bağlantı somut işe dönüşsün.
            </p>
            <ul className="mt-8 grid grid-cols-2 gap-x-6 gap-y-3 text-sm text-white/85">
              {['Ayda 3 üye ziyareti', 'Ayda 3 iş yönlendirmesi', 'Yılda 1 stratejik ziyaret', 'Puan ve sıralama'].map((t) => (
                <li key={t} className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 bg-primary" /> {t}
                </li>
              ))}
            </ul>
          </div>
          <p className="text-xs text-white/50">© {new Date().getFullYear()} Güç Birliği Networking · gbntr.com</p>
        </div>
      </aside>

      <main className="flex min-h-dvh flex-col px-5 pb-10 pt-safe sm:px-10 lg:px-16 lg:py-12">
        <div className="mx-auto my-auto w-full max-w-sm">
          <img src={base + 'logo-wide.webp'} alt="GBN — Güç Birliği Networking" className="mx-auto mb-8 mt-8 h-auto w-64 lg:hidden" />
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.3 }}>
            {children}
          </motion.div>
        </div>
      </main>
    </div>
  );
}

/** Giriş sistemi kapalıyken gösterilen bilgi kutusu */
function PassiveNotice({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      className="overflow-hidden"
      role="status"
    >
      <div className="mt-4 flex gap-3 border-l-2 border-primary bg-primary/5 p-3.5 text-sm leading-relaxed text-foreground">
        <Info size={18} className="mt-0.5 shrink-0 text-primary" />
        <div>{children}</div>
      </div>
    </motion.div>
  );
}

function PasswordInput({ value, onChange, autoComplete }: { value: string; onChange: (v: string) => void; autoComplete: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        className="field pr-11"
        type={show ? 'text' : 'password'}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        required
        minLength={8}
      />
      <button
        type="button"
        onClick={() => setShow(!show)}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-muted-foreground hover:text-foreground"
        aria-label={show ? 'Şifreyi gizle' : 'Şifreyi göster'}
      >
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}

export function LoginPage() {
  const { api, setUser, refresh, toast } = useApp();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [passive, setPassive] = useState(false);

  const enterDemo = async () => {
    setBusy(true);
    const u = await api.login('demo', 'demo');
    setUser(u);
    await refresh();
    setBusy(false);
    navigate('/', { replace: true });
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!AUTH_ENABLED) return setPassive(true);
    setBusy(true);
    try {
      const u = await api.login(email.trim(), password);
      setUser(u);
      await refresh();
      navigate('/', { replace: true });
    } catch (err) {
      toast((err as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout>
      <h2 className="font-heading text-3xl font-bold tracking-tight">Giriş yap</h2>
      <p className="mt-2 text-muted-foreground">GBN üye hesabınla devam et.</p>

      <form onSubmit={submit} className="mt-8 space-y-4">
        <Field label="E-posta">
          <div className="relative">
            <Mail size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input className="field pl-10" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="ornek@firma.com" />
          </div>
        </Field>
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <span className="label mb-0">Şifre</span>
            <Link to="/sifremi-unuttum" className="text-sm font-medium text-primary hover:underline">
              Şifremi unuttum
            </Link>
          </div>
          <PasswordInput value={password} onChange={setPassword} autoComplete="current-password" />
        </div>
        <Button type="submit" block size="lg" loading={busy && AUTH_ENABLED}>
          <Lock size={17} /> Giriş yap
        </Button>
      </form>

      {passive && (
        <PassiveNotice>
          <strong>Üye girişi çok yakında açılıyor.</strong> E-posta doğrulama sistemi bağlandığında hesabınızla giriş
          yapabileceksiniz. Şimdilik uygulamayı örnek verilerle inceleyebilirsiniz.
        </PassiveNotice>
      )}

      {!AUTH_ENABLED && (
        <div className="mt-8 border-t border-border pt-6">
          <Button variant="dark" block size="lg" onClick={enterDemo} loading={busy}>
            Örnek verilerle incele <ArrowRight size={17} />
          </Button>
          <p className="mt-2 text-center text-xs text-muted-foreground">Demo modunda tüm kişiler ve firmalar kurgusaldır.</p>
        </div>
      )}

      <p className="mt-8 text-center text-sm text-muted-foreground">
        Henüz üye değil misin?{' '}
        <Link to="/kayit" className="font-semibold text-primary hover:underline">
          Üyelik başvurusu yap
        </Link>
      </p>
    </AuthLayout>
  );
}

const categories = [
  'Müteahhit', 'Mimarlık', 'İç Mimarlık', 'Statik Proje', 'Elektrik Tesisatı', 'Mekanik Tesisat', 'Hazır Beton', 'İnşaat Demiri',
  'Yalıtım', 'Alüminyum & PVC Doğrama', 'Seramik & Vitrifiye', 'Asansör', 'Peyzaj', 'Zemin Etüdü', 'Gayrimenkul Danışmanlığı',
  'İnşaat Hukuku', 'Mali Müşavirlik', 'Sigorta', 'Vinç & İş Makinesi',
];

export function RegisterPage() {
  const { api, toast } = useApp();
  const [f, setF] = useState({ name: '', company: '', category: '', phone: '', email: '', birthday: '', referredBy: '', password: '' });
  const [kvkk, setKvkk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [state, setState] = useState<'form' | 'passive' | 'sent'>('form');
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!AUTH_ENABLED) return setState('passive');
    setBusy(true);
    try {
      await api.register({ ...f, email: f.email.trim() });
      setState('sent');
    } catch (err) {
      toast((err as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  };

  if (state === 'sent')
    return (
      <AuthLayout>
        <MailCheck size={44} className="text-primary" />
        <h2 className="mt-4 font-heading text-3xl font-bold tracking-tight">Başvurun alındı</h2>
        <p className="mt-3 leading-relaxed text-muted-foreground">
          <strong className="text-foreground">{f.email}</strong> adresine bir doğrulama e-postası gönderdik. E-postanı
          doğruladıktan sonra başvurun grup yönetimi tarafından değerlendirilecek ve onaylandığında giriş yapabileceksin.
        </p>
        <Link to="/giris" className="mt-8 inline-flex items-center gap-2 font-semibold text-primary">
          Giriş sayfasına dön <ArrowRight size={16} />
        </Link>
      </AuthLayout>
    );

  return (
    <AuthLayout>
      <h2 className="font-heading text-3xl font-bold tracking-tight">Üyelik başvurusu</h2>
      <p className="mt-2 text-muted-foreground">
        GBN'de her sektörden yalnızca bir üye yer alır. Başvurun değerlendirildikten sonra hesabın açılır.
      </p>

      <form onSubmit={submit} className="mt-7 space-y-4">
        <Field label="Ad soyad">
          <input className="field" value={f.name} onChange={set('name')} required autoComplete="name" />
        </Field>
        <Field label="Firma">
          <input className="field" value={f.company} onChange={set('company')} required autoComplete="organization" />
        </Field>
        <Field label="Meslek / kategori" hint="Listede yoksa kendin yazabilirsin.">
          <input className="field" value={f.category} onChange={set('category')} required list="gbn-categories" placeholder="ör. Elektrik Tesisatı" />
          <datalist id="gbn-categories">
            {categories.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Telefon">
            <input className="field" type="tel" inputMode="tel" value={f.phone} onChange={set('phone')} required autoComplete="tel" placeholder="05xx xxx xx xx" />
          </Field>
          <Field label="Doğum tarihi">
            <input className="field" type="date" value={f.birthday} onChange={set('birthday')} />
          </Field>
        </div>
        <Field label="E-posta">
          <input className="field" type="email" inputMode="email" value={f.email} onChange={set('email')} required autoComplete="email" />
        </Field>
        <Field label="Referans üye (varsa)" hint="Sizi GBN'ye davet eden üyenin adı.">
          <input className="field" value={f.referredBy} onChange={set('referredBy')} />
        </Field>
        <Field label="Şifre" hint="En az 8 karakter.">
          <PasswordInput value={f.password} onChange={(v) => setF({ ...f, password: v })} autoComplete="new-password" />
        </Field>
        <label className="flex items-start gap-3 text-sm text-muted-foreground">
          <input type="checkbox" checked={kvkk} onChange={(e) => setKvkk(e.target.checked)} required className="mt-0.5 h-4 w-4 accent-[hsl(var(--primary))]" />
          <span>
            <a href={CONTACT.kvkk} target="_blank" rel="noopener noreferrer" className="font-medium text-foreground underline decoration-primary/50 underline-offset-2">
              KVKK kapsamında verilerimin işlenmesini kabul ediyorum.
            </a>{' '}
            İletişim bilgilerim GBN grup üyeleriyle paylaşılır.
          </span>
        </label>
        <Button type="submit" block size="lg" loading={busy}>
          Başvuruyu gönder <ArrowRight size={17} />
        </Button>
      </form>

      {state === 'passive' && (
        <PassiveNotice>
          <strong>Online başvurular çok yakında açılıyor.</strong> E-posta doğrulama sistemi bağlandığında başvurunuzu
          buradan gönderebileceksiniz. Şimdilik{' '}
          <a href={`mailto:${CONTACT.email}`} className="font-semibold text-primary underline">
            {CONTACT.email}
          </a>{' '}
          adresine yazabilirsiniz.
        </PassiveNotice>
      )}

      <p className="mt-8 text-center text-sm text-muted-foreground">
        Zaten üye misin?{' '}
        <Link to="/giris" className="font-semibold text-primary hover:underline">
          Giriş yap
        </Link>
      </p>
    </AuthLayout>
  );
}

export function ForgotPasswordPage() {
  const { api, toast } = useApp();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [state, setState] = useState<'form' | 'passive' | 'sent'>('form');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!AUTH_ENABLED) return setState('passive');
    setBusy(true);
    try {
      await api.requestPasswordReset(email.trim());
      setState('sent');
    } catch (err) {
      toast((err as Error).message, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthLayout>
      <h2 className="font-heading text-3xl font-bold tracking-tight">Şifremi unuttum</h2>
      <p className="mt-2 text-muted-foreground">E-posta adresini yaz, şifre yenileme bağlantısı gönderelim.</p>
      {state === 'sent' ? (
        <div className="mt-8 flex gap-3 border-l-2 border-success bg-success/5 p-4 text-sm">
          <MailCheck size={18} className="mt-0.5 shrink-0 text-success" />
          <p>Bu adrese kayıtlı bir hesap varsa şifre yenileme bağlantısı gönderildi. Gelen kutunu kontrol et.</p>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-8 space-y-4">
          <Field label="E-posta">
            <input className="field" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </Field>
          <Button type="submit" block size="lg" loading={busy}>
            Bağlantı gönder
          </Button>
        </form>
      )}
      {state === 'passive' && (
        <PassiveNotice>
          <strong>Şifre yenileme çok yakında açılıyor.</strong> E-posta sistemi bağlandığında bu sayfadan şifrenizi
          yenileyebileceksiniz.
        </PassiveNotice>
      )}
      <p className="mt-8 text-center text-sm">
        <Link to="/giris" className="font-semibold text-primary hover:underline">
          ← Girişe dön
        </Link>
      </p>
    </AuthLayout>
  );
}
