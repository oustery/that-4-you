# That 4 You — для Вики

Нежный одностраничный сайт-признание на React + Vite: интерактивное 3D-сердце на Three.js, плавные переходы на Framer Motion, парящие лепестки, карточки с 3D-наклоном, фотография Вики, scrapbook-коллаж с газетными и книжными вырезками, секция с четырьмя стихотворениями, раскрывающееся письмо, аккордеон, каскад сердец и тёмная тема.

## Запуск локально

Требуется Node.js 22 (можно использовать файл `.nvmrc`):

```bash
npm install
npm run dev
```

Vite запустится на `0.0.0.0`, поэтому сайт также доступен через preview платформы.

Production-проверка:

```bash
npm run build
npm run preview
```

## Тесты

```bash
npm ci
npx playwright install chromium
npm test
```

`npm test` последовательно запускает быстрые Node-тесты данных и ассетов, production-сборку и Playwright-тесты против неё. Браузерные сценарии выполняются в desktop и mobile Chromium: проверяются якоря и тексты, загрузка изображений, сохранение темы, аккордеон, письмо, confetti и reduced-motion, настоящий MP3 (play/pause/seek), адаптивный overflow, WebGL-fallback и Observer-polyfill’ы.

Отдельные команды:

```bash
npm run test:unit       # без браузера
npm run build
npm run test:e2e        # повторно собирает production bundle перед Playwright
npx playwright test --ui
```

## Фотография, обложка и тема

- Фотография Вики находится в `public/images/vika.webp` и показана в отдельном блоке `PhotoStory`.
- Обложка плеера: `public/images/nemereno-cover.webp`.
- Бумажный фотоколлаж с оригинальными газетными и книжными вырезками: `src/components/MemoryCollage.jsx`.
- Кнопка с солнцем/луной в шапке переключает светлую и тёмную темы. Выбор сохраняется в `localStorage` под ключом `vika-theme`; без сохранённого выбора используется системная тема.
- Логика темы находится в `src/hooks/useTheme.js`, а тёмная палитра — в блоке `Dark theme` в `src/styles.css`.

## Производительность и 3D-сердце

- `HeartScene` загружается лениво после первого idle-периода, поэтому Three.js не блокирует первый рендер страницы.
- У сердца объёмный bevel-контур, внутренний контур, specular-блик, жемчужные орбиты, звёздная пыль и мини-сердца. Повторяющиеся детали используют `InstancedMesh` и общие geometry/materials.
- Pixel ratio, сглаживание, материал, количество частиц и частота кадров адаптируются к компактному или маломощному устройству. На слабых устройствах используется более лёгкий Phong-material, адаптивный pixel ratio и ограничение до 30 FPS; анимации при этом остаются включёнными.
- WebGL-кадры останавливаются вне viewport и в скрытой вкладке, а после возвращения продолжаются без скачка по времени. При `prefers-reduced-motion` сцена рисуется статично.
- Конфетти анимируется через CSS `transform`/`opacity`; статические блоки мемоизированы, вращающееся имя изолировано от остального приложения, а обновления времени аудио ограничены.
- Offscreen-секции используют `content-visibility: auto` на desktop с fine pointer; на touch-устройствах отключены, чтобы избежать проблем WebKit с якорями и рендером. У непрерывно движущихся карточек и плеера убраны дорогие `backdrop-filter`.
- При потере WebGL-контекста декоративное сердце переключается на SVG-fallback. Если старые WebKit не предоставляют `IntersectionObserver`/`ResizeObserver`, `src/main.jsx` условно загружает polyfill’ы до рендера; современные браузеры эти chunks не запрашивают.

## Стихи и совместимость с iOS

- Четыре полных текста находятся в `src/data/poems.js`; компонент `src/components/Poems.jsx` сохраняет языки, строфы и переносы строк. Якоря `#poem-1`–`#poem-4` доступны из навигации внутри секции, включая мобильные экраны.
- В `index.html` включён `viewport-fit=cover`; fixed-плеер и контент учитывают `env(safe-area-inset-*)`.
- Для WebKit добавлены `-webkit-backdrop-filter`, `-webkit-clip-path`, `-webkit-appearance` и 3D-префиксы, fallback для `100svh`/`overflow: clip`, а также увеличенные touch-зоны и видимый thumb у range. В `vite.config.js` задан CSS target `safari14`/`ios14`, чтобы нужные fallback’и сохранялись после production-минификации.
- Автоматическое разблокирование аудио использует доверенный `click`; явные play/pause и seek остаются доступны. `prefers-reduced-motion` сохранён.

## Музыка

Плеер настроен на трек **«Лампабикт — Немерено»**. Файл находится в `public/audio/nemereno.mp3`; обложка — `public/images/nemereno-cover.webp`. При замене записи убедись, что у тебя есть права на её размещение, и сохрани MP3 по тому же пути.

Браузеры запрещают звуковую автозагрузку без действия посетителя. Поэтому песня начинается после первого нажатия на странице; её также можно включить, поставить на паузу и перемотать в плеере. На маленьких экранах плеер по умолчанию свёрнут в круглую кнопку.

## Деплой на Vercel

Конфигурация уже находится в `vercel.json`:

- framework: Vite;
- build command: `npm run build`;
- output directory: `dist`;
- immutable-кэширование для собранных assets;
- отдельная политика кэша для audio.

### Через dashboard

1. Загрузи проект в GitHub.
2. В Vercel выбери **Add New → Project** и импортируй репозиторий.
3. Vercel должен автоматически определить Vite. Если нет, укажи:
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
   - **Install Command:** `npm install`
4. Нажми **Deploy**. MP3 и изображения уже находятся в `public/` и попадут в сборку.

### Через CLI

```bash
npm install
npx vercel login
npx vercel deploy --prod
```

Для временного preview без авторизации:

```bash
npx vercel deploy --temporary
```

Vercel выдаст ссылку и инструкцию, как привязать временный проект к своему аккаунту.

## Где менять текст

- Имена, обращения и карточки: массив `NAMES` в `src/App.jsx`.
- Вращающиеся обращения в hero: `PET_NAMES`.
- Причины в аккордеоне: `REASONS`.
- Текст письма: секция `letter-section` в `src/App.jsx`.
- Текст рядом с фотографией: `src/components/PhotoStory.jsx`.
- Стихотворения: `src/data/poems.js` (менять только с сохранением исходных переносов и орфографии).
- Финальные фразы: `LOVE_NOTES`.
- Цвета и адаптивные стили: `src/styles.css`.
- 3D-сердце, свет, орбиты и частицы: `src/components/HeartScene.jsx`.

Сайт учитывает `prefers-reduced-motion`: при системном уменьшении движения отключаются декоративные анимации, а 3D-сцена переходит в статичный режим.
