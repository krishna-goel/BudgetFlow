import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend, AreaChart, Area, CartesianGrid, XAxis, YAxis } from "recharts";
import "./App.css";

const COLORS = ["#3b82f6", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#ec4899", "#06b6d4"];
const categoryChoices = [  
"Food",
  "Transport",
  "Utilities",
  "Shopping",
  "Entertainment",
  "Health",
  "Other",
];

const API_BASE_URL = "http://localhost:5000";
const TOKEN_STORAGE_KEY = "expense_tracker_auth_token_v1";

function App() {
  const [authMode, setAuthMode] = useState("login");
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_STORAGE_KEY) || "");
  const [user, setUser] = useState(null);
  const [authForm, setAuthForm] = useState({ name: "", email: "", password: "" });
  const [authError, setAuthError] = useState("");
  const [isAuthLoading, setIsAuthLoading] = useState(false);

  const [expenses, setExpenses] = useState([]);
  const [filterCategory, setFilterCategory] = useState("All");
  const [categoryChoices, setCategoryChoices] = useState([
    "Food",
    "Transport",
    "Utilities",
    "Shopping",
    "Entertainment",
    "Health",
    "Other",
  ]);
  const [expenseForm, setExpenseForm] = useState({
    title: "",
    amount: "",
    category: "Food",
    date: new Date().toISOString().slice(0, 10),
  });
  const [suggestedCategory, setSuggestedCategory] = useState("");
  const [message, setMessage] = useState("");
  const [chat, setChat] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isExpenseLoading, setIsExpenseLoading] = useState(false);
  const [error, setError] = useState("");
  const [formError, setFormError] = useState("");

  const authHeaders = token ? { Authorization: `Bearer ${token}` } : {};

  const normalizeExpense = (expense) => ({
    id: expense._id || expense.id || String(Date.now()),
    title: expense.title || "Untitled",
    amount: Number(expense.amount) || 0,
    category: expense.category || "Other",
    date: expense.date ? new Date(expense.date).toISOString() : new Date().toISOString(),
  });

  const clearSession = () => {
    setToken("");
    setUser(null);
    setExpenses([]);
    setChat([]);
    localStorage.removeItem(TOKEN_STORAGE_KEY);
  };

  const loadExpenses = async () => {
    if (!token) return;
    setIsExpenseLoading(true);
    setFormError("");
    try {
      const res = await axios.get(`${API_BASE_URL}/expenses`, {
        headers: authHeaders,
      });
      const list = Array.isArray(res.data?.expenses) ? res.data.expenses : [];
      setExpenses(list.map(normalizeExpense));
    } catch (err) {
      if (err.response?.status === 401) {
        clearSession();
      } else {
        setFormError("Unable to sync expenses from server.");
      }
    } finally {
      setIsExpenseLoading(false);
    }
  };

  useEffect(() => {
    if (!token) return;
    const initializeAuth = async () => {
      setIsAuthLoading(true);
      try {
        const res = await axios.get(`${API_BASE_URL}/auth/me`, {
          headers: authHeaders,
        });
        setUser(res.data?.user || null);
        await loadExpenses();
      } catch (err) {
        clearSession();
      } finally {
        setIsAuthLoading(false);
      }
    };
    initializeAuth();
  }, [token]);

  // Auto-detect category when title changes
  useEffect(() => {
    if (!expenseForm.title.trim()) {
      setSuggestedCategory("");
      return;
    }
    const title = expenseForm.title.toLowerCase();
    const keywords = {
      Food: ["zomato", "swiggy", "food", "restaurant", "pizza", "burger", "dosa", "biryani", "meal", "lunch", "dinner", "breakfast", "coffee", "tea", "cafe", "bakery", "sweet", "snacks"],
      Transport: ["uber", "ola", "petrol", "fuel", "taxi", "cab", "bus", "train", "metro", "flight", "airline", "railway", "auto", "rickshaw", "parking", "toll"],
      Shopping: ["amazon", "flipkart", "myntra", "snapdeal", "shop", "store", "mall", "market", "clothes", "shoes", "dress", "shirt", "pants", "jewelry"],
      Utilities: ["electricity", "electric", "water", "gas", "bill", "internet", "wifi", "mobile", "phone", "recharge", "broadband", "utility"],
      Entertainment: ["movie", "cinema", "netflix", "amazon prime", "hotstar", "spotify", "music", "game", "gaming", "concert", "show", "theatre"],
      Health: ["medicine", "pharmacy", "doctor", "hospital", "clinic", "health", "medical", "diagnostic", "test", "vaccine", "yoga", "gym", "fitness"]
    };
    for (const [cat, words] of Object.entries(keywords)) {
      if (words.some(w => title.includes(w))) {
        setSuggestedCategory(cat);
        // Auto-select the suggested category
        setExpenseForm((prev) => ({ ...prev, category: cat }));
        return;
      }
    }
    setSuggestedCategory("");
  }, [expenseForm.title]);

  const filteredExpenses = useMemo(() => {
    if (filterCategory === "All") {
      return expenses;
    }
    return expenses.filter((expense) => expense.category === filterCategory);
  }, [expenses, filterCategory]);

  const totalSpent = useMemo(
    () => expenses.reduce((sum, expense) => sum + expense.amount, 0),
    [expenses]
  );

  const monthSpent = useMemo(() => {
    const now = new Date();
    return expenses.reduce((sum, expense) => {
      const expenseDate = new Date(expense.date);
      const isSameMonth =
        expenseDate.getMonth() === now.getMonth() &&
        expenseDate.getFullYear() === now.getFullYear();
      return isSameMonth ? sum + expense.amount : sum;
    }, 0);
  }, [expenses]);

  const avgExpense = useMemo(() => {
    if (expenses.length === 0) return 0;
    return Math.round(totalSpent / expenses.length);
  }, [expenses, totalSpent]);

  // Chart data: Category breakdown for Pie Chart
  const categoryData = useMemo(() => {
    const categoryMap = {};
    expenses.forEach((expense) => {
      const cat = expense.category || "Other";
      categoryMap[cat] = (categoryMap[cat] || 0) + expense.amount;
    });
    return Object.entries(categoryMap).map(([name, value]) => ({ name, value }));
  }, [expenses]);

  // Chart data: Monthly trend for Line Chart
  const monthlyData = useMemo(() => {
    const monthMap = {};
    expenses.forEach((expense) => {
      const date = new Date(expense.date);
      const monthKey = `${date.toLocaleString("default", { month: "short" })} ${date.getFullYear()}`;
      monthMap[monthKey] = (monthMap[monthKey] || 0) + expense.amount;
    });
    return Object.entries(monthMap)
      .sort((a, b) => new Date(a[0]) - new Date(b[0]))
      .map(([month, amount]) => ({ month, amount }));
  }, [expenses]);

  // Demo income (you can connect to real income data later)
  const totalIncome = useMemo(() => totalSpent + 50000, [totalSpent]); // Example: income = expenses + balance
  const totalBalance = useMemo(() => totalIncome - totalSpent, [totalIncome, totalSpent]);

  const currency = (value) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: user?.currency || "INR",
      maximumFractionDigits: 0,
    }).format(value);

  const displayDate = (value) => {
    if (!value) return "-";
    return new Intl.DateTimeFormat("en-GB", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    }).format(new Date(value));
  };

  const submitAuth = async (e) => {
    e.preventDefault();
    setAuthError("");
    const safeEmail = authForm.email.trim();
    const safePassword = authForm.password.trim();
    const safeName = authForm.name.trim();

    if (!safeEmail || !safePassword || (authMode === "register" && !safeName)) {
      setAuthError("Please fill all required fields.");
      return;
    }

    try {
      setIsAuthLoading(true);
      const endpoint = authMode === "register" ? "/auth/register" : "/auth/login";
      const payload =
        authMode === "register"
          ? { name: safeName, email: safeEmail, password: safePassword }
          : { email: safeEmail, password: safePassword };
      const res = await axios.post(`${API_BASE_URL}${endpoint}`, payload);

      const nextToken = res.data?.token || "";
      const nextUser = res.data?.user || null;
      localStorage.setItem(TOKEN_STORAGE_KEY, nextToken);
      setToken(nextToken);
      setUser(nextUser);
      setAuthForm({ name: "", email: "", password: "" });
    } catch (err) {
      setAuthError(err.response?.data?.error || "Unable to authenticate right now.");
    } finally {
      setIsAuthLoading(false);
    }
  };

  const addExpense = async (e) => {
    e.preventDefault();
    const title = expenseForm.title.trim();
    const amount = Number(expenseForm.amount);
    if (!title || !amount || amount <= 0 || !expenseForm.date) {
      setFormError("Please provide valid title, amount, and date.");
      return;
    }

    try {
      setIsExpenseLoading(true);
      const res = await axios.post(
        `${API_BASE_URL}/expenses`,
        {
          title,
          amount,
          category: expenseForm.category,
          date: expenseForm.date,
        },
        { headers: authHeaders }
      );
      const created = normalizeExpense(res.data?.expense || {});
      setExpenses((prev) => [created, ...prev]);
      setExpenseForm((prev) => ({ ...prev, title: "", amount: "" }));
      setFormError("");
    } catch (err) {
      if (err.response?.status === 401) {
        clearSession();
      } else {
        setFormError(err.response?.data?.error || "Failed to add expense to server.");
      }
    } finally {
      setIsExpenseLoading(false);
    }
  };

  const sendMessage = async () => {
    const trimmedMessage = message.trim();
    if (!trimmedMessage || isLoading) return;

    const userMsg = { role: "user", text: trimmedMessage };
    setChat((prev) => [...prev, userMsg]);
    setMessage("");
    setError("");
    setIsLoading(true);

    try {
      const res = await axios.post(
        `${API_BASE_URL}/chat`,
        { message: trimmedMessage },
        { headers: authHeaders }
      );

      const botText =
        res.data?.reply?.content?.[0]?.text ||
        "I got your message, but could not generate a proper response.";

      const botMsg = { role: "bot", text: botText };
      setChat((prev) => [...prev, botMsg]);
    } catch (err) {
      if (err.response?.status === 401) {
        clearSession();
      } else {
        setError("Unable to reach assistant. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  if (!token || !user) {
    return (
      <div className="page">
        <main className="auth-shell">
          <h1>AI Expense Tracker</h1>
          <p>Sign in to securely track your own expenses and AI insights.</p>
          <form className="auth-form" onSubmit={submitAuth}>
            {authMode === "register" && (
              <input
                placeholder="Full name"
                value={authForm.name}
                onChange={(e) => setAuthForm((prev) => ({ ...prev, name: e.target.value }))}
              />
            )}
            <input
              type="email"
              placeholder="Email"
              value={authForm.email}
              onChange={(e) => setAuthForm((prev) => ({ ...prev, email: e.target.value }))}
            />
            <input
              type="password"
              placeholder="Password"
              value={authForm.password}
              onChange={(e) => setAuthForm((prev) => ({ ...prev, password: e.target.value }))}
            />
            <button type="submit" disabled={isAuthLoading}>
              {isAuthLoading
                ? "Please wait..."
                : authMode === "register"
                ? "Create Account"
                : "Login"}
            </button>
          </form>
          {authError && <div className="error-text auth-error">{authError}</div>}
          <button
            type="button"
            className="auth-switch"
            onClick={() => setAuthMode((prev) => (prev === "login" ? "register" : "login"))}
            disabled={isAuthLoading}
          >
            {authMode === "login"
              ? "New user? Create account"
              : "Already have an account? Login"}
          </button>
        </main>
      </div>
    );
  }

  return (
    <div className="page">
      <main className="dashboard-shell">
        <header className="dashboard-header">
          <div>
            <h1>AI Expense Tracker</h1>
            <p>Manage expenses, monitor trends, and ask AI for smarter decisions.</p>
          </div>
          <div className="user-meta">
            <span>{user.name}</span>
            <button type="button" onClick={clearSession}>
              Logout
            </button>
          </div>
        </header>

        <section className="stats-grid">
          <article className="stat-card balance">
            <span>💰 Total Balance</span>
            <strong>{currency(totalBalance)}</strong>
          </article>
          <article className="stat-card income">
            <span>📥 Total Income</span>
            <strong>{currency(totalIncome)}</strong>
          </article>
          <article className="stat-card expense">
            <span>📤 Total Expense</span>
            <strong>{currency(totalSpent)}</strong>
          </article>
          <article className="stat-card">
            <span>📊 This Month</span>
            <strong>{currency(monthSpent)}</strong>
          </article>
        </section>

        {/* Charts Section */}
        <section className="charts-grid">
          <article className="chart-card">
            <h3>💰 Category Breakdown</h3>
            {categoryData.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={50}
                    outerRadius={80}
                    paddingAngle={2}
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    labelLine={false}
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => `₹${value.toLocaleString()}`} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="no-data">No expense data to display</div>
            )}
          </article>
          <article className="chart-card">
            <h3>📈 Monthly Trend</h3>
            {monthlyData.length > 0 ? (
              <ResponsiveContainer width="100%" height={250}>
                <AreaChart data={monthlyData}>
                  <defs>
                    <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="month" tick={{ fontSize: 11 }} stroke="#6b7280" />
                  <YAxis tick={{ fontSize: 11 }} stroke="#6b7280" tickFormatter={(value) => `₹${value}`} />
                  <Tooltip formatter={(value) => `₹${value.toLocaleString()}`} />
                  <Area type="monotone" dataKey="amount" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorAmount)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="no-data">No expense data to display</div>
            )}
          </article>
        </section>

        <section className="dashboard-grid">
          <div className="expense-column">
            <article className="panel">
              <h2>Add Expense</h2>
              <form className="expense-form" onSubmit={addExpense}>
                <input
                  value={expenseForm.title}
                  onChange={(e) =>
                    setExpenseForm((prev) => ({ ...prev, title: e.target.value }))
                  }
                  placeholder="Expense title"
                />
                <input
                  type="number"
                  min="1"
                  value={expenseForm.amount}
                  onChange={(e) =>
                    setExpenseForm((prev) => ({ ...prev, amount: e.target.value }))
                  }
                  placeholder="Amount"
                />
                <select
                  value={expenseForm.category}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === '__add_new__') {
                      const newCat = prompt('Enter new category name:');
                      if (newCat && !categoryChoices.includes(newCat)) {
                        setCategoryChoices((prev) => [...prev, newCat]);
                        setExpenseForm((prev) => ({ ...prev, category: newCat }));
                      }
                      return;
                    }
                    setExpenseForm((prev) => ({ ...prev, category: val }));
                  }}
                >
                  {categoryChoices.map((choice) => (
                    <option key={choice} value={choice}>
                      {choice}
                    </option>
                  ))}
                  <option value="__add_new__">+ Add new category</option>
                </select>
                <input
                  type="date"
                  value={expenseForm.date}
                  onChange={(e) =>
                    setExpenseForm((prev) => ({ ...prev, date: e.target.value }))
                  }
                />
                <button type="submit" disabled={isExpenseLoading}>
                  {isExpenseLoading ? "Adding..." : "Add Expense"}
                </button>
              </form>
              {formError && <div className="error-text">{formError}</div>}
            </article>

            <article className="panel">
              <div className="panel-row">
                <h2>Expense History</h2>
                <select
                  className="filter-select"
                  value={filterCategory}
                  onChange={(e) => setFilterCategory(e.target.value)}
                >
                  <option value="All">All Categories</option>
                  {categoryChoices.map((choice) => (
                    <option key={choice} value={choice}>
                      {choice}
                    </option>
                  ))}
                </select>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th>Category</th>
                      <th>Date</th>
                      <th>Amount</th>
                    </tr>
                  </thead>
                  <tbody>
                    {isExpenseLoading && (
                      <tr>
                        <td colSpan="4">Syncing expenses...</td>
                      </tr>
                    )}
                    {filteredExpenses.map((expense) => (
                      <tr key={expense.id}>
                        <td>{expense.title}</td>
                        <td>{expense.category}</td>
                        <td>{displayDate(expense.date)}</td>
                        <td>{currency(expense.amount)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {!isExpenseLoading && filteredExpenses.length === 0 && (
                  <div className="empty-state">No expenses in this category yet.</div>
                )}
              </div>
            </article>
          </div>

          <article className="panel ai-panel">
            <h2>AI Expense Assistant</h2>
            <p className="panel-subtitle">
              Ask: "How can I reduce expenses this month?" or "Analyze my spending pattern."
            </p>

            <section className="chat-window">
              {chat.length === 0 && (
                <div className="empty-state">
                  Start a conversation to get personalized budget tips.
                </div>
              )}

              {chat.map((msg, i) => (
                <article key={i} className={`message-row ${msg.role}`}>
                  <div className="message-bubble">
                    <span className="message-role">
                      {msg.role === "user" ? "You" : "Assistant"}
                    </span>
                    <p>{msg.text}</p>
                  </div>
                </article>
              ))}

              {isLoading && (
                <article className="message-row bot">
                  <div className="message-bubble">
                    <span className="message-role">Assistant</span>
                    <p>Thinking...</p>
                  </div>
                </article>
              )}
            </section>

            {error && <div className="error-text">{error}</div>}

            <div className="input-row">
              <input
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    sendMessage();
                  }
                }}
                placeholder="Ask about expenses, savings, investments..."
                disabled={isLoading}
              />
              <button onClick={sendMessage} disabled={isLoading || !message.trim()}>
                {isLoading ? "Sending..." : "Send"}
              </button>
            </div>
          </article>
        </section>
      </main>
    </div>
  );
}

export default App;