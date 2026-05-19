# AR Test Build

Минимальный WebAR-прототип для проверки сценария на iPhone и Android:

1. QR открывает сайт.
2. Сайт запрашивает камеру.
3. Камера ищет image target.
4. Поверх target-карты появляется 3D-контент.

## Публичная версия

Production URL:

```text
https://sudarikovandrey.github.io/ar-test-webar/
```

Marker/QR page:

```text
https://sudarikovandrey.github.io/ar-test-webar/marker.html
```

## Команды

```bash
npm install
npm run dev
npm run build
```

Для теста с телефона нужен HTTPS. Самый быстрый путь через временный SSH tunnel:

```bash
ssh -R 80:localhost:5180 nokey@localhost.run
npm run qr -- --url https://your-tunnel-url.lhr.life/
```

В выводе tunnel будет URL вида `https://xxxxx.lhr.life`. Подставьте его в команду `npm run qr -- --url .../`, затем откройте `https://xxxxx.lhr.life/marker.html`, распечатайте или покажите страницу на другом экране, отсканируйте QR телефоном и наведите камеру приложения на image target.

## Файлы

- `index.html` - WebAR-приложение.
- `marker.html` - QR и target-карта для теста.
- `public/assets/targets/card.mind` - подготовленный MindAR target.
- `public/assets/targets/card.png` - картинка, которую нужно держать в кадре.
- `scripts/make-qr.mjs` - генератор QR под фактический HTTPS URL.

## Почему MindAR для первого билда

MindAR работает через обычный Camera API и WebGL, поэтому подходит для быстрых проверок в iPhone Safari и Android Chrome. 8th Wall можно подключать следующим шагом, если подтвердим, что нужен именно surface/world tracking на обеих платформах.
