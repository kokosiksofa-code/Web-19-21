// Импорты модулей
import { loadTasks, saveTasks, loadFilter, saveFilter } from "./storage.js";
import {
    initializeTasks,
    getTasks,
    addTask,
    toggleTask,
    deleteTask,
    clearCompleted,
    getFilteredTasks,
    updatePriority
} from "./tasks.js";
import {
    fetchSampleTasks,
    createTaskOnServer,
    updateTaskOnServer,
    deleteTaskOnServer,
} from "./api.js";
// Глобальные переменные
// Загружаем сохраненный фильтр из sessionStorage
let currentFilter = loadFilter();
// Получение DOM-элементов
const taskForm = document.getElementById("taskForm");
const taskInput = document.getElementById("taskInput");
const taskList = document.getElementById("taskList");
const filtersContainer = document.getElementById("filters");
const stats = document.getElementById("stats");
const loadSamplesBtn = document.getElementById("loadSamples");
const clearCompletedBtn = document.getElementById("clearCompleted");
const prioritySelect = document.getElementById("prioritySelect");
// Цвета для разных приоритетов задач
const priorityColors = {
    high: "bg-red-600",
    medium: "bg-amber-500",
    low: "bg-emerald-600"
};
// Инициализация приложения
// Загружаем сохраненные задачи из localStorage и инициализируем состояние
initializeTasks(loadTasks());
// Обновляем активную кнопку фильтра
document.querySelectorAll(".filter-btn").forEach((btn) => {
    if (btn.dataset.filter === currentFilter) {
        btn.classList.add("active");
    } else {
        btn.classList.remove("active");
    }
});
// Отрисовываем задачи
renderTasks();
// Обработчики событий
// Обработчик изменения статуса задачи (чекбокс)
// Используем делегирование событий - один обработчик на весь список
taskList.addEventListener("change", (e) => {
    // Проверяем, что кликнули именно по чекбоксу
    if (e.target.type !== "checkbox") return;
    
    // Находим родительский элемент задачи
    const li = e.target.closest("li");
    if (!li) return;
    
    // Получаем ID задачи из data-атрибута
    const id = li.dataset.id;

    // Переключаем статус задачи локально
    toggleTask(id);
    
    // Получаем обновленную задачу
    const task = getTasks().find((t) => t.id === id);
    
    // Если задача с сервера (имеет префикс server-), обновляем её на сервере
    if (task && id.startsWith("server-")) {
        const serverId = id.replace("server-", "");
        updateTaskOnServer(serverId, task.completed).catch(() => {});
    }
    // Сохраняем изменения и перерисовываем
    saveAndRender();
});
// Обработчик лика по кнопке удаления
// Используем делегирование событий
taskList.addEventListener("click", (e) => {
    // Проверяем, что кликнули по кнопке удаления или её иконке
    const deleteBtn = e.target.closest(".delete-btn");
    if (!deleteBtn) return;
    
    // Находим родительский элемент задачи
    const li = e.target.closest("li");
    if (!li) return;
    
    // Получаем ID задачи
    const id = li.dataset.id;

    // Удаляем задачу локально
    deleteTask(id);
    
    // Если задача с сервера, удаляем её с сервера
    if (id.startsWith("server-")) {
        const serverId = id.replace("server-", "");
        deleteTaskOnServer(serverId).catch(() => {});
    }
    // Сохраняем изменения и перерисовываем
    saveAndRender();
});
// Обработчик отправки формы добавления задачи
taskForm.addEventListener("submit", async (e) => {
    e.preventDefault(); // Отменяем стандартную отправку формы
    
    const text = taskInput.value.trim();
    if (!text) return;

    const priority = prioritySelect.value;

    // Добавляем задачу локально
    addTask(text, priority);

    // Пытаемся сохранить на сервере
    try {
        await createTaskOnServer(text);
    } catch (err) {
        console.warn("Не удалось сохранить на сервере", err);
    }
    // Очищаем форму
    taskInput.value = "";
    prioritySelect.value = "medium";

    saveAndRender();
});
// Обработчик клика по фильтрам
filtersContainer.addEventListener("click", (e) => {
    const filterBtn = e.target.closest("[data-filter]");
    if (!filterBtn) return;
    
    currentFilter =
filterBtn.dataset.filter;
    saveFilter(currentFilter); // Сохраняем фильтр в sessionStorage

    // Обновляем активное состояние кнопок
    document.querySelectorAll(".filter-btn").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.filter === currentFilter);
    });

    renderTasks(); // Перерисовываем задачи с новым фильтром
});
// Обработчик загрузки примеров задач с сервера
loadSamplesBtn.addEventListener("click", async () => {
    // Блокируем кнопку и показываем спиннер
    loadSamplesBtn.disabled = true;
    loadSamplesBtn.innerHTML = `<i class="fas fa-spinner fa-spin"></i> Загрузка...`;

    try {
        const data = await fetchSampleTasks();

        const currentTasks = getTasks();
        // Создаем Set существующих текстов задач для проверки дубликатов
        const existingTexts = new Set(
            currentTasks.map((t) => t.text.toLowerCase().trim())
        );

        let addedCount = 0;

        // Обрабатываем каждую задачу с сервера
        data.forEach((item) => {
            const norm = item.title.toLowerCase().trim();
            if (!existingTexts.has(norm)) {
                // Добавляем задачу с приоритетом medium
                const task = addTask(item.title, "medium");
                task.completed = item.completed;
                task.id = `server-${item.id}`; // Сохраняем серверный ID с префиксом
                existingTexts.add(norm);
                addedCount++;
            }
        });

        if (addedCount === 0) {
            alert("Все задачи уже загружены – дубликаты пропущены");
        } else {
            alert(`Добавлено ${addedCount} новых задач`);
        }

        saveAndRender();
    } catch (err) {
        alert("Ошибка загрузки: " + err.message);
    } finally {
        // Разблокируем кнопку и возвращаем исходный текст
        loadSamplesBtn.disabled = false;
        loadSamplesBtn.innerHTML = `<i class="fas fa-cloud-download-alt"></i> Загрузить примеры`;
    }
});

