import { useEffect, useMemo, useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  CheckSquare,
  Clock3,
  ImagePlus,
  ListTodo,
  LoaderCircle,
  LogOut,
  Menu,
  Pencil,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserRound,
  X
} from "lucide-react";
import api from "../services/api";

interface TodoTask {
  _id: string;
  title: string;
  description: string;
  dueDate?: string;
  images: string[];
  completed: boolean;
  priority: TaskPriority;
  status: TaskStatus;
  createdAt: string;
}

type TaskPriority = "High" | "Medium" | "Low";
type TaskStatus = "Pending" | "In Progress" | "Completed";
type TaskStatistics = {
  total: number;
  pending: number;
  completed: number;
  overdue: number;
};

const PRIORITIES: TaskPriority[] = ["High", "Medium", "Low"];
const STATUSES: TaskStatus[] = ["Pending", "In Progress", "Completed"];

const dateInputValue = (date: Date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const TODAY_INPUT_VALUE = dateInputValue(new Date());

const formatDueDate = (value: string) => new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString(undefined, {
  month: "short",
  day: "numeric",
  year: "numeric"
});

export default function Tasks() {
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<TodoTask[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("Medium");
  const [status, setStatus] = useState<TaskStatus>("Pending");
  const [images, setImages] = useState<File[]>([]);
  const [imageInputKey, setImageInputKey] = useState(0);
  const [statusFilter, setStatusFilter] = useState<TaskStatus | "All">("All");
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | "All">("All");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [userName, setUserName] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<TodoTask | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editDueDate, setEditDueDate] = useState("");
  const [editPriority, setEditPriority] = useState<TaskPriority>("Medium");
  const [editStatus, setEditStatus] = useState<TaskStatus>("Pending");
  const [editSaving, setEditSaving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      api.get<{ tasks: TodoTask[] }>("/tasks", { signal: controller.signal }),
      api.get<{ user: { name: string } }>("/auth/me", { signal: controller.signal })
    ])
      .then(([{ data: taskData }, { data: userData }]) => {
        if (controller.signal.aborted) return;
        setTasks(taskData.tasks);
        setUserName(userData.user.name);
      })
      .catch(() => {
        if (!controller.signal.aborted) navigate("/login", { replace: true });
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [navigate]);

  const visibleTasks = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    return tasks.filter((task) => {
      const matchesStatus = statusFilter === "All" || task.status === statusFilter;
      const matchesPriority = priorityFilter === "All" || task.priority === priorityFilter;
      const matchesSearch = !normalizedSearch ||
        `${task.title} ${task.description}`.toLowerCase().includes(normalizedSearch);
      return matchesStatus && matchesPriority && matchesSearch;
    });
  }, [priorityFilter, search, statusFilter, tasks]);

  const handleCreateTask = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setSaving(true);

    try {
      const formData = new FormData();
      formData.append("title", title);
      formData.append("description", description);
      if (dueDate) formData.append("dueDate", dueDate);
      formData.append("priority", priority);
      formData.append("status", status);
      images.forEach((image) => formData.append("images", image));

      const { data } = await api.post<{ task: TodoTask }>("/tasks", formData);
      setTasks((currentTasks) => [data.task, ...currentTasks]);
      setTitle("");
      setDescription("");
      setDueDate("");
      setPriority("Medium");
      setStatus("Pending");
      setImages([]);
      setImageInputKey((key) => key + 1);
    } catch (requestError) {
      if (axios.isAxiosError<{ message?: string }>(requestError)) {
        setError(requestError.response?.data?.message || "Could not create the task. Please try again.");
      } else {
        setError("Could not create the task. Please try again.");
      }
    } finally {
      setSaving(false);
    }
  };

  const toggleTask = async (task: TodoTask) => {
    setError("");
    try {
      const { data } = await api.patch<{ task: TodoTask }>(`/tasks/${task._id}`, {
        status: task.status === "Completed" ? "Pending" : "Completed"
      });
      setTasks((currentTasks) => currentTasks.map((item) => item._id === task._id ? data.task : item));
    } catch {
      setError("Could not update that task. Please try again.");
    }
  };

  const openEditTask = (task: TodoTask) => {
    setEditingTask(task);
    setEditTitle(task.title);
    setEditDescription(task.description);
    setEditDueDate(task.dueDate?.slice(0, 10) ?? "");
    setEditPriority(task.priority);
    setEditStatus(task.status);
  };

  const handleUpdateTask = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editingTask) return;

    setError("");
    setEditSaving(true);
    try {
      const { data } = await api.patch<{ task: TodoTask }>(`/tasks/${editingTask._id}`, {
        title: editTitle,
        description: editDescription,
        dueDate: editDueDate || null,
        priority: editPriority,
        status: editStatus
      });
      setTasks((currentTasks) => currentTasks.map((task) => task._id === data.task._id ? data.task : task));
      setEditingTask(null);
    } catch (requestError) {
      if (axios.isAxiosError<{ message?: string }>(requestError)) {
        setError(requestError.response?.data?.message || "Could not save your task changes.");
      } else {
        setError("Could not save your task changes.");
      }
    } finally {
      setEditSaving(false);
    }
  };

  const deleteTask = async (task: TodoTask) => {
    setError("");
    try {
      await api.delete(`/tasks/${task._id}`);
      setTasks((currentTasks) => currentTasks.filter((item) => item._id !== task._id));
    } catch {
      setError("Could not delete that task. Please try again.");
    }
  };

  const handleLogout = async () => {
    try {
      await api.post("/auth/logout");
      navigate("/login");
    } catch {
      setError("Logout failed. Please try again.");
    }
  };

  const handleImagesChange = (files: FileList | null) => {
    setError("");
    const selected = Array.from(files ?? []);
    if (selected.length > 5) {
      setError("Choose up to 5 images for a task.");
      setImages(selected.slice(0, 5));
      return;
    }
    const unsupported = selected.find((file) => !["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type));
    if (unsupported) {
      setError("Images must be JPG, PNG, GIF, or WebP files.");
      setImages([]);
      setImageInputKey((key) => key + 1);
      return;
    }
    const tooLarge = selected.find((file) => file.size > 5 * 1024 * 1024);
    if (tooLarge) {
      setError("Each image must be 5 MB or smaller.");
      setImages([]);
      setImageInputKey((key) => key + 1);
      return;
    }
    setImages(selected);
  };

  const today = TODAY_INPUT_VALUE;
  const statistics: TaskStatistics = tasks.reduce(
    (counts, task) => {
      counts.total += 1;
      if (task.status === "Pending") counts.pending += 1;
      if (task.status === "Completed") counts.completed += 1;
      if (task.status !== "Completed" && task.dueDate && task.dueDate.slice(0, 10) < today) {
        counts.overdue += 1;
      }
      return counts;
    },
    { total: 0, pending: 0, completed: 0, overdue: 0 }
  );

  return (
    <div className="user-dashboard tasks-dashboard">
      <aside className={`dashboard-sidebar ${mobileMenuOpen ? "is-open" : ""}`}>
        <Link className="sidebar-brand tasks-brand" to="/dashboard">
          <div className="brand-mark"><ShieldCheck size={22} /></div>
          <span>UserPanel</span>
        </Link>
        <nav className="sidebar-nav" aria-label="Main navigation">
          <Link className="nav-item" to="/dashboard"><ListTodo size={19} /><span>Overview</span></Link>
          <Link className="nav-item active" to="/tasks"><CheckSquare size={19} /><span>Todo List</span></Link>
          <Link className="nav-item" to="/profile"><UserRound size={19} /><span>My Profile</span></Link>
        </nav>
        <div className="sidebar-user">
          <div className="avatar">{userName.charAt(0).toUpperCase() || "U"}</div>
          <div className="sidebar-user-copy">
            <strong>{userName || "My account"}</strong>
            <span>Personal workspace</span>
          </div>
          <button onClick={handleLogout} aria-label="Logout"><LogOut size={18} /></button>
        </div>
      </aside>
      {mobileMenuOpen && (
        <button className="sidebar-overlay" onClick={() => setMobileMenuOpen(false)} aria-label="Close menu" />
      )}

      <main className="dashboard-content">
        <header className="dashboard-header tasks-header">
          <button className="menu-button" onClick={() => setMobileMenuOpen(true)} aria-label="Open menu">
            <Menu size={21} />
          </button>
          <Link className="tasks-back-link" to="/dashboard"><ArrowLeft size={18} /> Dashboard</Link>
          <div className="header-actions">
            <div className="header-avatar">{userName.charAt(0).toUpperCase() || "U"}</div>
          </div>
        </header>

        <div className="tasks-page-body">
          <section className="tasks-page-title">
            <div>
              <p className="eyebrow">PERSONAL WORKSPACE</p>
              <h1>My tasks</h1>
              <p>Create tasks, set due dates, and keep your work organized.</p>
            </div>
          </section>

          {error && <div className="error tasks-error" role="alert">{error}</div>}

          <section className="todo-stat-grid" aria-label="Task statistics">
            <article><span>Total tasks</span><strong>{statistics.total}</strong><ListTodo size={20} /></article>
            <article><span>Pending</span><strong>{statistics.pending}</strong><Clock3 size={20} /></article>
            <article><span>Completed</span><strong>{statistics.completed}</strong><CheckSquare size={20} /></article>
            <article><span>Overdue</span><strong>{statistics.overdue}</strong><CalendarDays size={20} /></article>
          </section>

          <div className="tasks-layout">
            <form className="task-create-card" onSubmit={handleCreateTask}>
              <div className="task-card-heading">
                <div className="task-heading-icon"><Plus size={19} /></div>
                <div><h2>Add a task</h2><p>Plan your next step.</p></div>
              </div>

              <label className="task-field">
                <span>Task name</span>
                <input
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                  maxLength={120}
                  placeholder="What do you need to do?"
                  required
                />
              </label>

              <label className="task-field">
                <span>Description <small>Optional</small></span>
                <textarea
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  maxLength={2000}
                  rows={4}
                  placeholder="Add a few details..."
                />
              </label>

              <label className="task-field">
                <span>Due date <small>Optional</small></span>
                <div className="task-date-input">
                  <CalendarDays size={17} />
                  <input
                    type="date"
                    value={dueDate}
                    onChange={(event) => setDueDate(event.target.value)}
                  />
                </div>
              </label>

              <div className="task-select-grid">
                <label className="task-field">
                  <span>Priority</span>
                  <select value={priority} onChange={(event) => setPriority(event.target.value as TaskPriority)}>
                    {PRIORITIES.map((value) => <option key={value}>{value}</option>)}
                  </select>
                </label>
                <label className="task-field">
                  <span>Status</span>
                  <select value={status} onChange={(event) => setStatus(event.target.value as TaskStatus)}>
                    {STATUSES.map((value) => <option key={value}>{value}</option>)}
                  </select>
                </label>
              </div>

              <div className="task-field">
                <span>Images <small>Up to 5, max 5 MB each</small></span>
                <label className="task-upload-control">
                  <ImagePlus size={19} />
                  <span>{images.length ? `${images.length} image${images.length === 1 ? "" : "s"} selected` : "Choose images"}</span>
                  <input
                    key={imageInputKey}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    multiple
                    onChange={(event) => handleImagesChange(event.target.files)}
                  />
                </label>
                {images.length > 0 && (
                  <div className="task-selected-files">
                    {images.map((image) => <span key={`${image.name}-${image.lastModified}`}>{image.name}</span>)}
                  </div>
                )}
              </div>

              <button className="task-submit-button" type="submit" disabled={saving || !title.trim()}>
                {saving ? <><LoaderCircle className="task-spin" size={17} /> Adding task...</> : <><Plus size={17} /> Add task</>}
              </button>
              <p className="task-privacy-note"><ShieldCheck size={14} /> Your tasks are private to your account.</p>
            </form>

            <section className="task-list-section" aria-label="Your task list">
              <div className="task-list-toolbar">
                <div>
                  <h2>Your list <span>{tasks.length}</span></h2>
                  <p>Only you can see these tasks.</p>
                </div>
                <label className="task-search">
                  <Search size={16} />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Search tasks"
                    aria-label="Search tasks"
                  />
                </label>
              </div>

              <div className="task-filter-controls">
                <label>
                  Status
                  <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as TaskStatus | "All")}>
                    <option value="All">All statuses</option>
                    {STATUSES.map((value) => <option key={value}>{value}</option>)}
                  </select>
                </label>
                <label>
                  Priority
                  <select value={priorityFilter} onChange={(event) => setPriorityFilter(event.target.value as TaskPriority | "All")}>
                    <option value="All">All priorities</option>
                    {PRIORITIES.map((value) => <option key={value}>{value}</option>)}
                  </select>
                </label>
              </div>

              {loading ? (
                <div className="tasks-empty"><LoaderCircle className="task-spin" size={24} /><span>Loading your tasks...</span></div>
              ) : visibleTasks.length === 0 ? (
                <div className="tasks-empty">
                  <div className="tasks-empty-icon"><CheckSquare size={24} /></div>
                  <strong>{search || statusFilter !== "All" || priorityFilter !== "All" ? "No matching tasks" : "No tasks here yet"}</strong>
                  <span>{search || statusFilter !== "All" || priorityFilter !== "All" ? "Try changing your search or filters." : "Add a task using the form to get started."}</span>
                </div>
              ) : (
                <div className="task-list">
                  {visibleTasks.map((task) => {
                    const overdue = task.dueDate && task.status !== "Completed" &&
                      task.dueDate.slice(0, 10) < TODAY_INPUT_VALUE;

                    return (
                      <article className={`todo-card ${task.completed ? "is-complete" : ""}`} key={task._id}>
                        <button
                          type="button"
                          className={`task-check ${task.completed ? "checked" : ""}`}
                          onClick={() => void toggleTask(task)}
                          aria-label={task.completed ? `Mark ${task.title} as not completed` : `Mark ${task.title} as completed`}
                        >
                          {task.completed && <Check size={15} />}
                        </button>
                        <div className="todo-card-content">
                          <div className="todo-card-title-row">
                            <h3>{task.title}</h3>
                            <div className="todo-card-actions">
                              <button type="button" className="task-edit-button" onClick={() => openEditTask(task)} aria-label={`Edit ${task.title}`}>
                                <Pencil size={16} />
                              </button>
                              <button type="button" className="task-delete-button" onClick={() => void deleteTask(task)} aria-label={`Delete ${task.title}`}>
                                <Trash2 size={17} />
                              </button>
                            </div>
                          </div>
                          {task.description && <p className="todo-description">{task.description}</p>}
                          <div className="todo-labels">
                            <span className={`todo-status status-${task.status.toLowerCase().replace(" ", "-")}`}>{task.status}</span>
                            <span className={`todo-priority priority-${task.priority.toLowerCase()}`}>{task.priority} priority</span>
                          </div>
                          <div className="todo-meta">
                            {task.dueDate && (
                              <span className={overdue ? "is-overdue" : ""}>
                                <CalendarDays size={14} /> {overdue ? "Overdue · " : ""}{formatDueDate(task.dueDate)}
                              </span>
                            )}
                            {!task.dueDate && <span><Clock3 size={14} /> No due date</span>}
                            {task.images.length > 0 && <span><ImagePlus size={14} /> {task.images.length} attachment{task.images.length === 1 ? "" : "s"}</span>}
                          </div>
                          {task.images.length > 0 && (
                            <div className="todo-image-grid">
                              {task.images.map((image) => (
                                <a
                                  key={image}
                                  href={`${api.defaults.baseURL}/tasks/${task._id}/images/${encodeURIComponent(image)}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  aria-label={`Open task attachment ${image}`}
                                >
                                  <img
                                    src={`${api.defaults.baseURL}/tasks/${task._id}/images/${encodeURIComponent(image)}`}
                                    alt={`Attachment for ${task.title}`}
                                    loading="lazy"
                                  />
                                </a>
                              ))}
                            </div>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        </div>
      </main>
      {editingTask && (
        <div className="task-modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget && !editSaving) setEditingTask(null);
        }}>
          <section className="task-edit-modal" role="dialog" aria-modal="true" aria-labelledby="edit-task-title">
            <div className="task-modal-heading">
              <div>
                <p className="eyebrow">TASK DETAILS</p>
                <h2 id="edit-task-title">Edit task</h2>
              </div>
              <button type="button" className="task-modal-close" onClick={() => setEditingTask(null)} disabled={editSaving} aria-label="Close edit task">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleUpdateTask}>
              <label className="task-field">
                <span>Task name</span>
                <input value={editTitle} onChange={(event) => setEditTitle(event.target.value)} maxLength={120} required autoFocus />
              </label>
              <label className="task-field">
                <span>Description <small>Optional</small></span>
                <textarea value={editDescription} onChange={(event) => setEditDescription(event.target.value)} maxLength={2000} rows={4} />
              </label>
              <label className="task-field">
                <span>Due date <small>Optional</small></span>
                <div className="task-date-input">
                  <CalendarDays size={17} />
                  <input type="date" value={editDueDate} onChange={(event) => setEditDueDate(event.target.value)} />
                </div>
              </label>
              <div className="task-select-grid">
                <label className="task-field">
                  <span>Priority</span>
                  <select value={editPriority} onChange={(event) => setEditPriority(event.target.value as TaskPriority)}>
                    {PRIORITIES.map((value) => <option key={value}>{value}</option>)}
                  </select>
                </label>
                <label className="task-field">
                  <span>Status</span>
                  <select value={editStatus} onChange={(event) => setEditStatus(event.target.value as TaskStatus)}>
                    {STATUSES.map((value) => <option key={value}>{value}</option>)}
                  </select>
                </label>
              </div>
              <div className="task-modal-actions">
                <button type="button" className="task-cancel-button" onClick={() => setEditingTask(null)} disabled={editSaving}>Cancel</button>
                <button type="submit" className="task-submit-button" disabled={editSaving || !editTitle.trim()}>
                  {editSaving ? <><LoaderCircle className="task-spin" size={17} /> Saving...</> : "Save changes"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
