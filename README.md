# İsmail Coşar Turizm – mobil uygulama

Expo (React Native) ile yazılmış Android ve iPhone uygulaması. Web'deki misafir uygulamasıyla (ismailcosarturizm.com.tr/kafile) aynı Supabase verisini kullanır; web uygulamasının veritabanı sözleşmesine dokunmaz (yalnız ekleme yapılır).

## Bölümler
- **Misafir** (`src/app/(misafir)`): Bugün / program, Odam ve biletlerim (QR), Duyurular, Namaz vakitleri + yerel hatırlatmalar, Acil.
- **Yönetici** (`src/app/yonetici`): admin panelinin mobil karşılığı – hazırlanıyor.

## Geliştirme
```bash
npm install
npx expo start          # telefondaki Expo Go ile QR okutarak açılır
npx tsc --noEmit        # tip kontrolü
```

## Derleme (Android)
```bash
npx eas-cli@latest build -p android --profile production
```
Paket adı: `com.ismailcosarturizm.app`. İmza anahtarı ve şifresi repoya konmaz.
