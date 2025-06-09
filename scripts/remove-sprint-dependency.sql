-- Удаляем внешний ключ на sprint_id
ALTER TABLE tasks DROP CONSTRAINT IF EXISTS tasks_sprint_id_fkey;

-- Делаем sprint_id nullable и убираем обязательность
ALTER TABLE tasks ALTER COLUMN sprint_id DROP NOT NULL;

-- Обновляем все существующие задачи, убираем sprint_id
UPDATE tasks SET sprint_id = NULL;
