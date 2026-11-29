import { Bell, Check, ChevronRight, Download, ExternalLink, Footprints, Handshake, Landmark, LogOut, Mail, Pencil, QrCode, Share, Smartphone, UserPlus } from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import type { AppNotification, NotificationType } from '@/api/types';
import { useAction, useApp } from '@/lib/store';
import { daysUntil, formatDate, relativeTime } from '@/lib/format';
import { memberKpi } from '@/lib/kpi';
import { vcard } from '@/lib/vcard';
import { useInstall } from '@/lib/pwa';
import { BusinessCard } from '@/components/MemberCard';
import { Badge, Button, Card, Empty, Field, PageHeader, SectionTitle, Sheet } from '@/components/ui';
import { CONTACT, SITE_URL } from '@/config/env';

export function ProfilePage() {
  const { user, data, groups, api, setUser } = useApp();
  const navigate = useNavigate();
  const [edit, setEdit] = useState(false);
  const [qr, setQr] = useState(false);
  if (!user) return null;
  const y = memberKpi(data, user.id, { kind: 'year', year: new Date().getFullYear() });
  const all = memberKpi(data, user.id, { kind: 'all' });
  const left = user.membershipEnd ? daysUntil(user.membershipEnd) : null;
  const group = groups.find((g) => g.id === user.group);

  return (
    <div>
      <PageHeader kicker="Hesabım" title="Profilim" subtitle="Kartvizitin diğer üyelere bu şekilde görünür." />
      <div className="space-y-4 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-6 lg:space-y-0">
        <div className="space-y-4">
          <BusinessCard member={user} groupName={group?.name} />
          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" onClick={() => setEdit(true)}><Pencil size={16} /> Düzenle</Button>
            <Button variant="dark" onClick={() => setQr(true)}><QrCode size={16} /> QR kartvizit</Button>
          </div>
        </div>

        <div className="space-y-4">
          <Card className="p-5">
            <SectionTitle className="mb-4">Üyelik</SectionTitle>
            <dl className="space-y-2.5 text-sm">
              <Row k="Grup" v={group?.name ?? '—'} />
              <Row k="Başlangıç" v={user.membershipStart ? formatDate(user.membershipStart) : '—'} />
              <Row
                k="Bitiş"
                v={
                  user.membershipEnd ? (
                    <span className="inline-flex flex-wrap items-center justify-end gap-2">
                      {formatDate(user.membershipEnd)}
                      {left !== null && left <= 60 && <Badge tone={left <= 30 ? 'primary' : 'warning'}>{left} gün kaldı</Badge>}
                    </span>
                  ) : '—'
                }
              />
              <Row k="Doğum günü" v={user.birthday ? formatDate(user.birthday, { year: false }) : '—'} />
            </dl>
          </Card>

          <Card className="p-5">
            <SectionTitle className="mb-4">{new Date().getFullYear()} özetim</SectionTitle>
            <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4">
              <Mini icon={<Footprints size={16} />} v={y.visitsMade} l="Ziyaret" />
              <Mini icon={<Handshake size={16} />} v={y.referralsGiven} l="Yönlendirme" />
              <Mini icon={<UserPlus size={16} />} v={y.guestsInvited} l="Misafir" />
              <Mini icon={<Landmark size={16} />} v={y.strategicOrganized} l="Stratejik" />
            </div>
            <p className="mt-4 text-sm text-muted-foreground">Toplam puan: <strong className="font-heading text-foreground">{all.points}</strong></p>
          </Card>

          <InstallCard />

          <Card>
            <MenuLink to="/bildirimler" icon={<Bell size={18} />} label="Bildirimler" />
            <MenuLink to="/aktivite" icon={<Footprints size={18} />} label="Aktivitem" />
            <MenuLink href={SITE_URL} icon={<ExternalLink size={18} />} label="gbntr.com" />
            <MenuLink href={`mailto:${CONTACT.email}`} icon={<Mail size={18} />} label="Destek: gbn@inovakademi.com" />
            <button
              onClick={() => {
                api.logout();
                setUser(null);
                navigate('/giris', { replace: true });
              }}
              className="flex w-full items-center gap-3 px-4 py-3.5 text-left text-sm font-semibold text-primary hover:bg-muted"
            >
              <LogOut size={18} /> Çıkış yap
            </button>
          </Card>
          <p className="text-center text-xs text-muted-foreground">GBN Üye Uygulaması · sürüm {__APP_VERSION__}</p>
        </div>
      </div>

      <EditProfileSheet open={edit} onClose={() => setEdit(false)} />
      <QrSheet open={qr} onClose={() => setQr(false)} />
    </div>
  );
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="text-muted-foreground">{k}</dt>
      <dd className="text-right font-medium">{v}</dd>
    </div>
  );
}

