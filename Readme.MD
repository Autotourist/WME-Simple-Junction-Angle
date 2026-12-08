# WME Simple Junction Angle

[![Install from Greasy Fork](https://img.shields.io/badge/Install-Greasy%20Fork-670000?style=for-the-badge&logo=greasyfork&logoColor=white)](https://greasyfork.org/en/scripts/609356-wme-simple-junction-angle)

| Angles at a roundabout relative to the entry | Angles at standard intersections |
| :---: | :---: |
| <a href="https://raw.githubusercontent.com/Autotourist/WME-Simple-Junction-Angle/552579a12572b2db9fe5d5ba4762fd44fa9fc44d/Screenshot%202026-12-08%20094152.png"><img src="https://raw.githubusercontent.com/Autotourist/WME-Simple-Junction-Angle/552579a12572b2db9fe5d5ba4762fd44fa9fc44d/Screenshot%202026-12-08%20094152.png" width="100%"></a> | <a href="https://raw.githubusercontent.com/Autotourist/WME-Simple-Junction-Angle/552579a12572b2db9fe5d5ba4762fd44fa9fc44d/Screenshot%202026-12-08%20094122.png"><img src="https://raw.githubusercontent.com/Autotourist/WME-Simple-Junction-Angle/552579a12572b2db9fe5d5ba4762fd44fa9fc44d/Screenshot%202026-12-08%20094122.png" width="100%"></a> |

**Language / Язык:** [English](#english) | [Русский](#русский)

---

## 🇬🇧 English

**WME Simple Junction Angle** is a lightweight userscript for **Waze Map Editor (WME)** that visually displays junction angles, turn arrows, and expected Waze routing instructions directly on the map when you select a road segment.

It helps editors quickly check how Waze will announce turns at regular intersections and roundabouts, spot unexpected voice prompts, and verify manual turn instruction overrides.

### Key Features

* **Zero Setup:** Works automatically as soon as you select a single road segment — no extra sidebars or menus to configure.
* **Regular Junctions:** Displays the inner angle (in degrees), turn arrow, and predicted Waze instruction for every permitted exit from the selected segment.
* **Roundabout Support:** Automatically detects roundabouts, draws dashed axis lines through the center, calculates exit angles, and shows whether Waze will announce a directional turn (*Right*, *Continue*, *Left*, *U-turn*) or a numbered exit (*1st exit*, *2nd exit*, etc.).
* **Same-Street Logic:** Accounts for Waze's default straight tolerance (`45.5°`) when continuing onto a segment with the same primary street name.
* **Instruction Override Detection:** Clearly highlights turns that have a manual instruction override set in WME.
* **Smart Marker Placement:** Automatically adjusts label distance based on map zoom level and prevents markers from overlapping.
* **Live Updates:** Immediately refreshes angles and instructions when you edit geometry, change turns, undo/redo, or zoom the map.

### Color Guide

Markers on the map are color-coded so you can read an intersection at a glance:

| Marker Style | Meaning |
| --- | --- |
| ⚪ **White** (dark gray border) | Standard turn onto a street with a **different name** |
| 🔵 **Light Blue** (blue border) | Turn onto a segment with the **same primary street name** |
| 🟠 **Orange** (red border) | Turn with a **manual instruction override** |
| 🟣 **Light Purple** (purple border + dashed lines) | **Roundabout** exit and center axis lines |

### How to Install

1. Install a userscript manager extension in your browser:
   * **Chrome / Edge / Brave:** [Tampermonkey](https://www.tampermonkey.net/) or [Violentmonkey](https://violentmonkey.github.io/)
   * **Firefox:** [Tampermonkey](https://addons.mozilla.org/firefox/addon/tampermonkey/) or [Violentmonkey](https://violentmonkey.github.io/)
2. Click the button below to open the script page on Greasy Fork and click **Install this script**:

   [![Install from Greasy Fork](https://img.shields.io/badge/Install-Greasy%20Fork-670000?style=for-the-badge&logo=greasyfork&logoColor=white)](https://greasyfork.org/en/scripts/609356-wme-simple-junction-angle)

   Direct link: [https://greasyfork.org/en/scripts/609356-wme-simple-junction-angle](https://greasyfork.org/en/scripts/609356-wme-simple-junction-angle)

3. Confirm the installation in your extension and open or refresh **Waze Map Editor**.

### How to Use

1. Open **Waze Map Editor**.
2. Click on **any single road segment**.
3. Markers with arrows, angles, and routing instructions will immediately appear at every permitted exit at both ends of the segment (according to allowed driving directions and turn permissions).
4. Adjust road geometry or turn overrides as needed — the markers will update automatically in real time.

---

## 🇷🇺 Русский

**WME Simple Junction Angle** — это лёгкий пользовательский скрипт для **Waze Map Editor (WME)**, который показывает углы перекрёстков, стрелки направлений и ожидаемые голосовые подсказки Waze прямо на карте при выборе сегмента дороги.

Скрипт помогает редакторам быстро проверять, как Waze будет озвучивать повороты на обычных перекрёстках и кругах, находить нелогичные подсказки и контролировать вручную заданные инструкции (override).

### Основные возможности

* **Без лишних настроек:** работает автоматически сразу после выбора одного сегмента — никаких дополнительных вкладок и сложных меню.
* **Обычные перекрёстки:** показывает внутренний угол (в градусах), стрелку и ожидаемую подсказку Waze для каждого разрешённого выезда с выбранного сегмента.
* **Поддержка круговых перекрёстков:** автоматически определяет круги, рисует пунктирные оси через центр, вычисляет углы съездов и показывает, озвучит ли Waze направление (*Right*, *Continue*, *Left*, *U-turn*) или номер съезда (*1st exit*, *2nd exit* и т. д.).
* **Учёт названия улицы:** применяет стандартный допуск Waze для движения прямо (`45.5°`), если выезд идёт на сегмент с тем же основным названием улицы.
* **Отображение ручных инструкций (Override):** выделяет повороты, для которых в WME задана принудительная инструкция.
* **Умное расположение маркеров:** автоматически подстраивает расстояние до подписей под текущий масштаб карты и не даёт маркерам перекрывать друг друга.
* **Обновление в реальном времени:** углы и подсказки мгновенно пересчитываются при правке геометрии, изменении разрешений поворота, отмене действий (Undo/Redo) и масштабировании карты.

### Расшифровка цветов

Маркеры на карте окрашены по типу поворота, чтобы ситуацию на перекрёстке было видно с первого взгляда:

| Цвет маркера | Значение |
| --- | --- |
| ⚪ **Белый** (тёмно-серая рамка) | Обычный поворот на улицу с **другим названием** |
| 🔵 **Голубой** (синяя рамка) | Поворот на сегмент с **тем же основным названием улицы** |
| 🟠 **Оранжевый** (красная рамка) | Поворот с **ручной инструкцией (Instruction Override)** |
| 🟣 **Сиреневый** (фиолетовая рамка + пунктир) | Съезд с **кругового перекрёстка** и его оси |

### Как установить

1. Установите в браузер расширение для запуска пользовательских скриптов:
   * **Chrome / Edge / Яндекс.Браузер / Brave:** [Tampermonkey](https://www.tampermonkey.net/) или [Violentmonkey](https://violentmonkey.github.io/)
   * **Firefox:** [Tampermonkey](https://addons.mozilla.org/firefox/addon/tampermonkey/) или [Violentmonkey](https://violentmonkey.github.io/)
2. Нажмите на кнопку ниже, чтобы перейти на страницу скрипта на Greasy Fork, и нажмите **Установить этот скрипт**:

   [![Установить с Greasy Fork](https://img.shields.io/badge/%D0%A3%D1%81%D1%82%D0%B0%D0%BD%D0%BE%D0%B2%D0%B8%D1%82%D1%8C-Greasy%20Fork-670000?style=for-the-badge&logo=greasyfork&logoColor=white)](https://greasyfork.org/ru/scripts/609356-wme-simple-junction-angle)

   Прямая ссылка: [https://greasyfork.org/ru/scripts/609356-wme-simple-junction-angle](https://greasyfork.org/ru/scripts/609356-wme-simple-junction-angle)

3. Подтвердите установку в расширении и откройте или обновите **Waze Map Editor**.

### Как пользоваться

1. Откройте **Waze Map Editor**.
2. Кликните по **любому одному сегменту дороги**.
3. На карте сразу появятся маркеры со стрелками, углами и подсказками для всех разрешённых поворотов с обоих концов сегмента (с учётом одностороннего движения и запретов поворота).
4. При изменении геометрии дороги или ручных инструкций маркеры обновляются автоматически.

---

### License / Лицензия

GPL-3.0-or-later © Autotourist
