const STORAGE_KEY = "personal-finance-data-v1";

const state = loadState();

const quickExpenseForm = document.querySelector("#quick-expense-form");
const movementForm = document.querySelector("#movement-form");

const balanceEl = document.querySelector("#balance");
const expensesEl = document.querySelector("#expenses");
const incomeEl = document.querySelector("#income");

const fixedList = document.querySelector("#fixed-expenses-list");
const variableList = document.querySelector("#variable-expenses-list");
const incomeList = document.querySelector("#income-list");
const wealthList = document.querySelector("#wealth-list");
const itemTemplate = document.querySelector("#list-item-template");

quickExpenseForm.elements.date.valueAsDate = new Date();
movementForm.elements.date.valueAsDate = new Date();

quickExpenseForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const formData = new FormData(quickExpenseForm);
  const entry = {
    id: crypto.randomUUID(),
    type: "expense",
    description: formData.get("description").toString().trim(),
    amount: Number(formData.get("amount")),
    category: formData.get("category").toString(),
    expenseType: formData.get("expenseType").toString(),
    date: formData.get("date").toString(),
  };

  if (!entry.description || entry.amount <= 0) return;

  state.expenses.unshift(entry);
  persistAndRender();
  quickExpenseForm.reset();
  quickExpenseForm.elements.date.valueAsDate = new Date();
});

movementForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const formData = new FormData(movementForm);
  const entry = {
    id: crypto.randomUUID(),
    type: formData.get("type").toString(),
    description: formData.get("description").toString().trim(),
    amount: Number(formData.get("amount")),
    date: formData.get("date").toString(),
  };

  if (!entry.description || entry.amount <= 0) return;

  if (entry.type === "income") {
    state.income.unshift(entry);
  } else {
    state.wealth.unshift(entry);
  }

  persistAndRender();
  movementForm.reset();
  movementForm.elements.date.valueAsDate = new Date();
});

function loadState() {
  const initial = { expenses: [], income: [], wealth: [] };

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return initial;
    const parsed = JSON.parse(raw);

    return {
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
      income: Array.isArray(parsed.income) ? parsed.income : [],
      wealth: Array.isArray(parsed.wealth) ? parsed.wealth : [],
    };
  } catch {
    return initial;
  }
}

function persistAndRender() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  render();
}

function render() {
  const fixedExpenses = state.expenses.filter((expense) => expense.expenseType === "fijo");
  const variableExpenses = state.expenses.filter((expense) => expense.expenseType === "variable");

  const expensesTotal = sum(state.expenses);
  const incomeTotal = sum(state.income);
  const wealthTotal = sum(state.wealth);

  const balance = incomeTotal - expensesTotal + wealthTotal;

  balanceEl.textContent = currency(balance);
  expensesEl.textContent = currency(expensesTotal);
  incomeEl.textContent = currency(incomeTotal);

  renderList(fixedList, fixedExpenses, (item) => `${item.description} · ${item.category}`, "expense");
  renderList(variableList, variableExpenses, (item) => `${item.description} · ${item.category}`, "expense");
  renderList(incomeList, state.income, (item) => item.description, "positive");
  renderList(
    wealthList,
    state.wealth,
    (item) => `${item.description} · ${item.type === "saving" ? "Ahorro" : "Inversión"}`,
    "positive"
  );
}

function renderList(container, items, titleBuilder, amountKind) {
  container.textContent = "";

  if (items.length === 0) {
    const empty = document.createElement("li");
    empty.textContent = "Sin movimientos todavía";
    container.appendChild(empty);
    return;
  }

  items.forEach((item) => {
    const fragment = itemTemplate.content.cloneNode(true);
    fragment.querySelector(".item-title").textContent = titleBuilder(item);
    fragment.querySelector(".item-meta").textContent = formatDate(item.date);
    const amountEl = fragment.querySelector(".item-amount");
    amountEl.dataset.kind = amountKind;
    amountEl.textContent = `${amountKind === "expense" ? "-" : "+"}${currency(item.amount)}`;
    container.appendChild(fragment);
  });
}

function sum(items) {
  return items.reduce((acc, item) => acc + Number(item.amount || 0), 0);
}

function currency(value) {
  return new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" }).format(value);
}

function formatDate(value) {
  if (!value) return "Sin fecha";
  return new Date(`${value}T00:00:00`).toLocaleDateString("es-AR", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

render();
