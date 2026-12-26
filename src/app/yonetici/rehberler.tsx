import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import React, { useState } from 'react';
import { Linking, Pressable, Text, TextInput, View } from 'react-native';
import { FAlan } from '../../bilesen/form';
import { Bos, Dugme, Ekran, Kart, s } from '../../bilesen/ortak';
import { Hata, KucukDugme, Yukleniyor } from '../../bilesen/yonetim';
import { R } from '../../lib/tema';
import { al, bildir, GrupKayit, onayla, sb, SITE, useVeri } from '../../lib/yonetim';

type Rol = { user_id: string; ad: string | null; kullanici_adi: string | null };
type V = { roller: Rol[]; atama: { user_id: string; kafile_id: string }[]; gruplar: GrupKayit[] };
const GIRIS = SITE + 'admin.html';
const girisMetni = (ad: string, ka: string, sifre: string) =>
  'Merhaba ' + ad + ',\n\nİsmail Coşar Turizm rehber hesabınız ' + (sifre ? 'hazır' : 'bilgileri') + '.\n\n🔗 Giriş adresi: ' + GIRIS + '\n📱 Ya da İsmail Coşar Turizm uygulamasında “Yönetici girişi”\n👤 Kullanıcı adı: ' + ka + '\n🔑 Şifre: ' + (sifre || 'size daha önce iletilen şifre') + '\n\nGirişten sonra "Gruplarım" ekranında size atanan grupların katılımcı ve oda listesini görebilir, oda numaralarını girebilirsiniz.';

// Hesap açma/şifre/silme web panelindeki gibi "rehber-hesap" sunucu fonksiyonuyla yapılır
async function rehberIslem(govde: Record<string, string>) {
  const { data, error } = await sb.functions.invoke('rehber-hesap', { body: govde });
  let hata: string | undefined = data && data.hata;
  if (error && !hata) { try { const j = await (error as { context?: Response }).context?.json(); hata = j?.hata || error.message; } catch { hata = error.message; } }
  if (hata) { bildir(hata); return null; }
  return data || {};
}