// Обработчик очистки выполненных задач
clearCompletedBtn.addEventListener("click", () => {
    if (confirm("Очистить выполненные задачи?")) {
        clearCompleted();
        saveAndRender();
    }
});

// Вспомогательные функции

// Сохраняет задачи в localStorage и перерисовывает список
function saveAndRender() {
    saveTasks(getTasks());
    renderTasks();
}

// Отрисовывает список задач в соответствии с текущим фильтром
function renderTasks() {
    // Получаем отфильтрованные задачи
    const filteredTasks = getFilteredTasks(currentFilter);
    
    // Очищаем контейнер
    taskList.innerHTML = "";

    // Отрисовываем каждую задачу
    filteredTasks.forEach((task) => {
        const li = document.createElement("li");
        li.dataset.id = task.id;
        li.className = `group flex rounded-2xl overflow-hidden bg-zinc-800 hover:bg-zinc-700/70 border border-zinc-700/50 transition-all`;

        const priorityClass = priorityColors[task.priority] || "bg-zinc-600";

        li.innerHTML = `
            <div class="w-2 flex-shrink-0 ${priorityClass}"></div>
            <div class="flex-1 flex items-center gap-4 px-5 py-5">
                <input type="checkbox" class="w-5 h-5 accent-emerald-500 cursor-pointer" ${task.completed ? "checked" : ""}>
                <span class="task-text text-lg ${task.completed ? "task-completed" : ""}">
                    ${task.text}
                </span>
            </div>
            <button class="delete-btn text-red-400 hover:text-red-500 px-5 opacity-0 group-hover:opacity-100 transition pointer-events-auto">
                <i class="fas fa-trash text-xl"></i>
            </button>
        `;

        // Добавляем обработчик двойного клика для изменения приоритета
        li.addEventListener("dblclick", (e) => {
            // Не реагируем на двойной клик по чекбоксу или кнопке удаления
            if (e.target.closest("input[type=checkbox]") || e.target.closest(".delete-btn")) {
                return;
            }
            startPriorityEdit(task, li);
        });

        taskList.appendChild(li);
    });

    // Обновляем статистику
    updateStats();
}

// Обновляет статистику задач
function updateStats() {
    const all = getTasks();
    const done = all.filter((t) => t.completed).length;
    stats.textContent = `${all.length} задач • ${done} выполнено`;
}

// Редактирование приоритета задачи по двойному клику
function startPriorityEdit(task, li) {
    // Находим контейнер с текстом задачи
    const taskText = li.querySelector(".task-text");
    
    // Создаем выпадающий список для выбора приоритета
    const select = document.createElement("select");
    select.className = "ml-3 bg-zinc-800 border border-zinc-600 rounded px-3 py-1.5 text-base text-zinc-100 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/30 min-w-[110px] shadow-sm";

    // Заполняем список опциями приоритетов
    ["low", "medium", "high"].forEach((p) => {
        const opt = document.createElement("option");
        opt.value = p;
        opt.textContent = p === "low" ? "Низкий" : p === "medium" ? "Средний" : "Высокий";
        if (p === task.priority) opt.selected = true;
        select.appendChild(opt);
    });

    // Вставляем select после текста задачи
    taskText.insertAdjacentElement("afterend", select);
    select.focus();

    // Функция сохранения нового приоритета
    const savePriority = () => {
        const newPriority = select.value;
        if (newPriority !== task.priority) {
            task.priority = newPriority;
            saveAndRender(); // Перерисовываем с новым приоритетом
        }
        select.remove();
    };

    // Обработчики событий для select
    select.addEventListener("change", savePriority);
    select.addEventListener("blur", savePriority);
    select.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
            e.preventDefault();
            savePriority();
        }
        if (e.key === "Escape") {
            select.remove(); // Отменяем редактирование
        }
    });
}