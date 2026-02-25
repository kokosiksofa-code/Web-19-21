// Приватный массив для хранения задач
let tasks = [];

// Инициализация массива задач
export const initializeTasks = (initialTasks) => {
    tasks = [...initialTasks];
};

// Получение всех задач
export const getTasks = () => tasks;

// Добавление новой задачи
export const addTask = (text, priority = "medium") => {
    const task = {
        id: Date.now().toString(), // Генерация уникального ID на основе времени
        text: text.trim(),
        completed: false,
        priority: priority,
        createdAt: new Date().toISOString(), // Дата в формате ISO
    };
    tasks.push(task);
    return task;
};

// Обновление приоритета задачи
export const updatePriority = (id, newPriority) => {
    const task = tasks.find(t => t.id === id);
    if (task) task.priority = newPriority;
};

// Переключение статуса выполнения задачи
export const toggleTask = (id) => {
    const task = tasks.find((t) => t.id === id);
    if (task) task.completed = !task.completed;
};

// Удаление задачи по ID
export const deleteTask = (id) => {
    tasks = tasks.filter((t) => t.id !== id);
};

// Очистка выполненных задач
export const clearCompleted = () => {
    tasks = tasks.filter((t) => !t.completed);
};

// Получение отфильтрованных задач
export const getFilteredTasks = (filter) => {
    if (filter === "active") return tasks.filter((t) => !t.completed);
    if (filter === "completed") return tasks.filter((t) => t.completed);
    return tasks;
};