export default function Rehberler() {
  const [yeniAcik, setYeniAcik] = useState(false);
  const [f, setF] = useState({ ad: '', ka: '', sifre: '' });
  const [son, setSon] = useState<{ ad: string; ka: string; sifre: string; yeni: boolean } | null>(null);
  const [sifreler, setSifreler] = useState<Record<string, string>>({});
  const [acik, setAcik] = useState<string | null>(null);
  const [bekle, setBekle] = useState(false);
  const { veri: v, setVeri, hata, yenile } = useVeri<V>(async () => {
    const [roller, atama, gruplar] = await Promise.all([
      al<Rol[]>(sb.from('kullanici_rolleri').select('*').eq('rol', 'rehber')), al<V['atama']>(sb.from('kafile_rehberleri').select('*')),
      al<GrupKayit[]>(sb.from('kafileler').select('*').order('baslangic', { ascending: false }))]);
    return { roller, atama, gruplar };
  });
  const geri = () => router.back();
  if (!v) return <Ekran baslik="Rehber hesapları" geri={geri}>{hata ? <Hata yazi={hata} tekrar={yenile} /> : <Yukleniyor />}</Ekran>;
  const formAcik = yeniAcik || !v.roller.length;

  async function olustur() {
    const ad = f.ad.trim(), ka = f.ka.trim().toLocaleLowerCase('en');
    if (ad.length < 2) { bildir('Ad soyad gerekli.'); return; }
    if (!/^[a-z0-9._-]{3,30}$/.test(ka)) { bildir('Kullanıcı adı 3-30 karakter; Türkçe karakter ve boşluk olmadan (ör. ali.yilmaz).'); return; }
    if (f.sifre.length < 8) { bildir('Şifre en az 8 karakter olmalı.'); return; }
    setBekle(true);
    const r = await rehberIslem({ islem: 'olustur', ad, kullanici_adi: ka, sifre: f.sifre });
    setBekle(false);
    if (!r) return;
    setSon({ ad, ka, sifre: f.sifre, yeni: true }); setF({ ad: '', ka: '', sifre: '' }); setYeniAcik(false); yenile();
  }
  async function ata(u: string, k: string, ac: boolean) {
    if (!v) return;
    const { error } = ac ? await sb.from('kafile_rehberleri').insert({ user_id: u, kafile_id: k }) : await sb.from('kafile_rehberleri').delete().eq('user_id', u).eq('kafile_id', k);
    if (error) { bildir(error.message); return; }
    setVeri({ ...v, atama: ac ? [...v.atama, { user_id: u, kafile_id: k }] : v.atama.filter((a) => !(a.user_id === u && a.kafile_id === k)) });
  }
  async function sifreDegis(r: Rol) {
    const sf = sifreler[r.user_id] || '';
    if (sf.length < 8) { bildir('Şifre en az 8 karakter olmalı.'); return; }
    if (await rehberIslem({ islem: 'sifre', user_id: r.user_id, sifre: sf })) { setSon({ ad: r.ad || '', ka: r.kullanici_adi || '', sifre: sf, yeni: false }); setSifreler({ ...sifreler, [r.user_id]: '' }); }
  }
  async function sil(r: Rol) {
    if (!(await onayla('Rehber hesabı silinsin mi?', `${r.ad} artık giriş yapamaz.`))) return;
    if (await rehberIslem({ islem: 'sil', user_id: r.user_id })) yenile();
  }
  const metin = son ? girisMetni(son.ad, son.ka, son.sifre) : '';
  return (
    <Ekran baslik="Rehber hesapları" alt={`${v.roller.length} rehber`} geri={geri}
      sag={v.roller.length && !yeniAcik ? <KucukDugme yazi="➕ Yeni" renk={R.gold} onPress={() => setYeniAcik(true)} /> : undefined}>
      {son ? (
        <Kart etiket={`📲 ${son.ad} – giriş bilgilerini gönderin`} style={{ borderColor: '#25D366', borderWidth: 2 }}>
          <Text style={s.ikinci}>{son.yeni ? 'Hesap açıldı.' : 'Şifre değiştirildi.'} Bu şifre bir daha gösterilmez; şimdi rehbere gönderin.</Text>
          <Text style={{ backgroundColor: '#f6f8f7', borderRadius: 8, padding: 10, fontSize: 14, color: R.yazi }} selectable>{metin}</Text>
          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <KucukDugme yazi="💬 WhatsApp ile gönder" renk="#25D366" onPress={() => Linking.openURL('https://wa.me/?text=' + encodeURIComponent(metin))} />
            <KucukDugme yazi="📋 Kopyala" onPress={async () => { await Clipboard.setStringAsync(metin); bildir('Kopyalandı.'); }} />
            <KucukDugme yazi="Kapat" onPress={() => setSon(null)} />
          </View>
        </Kart>
      ) : null}
      <Text style={s.ikinci}>Rehber, kullanıcı adı ve şifresiyle girer; yalnız atandığı grupların katılımcı ve oda listesini görüp düzeltebilir. Başvuruları, turları, müşteri listesinin geri kalanını göremez.</Text>
      {formAcik ? (
        <Kart etiket="➕ Yeni rehber hesabı">
          <FAlan etiket="Ad soyad" value={f.ad} onChangeText={(x) => setF({ ...f, ad: x })} placeholder="Ali Yılmaz" autoCapitalize="words" />
          <FAlan etiket="Kullanıcı adı (girişte yazacağı)" value={f.ka} onChangeText={(x) => setF({ ...f, ka: x })} placeholder="ali.yilmaz" autoCapitalize="none" />
          <FAlan etiket="Şifre (en az 8 karakter)" value={f.sifre} onChangeText={(x) => setF({ ...f, sifre: x })} autoCapitalize="none" />
          <Dugme yazi="➕ Hesap aç" onPress={olustur} yukleniyor={bekle} />
          {v.roller.length ? <Dugme yazi="Vazgeç" ikincil onPress={() => setYeniAcik(false)} /> : null}
        </Kart>
      ) : null}
      {!v.roller.length ? <Bos yazi="Henüz rehber hesabı yok." /> : v.roller.map((r) => {
        const atanan = v.gruplar.filter((g) => v.atama.some((a) => a.user_id === r.user_id && a.kafile_id === g.id));
        const ac = acik === r.user_id;
        return (
          <Kart key={r.user_id}>
            <Pressable onPress={() => setAcik(ac ? null : r.user_id)}>
              <Text style={{ fontWeight: '800', fontSize: 16, color: R.navy }}>{r.ad}</Text>
              <Text style={s.ikinci}>Kullanıcı adı: <Text style={{ fontWeight: '700' }}>{r.kullanici_adi}</Text></Text>
              <Text style={{ fontSize: 12.5, color: R.soluk }}>{atanan.length ? 'Gruplar: ' + atanan.map((g) => g.ad).join(', ') : 'Atanmış grup yok'} · {ac ? 'kapat' : 'düzenle ›'}</Text>
            </Pressable>
            {ac ? (
              <View style={{ gap: 10, marginTop: 6 }}>
                <Text style={s.etiket}>Görebileceği gruplar</Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                  {v.gruplar.map((g) => { const on = atanan.includes(g); return <KucukDugme key={g.id} yazi={(on ? '✓ ' : '') + g.ad} renk={on ? R.yesil : undefined} onPress={() => ata(r.user_id, g.id, !on)} />; })}
                </View>
                <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                  <TextInput value={sifreler[r.user_id] || ''} onChangeText={(x) => setSifreler({ ...sifreler, [r.user_id]: x })} placeholder="Yeni şifre" placeholderTextColor={R.soluk} autoCapitalize="none"
                    style={{ flex: 1, minHeight: 42, borderWidth: 1.5, borderColor: R.cizgi, borderRadius: 10, paddingHorizontal: 10, backgroundColor: R.beyaz, color: R.yazi }} />
                  <KucukDugme yazi="Şifreyi değiştir" onPress={() => sifreDegis(r)} />
                </View>
                <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                  <KucukDugme yazi="📲 Giriş adresini gönder" renk="#25D366" onPress={() => Linking.openURL('https://wa.me/?text=' + encodeURIComponent(girisMetni(r.ad || '', r.kullanici_adi || '', '')))} />
                  <KucukDugme yazi="Hesabı sil" tehlike onPress={() => sil(r)} />
                </View>
              </View>
            ) : null}
          </Kart>
        );
      })}
    </Ekran>
  );
}
