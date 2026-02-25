// Ключи для хранения данных в Web Storage
export const STORAGE_KEY = "todo_tasks";
export const FILTER_KEY = "todo_filter";

// Загрузка задач из localStorage
export const loadTasks = () => {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
};

// Сохранение задач в localStorage
export const saveTasks = (tasks) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
};

// Загрузка текущего фильтра из sessionStorage
export const loadFilter = () => sessionStorage.getItem(FILTER_KEY) || "all";

// Сохранение фильтра в sessionStorage
export const saveFilter = (filter) => {
    sessionStorage.setItem(FILTER_KEY, filter);
};