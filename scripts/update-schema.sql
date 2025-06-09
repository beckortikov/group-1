-- Удаляем колонку category из таблицы tasks, если она существует
ALTER TABLE tasks DROP COLUMN IF EXISTS category;

-- Обновляем приоритеты задач
UPDATE tasks SET priority = 'medium' WHERE priority = 'low';
UPDATE tasks SET priority = 'urgent' WHERE priority = 'critical';
