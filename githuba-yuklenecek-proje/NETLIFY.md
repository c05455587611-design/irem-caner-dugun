# Netlify yayına alma

Bu klasör Netlify için hazırlandı. Site açıldığında doğrudan düğün albümü gelir.

## Önerilen yayınlama yolu

Netlify hesabınızda projeyi GitHub/GitLab üzerinden bağlayın ve bu klasörü deploy edin.

- Build command: boş bırakılabilir
- Publish directory: `.`
- Functions directory: `netlify/functions`

Netlify deploy sırasında `package.json` içindeki `@netlify/blobs` paketini kurar. Fotoğraf ve videolar Netlify Blobs alanında saklanır.

## API uçları

- `/api/upload`: fotoğraf/video yükleme
- `/api/gallery`: galeri listesini okuma
- `/api/media`: yüklenen medyayı görüntüleme

## Not

Sadece statik "drag and drop" yükleme yapılırsa fonksiyon bağımlılıkları kurulmayabilir. Yükleme ve galeri özelliğinin çalışması için Git bağlantılı deploy veya Netlify CLI deploy tercih edin.
