# Robo Rails

Оригинальный 3D endless runner на Three.js: робот убегает от дрона-охранника по трём путям, уворачивается от поездов и барьеров, собирает монеты и бонусы. Собирается в веб-версию и в Android APK (Capacitor) через GitHub Actions.

An original 3D endless runner built with Three.js. Ships as a web build and as an Android APK (Capacitor), both produced by GitHub Actions.

## Скачать / Download

- **APK**: вкладка [Releases](../../releases/latest) — файл `RoboRails-*.apk`.
- **Web**: архив `robo-rails-web-*.zip` там же (или ветка `gh-pages`).

## Управление / Controls

| Действие | Телефон | Клавиатура |
|---|---|---|
| Сменить путь | свайп влево / вправо | ← → или A D |
| Прыжок | свайп вверх | ↑, W, пробел |
| Перекат / быстрое падение | свайп вниз | ↓, S |
| Пауза | кнопка / «назад» | Esc, P |

## Что есть в игре

- 3 пути, стоящие и встречные поезда, рампы на крыши, низкие и высокие барьеры
- Бонусы: магнит, x2 очки, щит, прыгучие ботинки, ракета
- Магазин: скины робота и улучшения длительности бонусов
- Три зоны (город, парк, тоннель), изогнутый мир, тени, частицы
- Процедурная музыка и звуки (WebAudio), сохранение прогресса
- Продолжение забега за монеты, рекорд, настройки графики

## Сборка локально / Local build

```bash
npm install
npm run dev      # dev server
npm run build    # production build -> dist/
```

Android (нужны JDK 21 и Android SDK):

```bash
npm run build
npx cap add android
node scripts/patch-android.mjs
npx cap sync android
cd android && ./gradlew assembleDebug
```

Отладка: `?debug=1` показывает служебную панель, `?bot=1` включает автопилот.

## Credits

- Код и все процедурные ассеты (поезда, окружение, текстуры, звук) — этот репозиторий, MIT.
- Модель робота: *RobotExpressive* — Tomás Laulhé (Quaternius), правки Don McCurdy, лицензия **CC0 1.0**. Скачивается при сборке из репозитория three.js.
- [three.js](https://threejs.org) (MIT), [Capacitor](https://capacitorjs.com) (MIT), [Vite](https://vitejs.dev) (MIT).
