(() => {
  'use strict';

  const STORAGE_KEY = 'todo-list.v1';
  const FILTERS = ['all', 'active', 'completed'];

  const $ = (selector) => document.querySelector(selector);

  const form = $('#todo-form');
  const input = $('#todo-input');
  const list = $('#todo-list');
  const emptyState = $('#empty-state');
  const summary = $('#summary');
  const clearCompletedBtn = $('#clear-completed');
  const filterButtons = Array.from(document.querySelectorAll('.filters__btn'));
  const counters = {
    all: $('#count-all'),
    active: $('#count-active'),
    completed: $('#count-completed'),
  };

  let todos = load();
  let filter = 'all';

  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((t) => t && typeof t.text === 'string')
        .map((t) => ({
          id: String(t.id || uid()),
          text: t.text,
          completed: Boolean(t.completed),
          createdAt: Number(t.createdAt) || Date.now(),
        }));
    } catch {
      return [];
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
    } catch {
      // 隐私模式或存储已满时静默忽略，页面仍可正常使用
    }
  }

  function visibleTodos() {
    if (filter === 'active') return todos.filter((t) => !t.completed);
    if (filter === 'completed') return todos.filter((t) => t.completed);
    return todos;
  }

  function updateSummary() {
    const total = todos.length;
    const active = todos.filter((t) => !t.completed).length;
    const done = total - active;

    counters.all.textContent = total;
    counters.active.textContent = active;
    counters.completed.textContent = done;

    summary.textContent = total === 0
      ? '今天还没有任务'
      : `共 ${total} 项，已完成 ${done} 项，还剩 ${active} 项`;

    clearCompletedBtn.disabled = done === 0;
    clearCompletedBtn.style.visibility = done === 0 ? 'hidden' : 'visible';
  }

  function createItem(todo) {
    const li = document.createElement('li');
    li.className = 'todo' + (todo.completed ? ' is-completed' : '');
    li.dataset.id = todo.id;

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'todo__check';
    checkbox.checked = todo.completed;
    checkbox.setAttribute('aria-label', `标记「${todo.text}」为${todo.completed ? '未完成' : '已完成'}`);
    checkbox.addEventListener('change', () => toggleTodo(todo.id));

    const text = document.createElement('span');
    text.className = 'todo__text';
    text.textContent = todo.text;
    text.title = '双击可编辑';
    text.addEventListener('dblclick', () => startEdit(li, text, todo));

    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'todo__delete';
    del.textContent = '×';
    del.setAttribute('aria-label', `删除「${todo.text}」`);
    del.addEventListener('click', () => removeTodo(todo.id));

    li.append(checkbox, text, del);
    return li;
  }

  function startEdit(li, textEl, todo) {
    const original = todo.text;
    const editor = document.createElement('input');
    editor.type = 'text';
    editor.className = 'todo__text';
    editor.value = original;
    editor.maxLength = 120;
    editor.style.border = '1px solid var(--primary)';
    editor.style.borderRadius = '8px';
    editor.style.padding = '2px 8px';
    editor.style.background = 'transparent';
    editor.style.color = 'inherit';

    let finished = false;
    const finish = (commit) => {
      if (finished) return;
      finished = true;
      const next = editor.value.trim();
      if (commit && next && next !== original) {
        todo.text = next;
        save();
      }
      render();
    };

    editor.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') finish(true);
      if (event.key === 'Escape') finish(false);
    });
    editor.addEventListener('blur', () => finish(true));

    li.replaceChild(editor, textEl);
    editor.focus();
    editor.select();
  }

  function addTodo(text) {
    todos.unshift({
      id: uid(),
      text,
      completed: false,
      createdAt: Date.now(),
    });
    save();
    render();
  }

  function toggleTodo(id) {
    const todo = todos.find((t) => t.id === id);
    if (!todo) return;
    todo.completed = !todo.completed;
    save();
    render();
  }

  function removeTodo(id) {
    todos = todos.filter((t) => t.id !== id);
    save();
    render();
  }

  function clearCompleted() {
    if (!todos.some((t) => t.completed)) return;
    todos = todos.filter((t) => !t.completed);
    save();
    render();
  }

  function setFilter(next) {
    if (!FILTERS.includes(next)) return;
    filter = next;
    filterButtons.forEach((btn) => {
      const active = btn.dataset.filter === filter;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    render();
  }

  function render() {
    const items = visibleTodos();
    list.replaceChildren(...items.map(createItem));

    emptyState.hidden = items.length > 0;
    if (todos.length === 0) {
      emptyState.textContent = '这里空空的，添加第一条任务吧。';
    } else if (filter === 'active') {
      emptyState.textContent = '太棒了，所有任务都已完成。';
    } else if (filter === 'completed') {
      emptyState.textContent = '还没有已完成的任务。';
    }

    updateSummary();
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    addTodo(text);
    input.value = '';
    input.focus();
    // 添加后若当前筛选看不到新任务，自动切回全部
    if (filter === 'completed') setFilter('all');
  });

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => setFilter(btn.dataset.filter));
  });

  clearCompletedBtn.addEventListener('click', clearCompleted);

  // 多标签页同步
  window.addEventListener('storage', (event) => {
    if (event.key !== STORAGE_KEY) return;
    todos = load();
    render();
  });

  render();
})();
