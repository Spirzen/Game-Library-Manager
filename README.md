# Game Library Manager

Веб-приложение для учёта личной коллекции видеоигр: добавление, редактирование, поиск и удаление записей с удобным интерфейсом в тёмной «игровой» теме.

![.NET](https://img.shields.io/badge/.NET-8.0-512BD4?style=flat-square&logo=dotnet)
![ASP.NET Core](https://img.shields.io/badge/ASP.NET%20Core-Razor%20Pages-512BD4?style=flat-square)
![EF Core](https://img.shields.io/badge/EF%20Core-9.0-512BD4?style=flat-square)
![SQLite](https://img.shields.io/badge/SQLite-DB-003B57?style=flat-square&logo=sqlite)
![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)

## Возможности

- **CRUD** — полный цикл работы с играми (создание, чтение, обновление, удаление)
- **Карточный каталог** — библиотека отображается в виде карточек с жанровыми бейджами
- **Поиск и фильтры** — поиск по названию, жанру, разработчику и платформе; фильтр по жанру
- **Статистика** — счётчики общего числа игр, жанров и текущей выборки
- **Валидация форм** — проверка обязательных полей и диапазона года (1970–2100)
- **Демо-данные** — при первом запуске в пустую базу загружаются 5 примеров игр
- **Уведомления** — toast-сообщения после добавления, редактирования и удаления

## Стек технологий

| Слой | Технология |
|------|------------|
| Backend | ASP.NET Core 8, Razor Pages |
| ORM | Entity Framework Core 9 |
| База данных | SQLite (`GameLibrary.db`) |
| Frontend | Bootstrap 5, кастомный CSS, JavaScript |
| Шрифты | [Orbitron](https://fonts.google.com/specimen/Orbitron), [DM Sans](https://fonts.google.com/specimen/DM+Sans) |

## Требования

- [.NET 8 SDK](https://dotnet.microsoft.com/download/dotnet/8.0)
- Любой современный браузер

## Быстрый старт

```bash
# Клонировать репозиторий и перейти в папку проекта
cd "Game Library Manager"

# Восстановить зависимости и запустить
dotnet restore
dotnet run
```

После запуска откройте в браузере адрес из консоли (по умолчанию):

- HTTP: `http://localhost:5285`
- HTTPS: `https://localhost:7078`

При старте приложение автоматически применяет миграции EF Core и создаёт файл базы данных `GameLibrary.db`, если его ещё нет.

### Сборка

```bash
dotnet build
```

### Миграции (при изменении модели)

```bash
dotnet ef migrations add <ИмяМиграции>
dotnet ef database update
```

> Команды `dotnet ef` требуют установленного инструмента:  
> `dotnet tool install --global dotnet-ef`

## Структура проекта

```
Game Library Manager/
??? Data/                    # Сущности и DbContext
?   ??? Game.cs
?   ??? ApplicationDbContext.cs
??? Models/                  # ViewModel для UI
?   ??? GameViewModel.cs
??? Services/                # Бизнес-логика
?   ??? GameService.cs
??? Pages/                   # Razor Pages
?   ??? Index.cshtml         # Список и поиск
?   ??? AddEdit.cshtml       # Добавление / редактирование
?   ??? Shared/_Layout.cshtml
??? Migrations/              # Миграции EF Core
??? wwwroot/
?   ??? css/site.css         # Тёмная тема и стили карточек
?   ??? js/site.js           # Подтверждение удаления, toast
??? Program.cs               # Точка входа, DI, seed-данные
```

## Модель данных

| Поле | Тип | Описание |
|------|-----|----------|
| `Id` | `int` | Первичный ключ (автоинкремент) |
| `Name` | `string` | Название игры (до 100 символов) |
| `Genre` | `string` | Жанр (до 50 символов) |
| `Year` | `int` | Год выпуска |
| `Developer` | `string` | Разработчик (до 100 символов) |
| `Platform` | `string` | Платформа (до 50 символов) |

## Скриншоты

> Добавьте сюда изображения главной страницы и формы редактирования для портфолио, например:  
> `docs/screenshots/library.png`, `docs/screenshots/form.png`

## Лицензия

Проект распространяется под лицензией [MIT](LICENSE.txt).  
Copyright © 2025 Timur Tagirov