function Mini({ icon, v, l }: { icon: React.ReactNode; v: number; l: string }) {
  return (
    <div className="border border-border p-3">
      <span className="text-primary">{icon}</span>
      <p className="mt-1 font-heading text-xl font-bold tabular">{v}</p>
      <p className="text-xs text-muted-foreground">{l}</p>
    </div>
  );
}

function MenuLink({ to, href, icon, label }: { to?: string; href?: string; icon: React.ReactNode; label: string }) {
  const cls = 'flex items-center gap-3 border-b border-border px-4 py-3.5 text-sm font-medium hover:bg-muted';
  const inner = (
    <>
      <span className="text-muted-foreground">{icon}</span>
      <span className="flex-1">{label}</span>
      <ChevronRight size={16} className="text-muted-foreground" />
    </>
  );
  return to ? <Link to={to} className={cls}>{inner}</Link> : <a href={href} target="_blank" rel="noopener noreferrer" className={cls}>{inner}</a>;
}

function InstallCard() {
  const { installed, canPrompt, ios, prompt } = useInstall();
  const [help, setHelp] = useState(false);
  if (installed) return null;
  return (
    <Card accent className="p-5">
      <div className="flex gap-4">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center bg-primary text-white"><Smartphone size={22} /></span>
        <div className="min-w-0 flex-1">
          <p className="font-heading font-bold">Uygulamayı ana ekrana ekle</p>
          <p className="mt-1 text-sm text-muted-foreground">Tek dokunuşla aç, bildirimleri kaçırma.</p>
          <div className="mt-3">
            {canPrompt ? (
              <Button size="sm" onClick={() => prompt()}><Download size={15} /> Yükle</Button>
            ) : (
              <Button size="sm" variant="outline" onClick={() => setHelp(!help)}>Nasıl eklerim?</Button>
            )}
          </div>
          {help && (
            <ol className="mt-3 list-decimal space-y-1 pl-5 text-sm text-muted-foreground">
              {ios ? (
                <>
                  <li>Safari'de alttaki <Share size={14} className="inline" /> <strong>Paylaş</strong> düğmesine dokun.</li>
                  <li><strong>Ana Ekrana Ekle</strong>'yi seç.</li>
                  <li>Sağ üstten <strong>Ekle</strong>'ye dokun.</li>
                </>
              ) : (
                <>
                  <li>Tarayıcı menüsünü (⋮) aç.</li>
                  <li><strong>Uygulamayı yükle</strong> veya <strong>Ana ekrana ekle</strong>'yi seç.</li>
                </>
              )}
            </ol>
          )}
        </div>
      </div>
    </Card>
  );
}

function EditProfileSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, api } = useApp();
  const { run, busy } = useAction();
  const [f, setF] = useState({ name: '', phone: '', company: '', title: '', bio: '', website: '', address: '', birthday: '' });
  useEffect(() => {
    if (open && user)
      setF({ name: user.name, phone: user.phone, company: user.company, title: user.title ?? '', bio: user.bio ?? '', website: user.website ?? '', address: user.address ?? '', birthday: user.birthday ?? '' });
  }, [open, user]);
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const r = await run(() => api.updateProfile(f), 'Profil güncellendi.');
    if (r) onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title="Profili düzenle">
      <form onSubmit={submit} className="space-y-4">
        <Field label="Ad soyad"><input className="field" value={f.name} onChange={set('name')} required /></Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Telefon"><input className="field" type="tel" value={f.phone} onChange={set('phone')} required /></Field>
          <Field label="Doğum tarihi"><input className="field" type="date" value={f.birthday} onChange={set('birthday')} /></Field>
          <Field label="Firma"><input className="field" value={f.company} onChange={set('company')} required /></Field>
          <Field label="Unvan"><input className="field" value={f.title} onChange={set('title')} /></Field>
        </div>
        <Field label="Web sitesi"><input className="field" type="url" value={f.website} onChange={set('website')} placeholder="https://" /></Field>
        <Field label="Adres / bölge"><input className="field" value={f.address} onChange={set('address')} /></Field>
        <Field label="Hakkında" hint="Diğer üyeler hangi işleri sana yönlendirebilir?"><textarea className="field min-h-24" value={f.bio} onChange={set('bio')} maxLength={500} /></Field>
        <p className="text-xs text-muted-foreground">Kategori ve e-posta değişiklikleri için grup yönetimine başvurun.</p>
        <Button type="submit" block size="lg" loading={busy}><Check size={16} /> Kaydet</Button>
      </form>
    </Sheet>
  );
}

function QrSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user } = useApp();
  const [svg, setSvg] = useState('');
  useEffect(() => {
    if (open && user) QRCode.toString(vcard(user), { type: 'svg', margin: 1, color: { dark: '#0a0a0a', light: '#ffffff' }, errorCorrectionLevel: 'M' }).then(setSvg);
  }, [open, user]);
  if (!user) return null;
  return (
    <Sheet open={open} onClose={onClose} title="QR kartvizit">
      <div className="text-center">
        <p className="text-sm text-muted-foreground">Karşındaki kişi telefon kamerasıyla okutsun, bilgilerin rehberine kaydolsun.</p>
        <div className="mx-auto mt-5 w-64 border border-border bg-white p-3" dangerouslySetInnerHTML={{ __html: svg }} aria-label="Kartvizit QR kodu" role="img" />
        <p className="mt-4 font-heading text-lg font-bold">{user.name}</p>
        <p className="text-sm text-primary">{user.category}</p>
      </div>
    </Sheet>
  );
}

const ntfIcon: Record<NotificationType, React.ReactNode> = {
  visit_request: <Footprints size={16} />,
  visit_confirmed: <Check size={16} />,
  visit_rejected: <Footprints size={16} />,
  referral_received: <Handshake size={16} />,
  referral_update: <Handshake size={16} />,
  birthday: <span>🎂</span>,
  membership: <Bell size={16} />,
  system: <Bell size={16} />,
};

export function NotificationsPage() {
  const { notifications, api, refresh } = useApp();
  const list = [...notifications].sort((a, b) => b.created.localeCompare(a.created));
  const unread = list.filter((n) => !n.read);
  useEffect(() => {
    // sayfadan çıkarken okundu say
    return () => {
      if (unread.length) void api.markNotificationsRead(unread.map((n) => n.id)).then(refresh);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="lg:max-w-3xl">
      <PageHeader
        kicker="Gelen kutusu"
        title="Bildirimler"
        actions={unread.length > 0 && <Button size="sm" variant="outline" onClick={() => api.markNotificationsRead().then(refresh)}>Tümünü okundu yap</Button>}
      />
      {!list.length ? (
        <Empty icon={<Bell size={28} />} title="Bildirim yok" />
      ) : (
        <Card>
          <ul className="divide-y divide-border">
            {list.map((n) => <NotificationRow key={n.id} n={n} />)}
          </ul>
        </Card>
      )}
    </div>
  );
}

function NotificationRow({ n }: { n: AppNotification }) {
  const body = (
    <div className={`flex gap-3 px-4 py-3.5 ${n.read ? '' : 'bg-primary/5'}`}>
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center ${n.read ? 'bg-muted text-muted-foreground' : 'bg-primary text-white'}`}>{ntfIcon[n.type]}</span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{n.title}</p>
        <p className="mt-0.5 text-sm text-muted-foreground">{n.body}</p>
        <p className="mt-1 text-xs text-muted-foreground">{relativeTime(n.created)}</p>
      </div>
      {!n.read && <span className="mt-1.5 h-2 w-2 shrink-0 bg-primary" aria-label="okunmadı" />}
    </div>
  );
  return <li>{n.link ? <Link to={n.link} className="block hover:bg-muted/40">{body}</Link> : body}</li>;
}
