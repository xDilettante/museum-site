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

## Источники

- [Техническое задание Museum](https://github.com/rolling-scopes-school/tasks/tree/master/tasks/museum)
- [Официальные assets](https://github.com/rolling-scopes-school/stage1-tasks/tree/museum)
- [Forum в Google Fonts](https://fonts.google.com/specimen/Forum)
- [Roboto в Google Fonts](https://fonts.google.com/specimen/Roboto)

Шрифты Forum и Roboto загружены из официального Google Fonts CDN и подключены локально,
чтобы страница не зависела от сети во время запуска и тестов. Уведомления об авторах и
условия SIL Open Font License 1.1 сохранены в
[`src/assets/fonts/LICENSES.md`](src/assets/fonts/LICENSES.md).

Точные Figma-фреймы на момент разработки недоступны, поэтому визуальная сверка выполняется по официальному desktop screenshot из задания.
