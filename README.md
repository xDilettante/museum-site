# Museum

Учебная реализация задания RS School Museum на HTML, CSS и vanilla JavaScript.

## Требования

- Node.js 20.19+ или 22.12+
- npm

## Команды

```bash
npm install
npm run dev
npm run build
npm run preview
npm run validate:html
npm run test:e2e
npm run check
```

`npm run dev` запускает Vite. `npm run check` проверяет HTML, выполняет production build и Playwright smoke tests.
Playwright включает functional, responsive и axe accessibility проверки. Итоговые результаты и
известные ограничения перечислены в [`docs/final-audit.md`](docs/final-audit.md).

## Production

Production URL пока не назначен: у локального репозитория отсутствует `origin`. После подключения
GitHub-репозитория адрес будет определён GitHub Pages автоматически:

- project page: `https://<owner>.github.io/<repository-name>/`;
- репозиторий `<owner>.github.io`: `https://<owner>.github.io/`;
- собственный домен: адрес, настроенный в Settings → Pages.

Точный опубликованный URL отображается в environment `github-pages` и в результате шага
`Deploy to GitHub Pages`.

## Автоматический деплой

Workflow [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) запускается при каждом
push в `main` и вручную через Actions → `Deploy static content to Pages` → `Run workflow`.
Он выполняет `npm ci`, собирает проект командой `npm run build`, загружает только содержимое
`dist` как GitHub Pages artifact и публикует его. Каталог `dist` остаётся в `.gitignore` и в
ветку `main` не коммитится.

Перед первым деплоем в Settings → Pages выберите Source → `GitHub Actions`. Vite автоматически
получает имя репозитория из `GITHUB_REPOSITORY`: для project page используется base
`/<repository-name>/`, для `<owner>.github.io` — `/`. Для собственного домена создайте repository
variable `VITE_BASE_PATH` со значением `/`.

## Источники

- [Техническое задание Museum](https://github.com/rolling-scopes-school/tasks/tree/master/tasks/museum)
- [Официальные assets](https://github.com/rolling-scopes-school/stage1-tasks/tree/museum)
- [Forum в Google Fonts](https://fonts.google.com/specimen/Forum)
- [Roboto в Google Fonts](https://fonts.google.com/specimen/Roboto)

Для интерактивной карты используется [Leaflet 1.9.4](https://leafletjs.com/) с тайлами
OpenStreetMap. Это единственная runtime-зависимость интерфейса; она не требует API-ключа,
имеет лицензию BSD-2-Clause и не содержит транзитивных runtime-зависимостей.

Шрифты Forum и Roboto загружены из официального Google Fonts CDN и подключены локально,
чтобы страница не зависела от сети во время запуска и тестов. Уведомления об авторах и
условия SIL Open Font License 1.1 сохранены в
[`src/assets/fonts/LICENSES.md`](src/assets/fonts/LICENSES.md).

Точные Figma-фреймы на момент разработки недоступны, поэтому визуальная сверка выполняется по официальному desktop screenshot из задания.

## Известные ограничения

- Шесть изображений Visiting остаются явно помеченными временными SVG; ожидаемые официальные
  экспорты перечислены в [`docs/missing-assets.md`](docs/missing-assets.md).
- Карта реализована на Leaflet/OpenStreetMap и функционально соответствует ТЗ, но стиль тайлов
  не является точным экспортом карты из исторического макета.
- Официальный MP4 не содержит предоставленного caption-файла, поэтому текстовый `<track>` не добавлен.
