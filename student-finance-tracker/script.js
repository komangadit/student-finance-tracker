const form = document.querySelector("#transactionForm");
const budgetInput = document.querySelector("#budgetInput");
const descriptionInput = document.querySelector("#description");
const amountInput = document.querySelector("#amount");
const typeInput = document.querySelector("#type");
const categoryInput = document.querySelector("#category");
const dateInput = document.querySelector("#date");
const incomeTotal = document.querySelector("#incomeTotal");
const expenseTotal = document.querySelector("#expenseTotal");
const balanceTotal = document.querySelector("#balanceTotal");
const budgetUsed = document.querySelector("#budgetUsed");
const budgetProgress = document.querySelector("#budgetProgress");
const categoryList = document.querySelector("#categoryList");
const transactionList = document.querySelector("#transactionList");
const clearAllButton = document.querySelector("#clearAll");

const STORAGE_KEY = "student-finance-tracker";
const BUDGET_KEY = "student-finance-budget";

let transactions = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
let budget = Number(localStorage.getItem(BUDGET_KEY)) || 600;

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

dateInput.valueAsDate = new Date();
budgetInput.value = budget;

function saveTransactions() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

function saveBudget() {
  localStorage.setItem(BUDGET_KEY, String(budget));
}

function formatMoney(value) {
  return currency.format(value);
}

function createId() {
  if (window.crypto && window.crypto.randomUUID) {
    return window.crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };
    return entities[character];
  });
}

function getTotals() {
  return transactions.reduce(
    (totals, transaction) => {
      if (transaction.type === "income") {
        totals.income += transaction.amount;
      } else {
        totals.expenses += transaction.amount;
      }
      return totals;
    },
    { income: 0, expenses: 0 }
  );
}

function renderSummary() {
  const totals = getTotals();
  const balance = totals.income - totals.expenses;
  const usedPercent = budget > 0 ? Math.min((totals.expenses / budget) * 100, 100) : 0;

  incomeTotal.textContent = formatMoney(totals.income);
  expenseTotal.textContent = formatMoney(totals.expenses);
  balanceTotal.textContent = formatMoney(balance);
  budgetUsed.textContent = `${Math.round(usedPercent)}%`;
  budgetProgress.style.width = `${usedPercent}%`;

  if (usedPercent >= 90) {
    budgetProgress.style.backgroundColor = "var(--red)";
  } else if (usedPercent >= 70) {
    budgetProgress.style.backgroundColor = "var(--yellow)";
  } else {
    budgetProgress.style.backgroundColor = "var(--green)";
  }
}

function renderCategories() {
  const expenses = transactions.filter((transaction) => transaction.type === "expense");
  const totalExpenses = expenses.reduce((sum, transaction) => sum + transaction.amount, 0);
  const categories = expenses.reduce((items, transaction) => {
    items[transaction.category] = (items[transaction.category] || 0) + transaction.amount;
    return items;
  }, {});

  const entries = Object.entries(categories).sort((a, b) => b[1] - a[1]);

  if (entries.length === 0) {
    categoryList.innerHTML = `<div class="empty-state">No expenses yet. Add one to see your breakdown.</div>`;
    return;
  }

  categoryList.innerHTML = entries
    .map(([category, amount]) => {
      const percent = totalExpenses > 0 ? (amount / totalExpenses) * 100 : 0;
      const safeCategory = escapeHtml(category);
      return `
        <article class="category-item">
          <div class="category-top">
            <span class="category-name">${safeCategory}</span>
            <span class="category-amount">${formatMoney(amount)}</span>
          </div>
          <div class="category-bar"><span style="width: ${percent}%"></span></div>
        </article>
      `;
    })
    .join("");
}

function renderTransactions() {
  if (transactions.length === 0) {
    transactionList.innerHTML = `<div class="empty-state">No transactions yet. Your first entry will show up here.</div>`;
    return;
  }

  transactionList.innerHTML = transactions
    .slice()
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .map((transaction) => {
      const safeDescription = escapeHtml(transaction.description);
      const safeCategory = escapeHtml(transaction.category);
      return `
        <article class="transaction-item">
          <div class="transaction-top">
            <div>
              <div class="transaction-title">${safeDescription}</div>
              <div class="transaction-meta">${safeCategory} - ${transaction.date}</div>
            </div>
            <div class="transaction-amount ${transaction.type}">
              ${transaction.type === "income" ? "+" : "-"}${formatMoney(transaction.amount)}
            </div>
          </div>
          <button class="delete-btn" type="button" data-id="${transaction.id}">Delete</button>
        </article>
      `;
    })
    .join("");
}

function render() {
  renderSummary();
  renderCategories();
  renderTransactions();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const transaction = {
    id: createId(),
    description: descriptionInput.value.trim(),
    amount: Number(amountInput.value),
    type: typeInput.value,
    category: categoryInput.value,
    date: dateInput.value,
  };

  if (!transaction.description || transaction.amount <= 0 || !transaction.date) {
    return;
  }

  transactions.push(transaction);
  saveTransactions();
  form.reset();
  dateInput.valueAsDate = new Date();
  render();
});

budgetInput.addEventListener("input", () => {
  budget = Number(budgetInput.value) || 0;
  saveBudget();
  renderSummary();
});

transactionList.addEventListener("click", (event) => {
  const deleteButton = event.target.closest(".delete-btn");
  if (!deleteButton) {
    return;
  }

  transactions = transactions.filter((transaction) => transaction.id !== deleteButton.dataset.id);
  saveTransactions();
  render();
});

clearAllButton.addEventListener("click", () => {
  if (transactions.length === 0) {
    return;
  }

  const confirmed = confirm("Clear every transaction?");
  if (!confirmed) {
    return;
  }

  transactions = [];
  saveTransactions();
  render();
});

render();
