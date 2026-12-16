import { useState, useEffect } from "react";
import { useAuth } from "react-oidc-context";
import { navigate } from "react-router-dom";

import { fetchGoals, createGoal, updateGoal, deleteGoal, contributeToGoal } from "../api/goalApi";

export default function GoalPage() {
  const auth = useAuth();
  const [goals, setGoals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newGoal, setNewGoal] = useState({
    name: "",
    targetAmountPaise: 0,
    currentAmountPaise: 0,
    targetDate: "",
    category: "Savings"
  });

  useEffect(() => {
    loadGoals();
  }, []);

  async function loadGoals() {
    setLoading(true);
    try {
      const res = await fetch("/api/goals", {
        headers: { "Authorization": `Bearer ${auth.accessToken}` }
      });
      if (res.ok) {
        const data = await res.json();
        setGoals(data.data || []);
      }
    } catch (err) {
      console.error("Error loading goals:", err);
    } finally {
      setLoading(false);
    }
  }

  async function handleAddGoal(event) {
    event.preventDefault();
    try {
      await createGoal(auth.accessToken, {
        name: newGoal.name,
        targetAmountPaise: newGoal.targetAmountPaise,
        currentAmountPaise: newGoal.currentAmountPaise,
        targetDate: newGoal.targetDate || null,
        category: newGoal.category
      });
      setNewGoal({
        name: "",
        targetAmountPaise: 0,
        currentAmountPaise: 0,
        targetDate: "",
        category: "Savings"
      });
      await loadGoals();
    } catch (err) {
      alert(err.message);
    }
  }

  async function handleUpdateGoal(goalKey, goalData) {
    try {
      await updateGoal(auth.accessToken, goalKey, goalData);
      await loadGoals();
    } catch (err) {
      alert(err.message);
    }
  }

  async function handleDeleteGoal(goalKey, name) {
    if (!window.confirm(`Delete "${name}" goal?`)) return;
    try {
      await deleteGoal(auth.accessToken, goalKey);
      await loadGoals();
    } catch (err) {
      alert(err.message);
    }
  }

  async function handleContribute(goalKey, amount) {
    try {
      await contributeToGoal(auth.accessToken, goalKey, amount);
      await loadGoals();
    } catch (err) {
      alert(err.message);
    }
  }

  const progress = (goal) => {
    if (!goal.targetAmountPaise) return 0;
    return Math.round((goal.currentAmountPaise / goal.targetAmountPaise) * 100);
  };

  return (
    <section className="goal-page">
      <div className="page-header">
        <div>
          <span className="eyebrow">SAVINGS GOALS</span>
          <h1>Savings Goals</h1>
          <p>Set financial targets and track your progress.</p>
        </div>
        <button className="btn primary" onClick={() => navigate("/goals/add")}>
          + Add New Goal
        </button>
      </div>

      {loading && <div className="loading">Loading your savings goals...</div>}

      {!loading && goals.length === 0 && (
        <div className="empty-state">
          <p>No savings goals yet. Create your first goal to start tracking progress!</p>
        </div>
      )}

      {!loading && goals.length > 0 && (
        <div className="goal-grid">
          {goals.map((goal) => {
            const pct = progress(goal);
            return (
              <div key={goal.goalKey} className="goal-card">
                <div className="goal-header">
                  <h3>{goal.name}</h3>
                  <span className={`goal-status ${pct >= 100 ? "goal-complete" : "goal-incomplete"}`}>
                    {pct}%
                  </span>
                </div>
                <div className="goal-details">
                  <div className="goal-row">
                    <span>Target Amount</span>
                    <strong>₹{(goal.targetAmountPaise / 100).toFixed(2)}</strong>
                  </div>
                  <div className="goal-row">
                    <span>Current Amount</span>
                    <strong>₹{(goal.currentAmountPaise / 100).toFixed(2)}</strong>
                  </div>
                  <div className="goal-row">
                    <span>Category</span>
                    <span>{goal.category}</span>
                  </div>
                  <div className="goal-row">
                    <span>Target Date</span>
                    <span>{goal.targetDate || "Not set"}</span>
                  </div>
                </div>
                <div className="goal-progress">
                  <div className="progress-track">
                    <div
                      className={`progress-bar ${pct >= 100 ? "progress-complete" : ""}`}
                      style={{ width: `${Math.min(100, pct)}%` }}
                    />
                  </div>
                  <div className="progress-text">
                    {goal.currentAmountPaise} / {goal.targetAmountPaise} paise
                  </div>
                </div>
                <div className="goal-actions">
                  <button
                    className="btn secondary"
                    onClick={() => navigate(`/goals/${goal.goalKey}/edit`)}
                    disabled={loading}
                  >
                    Edit
                  </button>
                  <button
                    className="btn secondary"
                    onClick={() => navigate(`/goals/${goal.goalKey}/contribute`)}
                    disabled={loading}
                  >
                    Contribute
                  </button>
                  <button
                    className="btn danger"
                    onClick={() => handleDeleteGoal(goal.goalKey, goal.name)}
                    disabled={loading}
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}