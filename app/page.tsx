"use client";

import {
  closestCorners,
  DndContext,
  DragEndEvent,
  DragOverEvent,
  DragOverlay,
  DragStartEvent,
  PointerSensor,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Check,
  GripVertical,
  Moon,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Sun,
  Trash2,
  TimerReset,
} from "lucide-react";
import { FormEvent, useEffect, useState, useSyncExternalStore } from "react";

type ColumnId = "queued" | "active" | "completed";

type Task = {
  id: string;
  title: string;
  details: string;
  assignee: string;
  avatarColor: string;
  remainingSeconds: number;
  completedPomodoros: number;
  running: boolean;
};

type Board = Record<ColumnId, Task[]>;

const initialColumns: Record<ColumnId, string> = {
  queued: "Queued",
  active: "Active Sprint",
  completed: "Completed",
};

const initialBoard: Board = {
  queued: [
    {
      id: "task-auth",
      title: "Ship authentication flow",
      details: "Finish OAuth callbacks and session edge cases.",
      assignee: "Maya Chen",
      avatarColor: "#6366F1",
      remainingSeconds: 25 * 60,
      completedPomodoros: 2,
      running: false,
    },
    {
      id: "task-dashboard",
      title: "Design dashboard states",
      details: "Explore empty, loading, and success layouts.",
      assignee: "Leo Park",
      avatarColor: "#06B6D4",
      remainingSeconds: 25 * 60,
      completedPomodoros: 0,
      running: false,
    },
  ],
  active: [
    {
      id: "task-api",
      title: "Refactor billing API",
      details: "Extract invoice logic into isolated services.",
      assignee: "Noah Kim",
      avatarColor: "#10B981",
      remainingSeconds: 18 * 60 + 42,
      completedPomodoros: 3,
      running: true,
    },
  ],
  completed: [
    {
      id: "task-research",
      title: "Interview synthesis",
      details: "Summarize findings from the latest user calls.",
      assignee: "Iris Wong",
      avatarColor: "#A855F7",
      remainingSeconds: 25 * 60,
      completedPomodoros: 4,
      running: false,
    },
  ],
};

const columnAccent: Record<ColumnId, string> = {
  queued: "#6366F1",
  active: "#06B6D4",
  completed: "#10B981",
};

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${minutes.toString().padStart(2, "0")}:${remainder
    .toString()
    .padStart(2, "0")}`;
}

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function findColumn(board: Board, id: string): ColumnId | undefined {
  if (id in board) return id as ColumnId;
  return (Object.keys(board) as ColumnId[]).find((column) =>
    board[column].some((task) => task.id === id),
  );
}

function OverlayTaskCard({ task }: { task: Task }) {
  return (
    <article className="task-card task-card-overlay">
      <div className="card-topline">
        <div className="drag-handle" aria-hidden="true">
          <GripVertical size={15} />
        </div>
      </div>
      <h3>{task.title}</h3>
      <p className="task-details">{task.details}</p>
      <div className="assignee-row">
        <span
          className="avatar"
          style={{ "--avatar": task.avatarColor } as React.CSSProperties}
        >
          {initials(task.assignee)}
        </span>
        <span className="assignee-name">{task.assignee}</span>
      </div>
      <div className={`timer-panel ${task.running ? "timer-running" : ""}`}>
        <div className="timer-main">
          <TimerReset size={15} />
          <span className="timer-value">{formatTime(task.remainingSeconds)}</span>
        </div>
      </div>
    </article>
  );
}

function TaskCard({
  task,
  onToggle,
  onReset,
  onDelete,
}: {
  task: Task;
  onToggle?: (id: string) => void;
  onReset?: (id: string) => void;
  onDelete?: (id: string) => void;
}) {
  const sortable = useSortable({ id: task.id });
  const style = {
    transform: CSS.Transform.toString(sortable.transform),
    transition: sortable.transition,
  };

  return (
    <article
      ref={sortable.setNodeRef}
      style={style}
      className={`task-card ${sortable.isDragging ? "is-dragging" : ""}`}
      data-testid={`task-${task.id}`}
    >
      <div className="card-topline">
        <button
          className="drag-handle"
          aria-label={`Drag ${task.title}`}
          {...sortable.attributes}
          {...sortable.listeners}
        >
          <GripVertical size={15} />
        </button>
        {onDelete && (
          <button
            className="delete-button"
            aria-label={`Delete ${task.title}`}
            onClick={() => onDelete(task.id)}
          >
            <Trash2 size={14} />
          </button>
        )}
      </div>
      <h3>{task.title}</h3>
      <p className="task-details">{task.details}</p>

      <div className="assignee-row">
        <span
          className="avatar"
          style={{ "--avatar": task.avatarColor } as React.CSSProperties}
        >
          {initials(task.assignee)}
        </span>
        <span className="assignee-name">{task.assignee}</span>
      </div>

      <div className={`timer-panel ${task.running ? "timer-running" : ""}`}>
        <div className="timer-main">
          <TimerReset size={15} />
          <span className="timer-value" aria-label={`${formatTime(task.remainingSeconds)} remaining`}>
            {formatTime(task.remainingSeconds)}
          </span>
        </div>
        <div className="timer-actions">
          {onToggle && (
            <button
              className="timer-button"
              aria-label={task.running ? `Pause ${task.title}` : `Start ${task.title}`}
              onClick={() => onToggle(task.id)}
            >
              {task.running ? <Pause size={14} /> : <Play size={14} />}
            </button>
          )}
          {onReset && (
            <button
              className="timer-button"
              aria-label={`Reset ${task.title}`}
              onClick={() => onReset(task.id)}
            >
              <RotateCcw size={14} />
            </button>
          )}
        </div>
        <div className="pomodoro-count" aria-label={`${task.completedPomodoros} completed pomodoros`}>
          <Check size={12} />
          <span>{task.completedPomodoros}</span>
        </div>
      </div>
    </article>
  );
}

function BoardColumn({
  id,
  title,
  tasks,
  onRename,
  onToggle,
  onReset,
  onDelete,
  onAdd,
}: {
  id: ColumnId;
  title: string;
  tasks: Task[];
  onRename: (id: ColumnId, title: string) => void;
  onToggle: (id: string) => void;
  onReset: (id: string) => void;
  onDelete: (id: string) => void;
  onAdd: (id: ColumnId) => void;
}) {
  const [renaming, setRenaming] = useState(false);
  const [draft, setDraft] = useState(title);
  const { setNodeRef, isOver } = useDroppable({ id });

  function submitRename() {
    const next = draft.trim();
    if (next) onRename(id, next);
    else setDraft(title);
    setRenaming(false);
  }

  return (
    <section
      ref={setNodeRef}
      className={`board-column ${isOver ? "column-over" : ""}`}
      data-testid={`column-${id}`}
    >
      <header className="column-header">
        <div className="column-title-row">
          <span className="column-dot" style={{ background: columnAccent[id] }} />
          {renaming ? (
            <input
              className="column-title-input"
              aria-label={`Rename ${title}`}
              value={draft}
              autoFocus
              onChange={(event) => setDraft(event.target.value)}
              onBlur={submitRename}
              onKeyDown={(event) => {
                if (event.key === "Enter") submitRename();
                if (event.key === "Escape") {
                  setDraft(title);
                  setRenaming(false);
                }
              }}
            />
          ) : (
            <button
              className="column-title"
              onClick={() => setRenaming(true)}
              aria-label={`Rename ${title} column`}
            >
              {title}
            </button>
          )}
        </div>
        <span className="column-count">{tasks.length}</span>
      </header>

      <SortableContext items={tasks.map((task) => task.id)} strategy={verticalListSortingStrategy}>
        <div className="card-list">
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onToggle={onToggle}
              onReset={onReset}
              onDelete={onDelete}
            />
          ))}
        </div>
      </SortableContext>

      {id === "queued" && (
        <button className="add-task-button" onClick={() => onAdd(id)}>
          <Plus size={16} />
          Add task
        </button>
      )}
    </section>
  );
}

export default function Home() {
  const [board, setBoard] = useState<Board>(initialBoard);
  const [columns, setColumns] = useState(initialColumns);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const [activeId, setActiveId] = useState<string | null>(null);
  const [composerOpen, setComposerOpen] = useState(false);
  const [taskTitle, setTaskTitle] = useState("");
  const [taskDetails, setTaskDetails] = useState("");
  const [assignee, setAssignee] = useState("");
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setBoard((current) => {
        let changed = false;
        const next = { ...current };
        (Object.keys(next) as ColumnId[]).forEach((column) => {
          next[column] = next[column].map((task) => {
            if (!task.running) return task;
            changed = true;
            if (task.remainingSeconds <= 1) {
              return {
                ...task,
                running: false,
                remainingSeconds: 25 * 60,
                completedPomodoros: task.completedPomodoros + 1,
              };
            }
            return { ...task, remainingSeconds: task.remainingSeconds - 1 };
          });
        });
        return changed ? next : current;
      });
    }, 1000);
    return () => window.clearInterval(interval);
  }, []);

  function updateTask(taskId: string, updater: (task: Task) => Task) {
    setBoard((current) => {
      const next = { ...current };
      (Object.keys(next) as ColumnId[]).forEach((column) => {
        next[column] = next[column].map((task) =>
          task.id === taskId ? updater(task) : task,
        );
      });
      return next;
    });
  }

  function toggleTimer(taskId: string) {
    updateTask(taskId, (task) => ({ ...task, running: !task.running }));
  }

  function resetTimer(taskId: string) {
    updateTask(taskId, (task) => ({
      ...task,
      running: false,
      remainingSeconds: 25 * 60,
    }));
  }

  function deleteTask(taskId: string) {
    setBoard((current) => {
      const next = { ...current };
      (Object.keys(next) as ColumnId[]).forEach((column) => {
        next[column] = next[column].filter((task) => task.id !== taskId);
      });
      return next;
    });
  }

  function addTask(event: FormEvent) {
    event.preventDefault();
    if (!taskTitle.trim()) return;
    const person = assignee.trim() || "Unassigned";
    const task: Task = {
      id: `task-${Date.now()}`,
      title: taskTitle.trim(),
      details: taskDetails.trim() || "No additional notes",
      assignee: person,
      avatarColor: "#6366F1",
      remainingSeconds: 25 * 60,
      completedPomodoros: 0,
      running: false,
    };
    setBoard((current) => ({ ...current, queued: [task, ...current.queued] }));
    setTaskTitle("");
    setTaskDetails("");
    setAssignee("");
    setComposerOpen(false);
  }

  function handleDragStart(event: DragStartEvent) {
    setActiveId(String(event.active.id));
  }

  function handleDragOver(event: DragOverEvent) {
    const { active, over } = event;
    if (!over) return;
    const activeColumn = findColumn(board, String(active.id));
    const overColumn = findColumn(board, String(over.id));
    if (!activeColumn || !overColumn || activeColumn === overColumn) return;

    setBoard((current) => {
      const source = findColumn(current, String(active.id));
      const destination = findColumn(current, String(over.id));
      if (!source || !destination || source === destination) return current;
      const sourceItems = [...current[source]];
      const destinationItems = [...current[destination]];
      const sourceIndex = sourceItems.findIndex((task) => task.id === String(active.id));
      if (sourceIndex < 0) return current;
      const [moved] = sourceItems.splice(sourceIndex, 1);
      const overIndex = destinationItems.findIndex((task) => task.id === String(over.id));
      const insertIndex = overIndex >= 0 ? overIndex : destinationItems.length;
      destinationItems.splice(insertIndex, 0, moved);
      return {
        ...current,
        [source]: sourceItems,
        [destination]: destinationItems,
      };
    });
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    setActiveId(null);
    if (!over) return;
    const activeColumn = findColumn(board, String(active.id));
    const overColumn = findColumn(board, String(over.id));
    if (!activeColumn || !overColumn) return;

    setBoard((current) => {
      const source = findColumn(current, String(active.id));
      const destination = findColumn(current, String(over.id));
      if (!source || !destination) return current;
      if (source === destination) {
        const items = [...current[source]];
        const oldIndex = items.findIndex((task) => task.id === String(active.id));
        const newIndex = items.findIndex((task) => task.id === String(over.id));
        if (oldIndex < 0 || newIndex < 0) return current;
        return { ...current, [source]: arrayMove(items, oldIndex, newIndex) };
      }
      const destinationItems = [...current[destination]];
      const movedIndex = destinationItems.findIndex((task) => task.id === String(active.id));
      if (movedIndex < 0) return current;
      const targetIndex = destinationItems.findIndex((task) => task.id === String(over.id));
      if (targetIndex < 0) return current;
      return {
        ...current,
        [destination]: arrayMove(destinationItems, movedIndex, targetIndex),
      };
    });
  }

  const activeTask = activeId
    ? (Object.values(board).flat().find((task) => task.id === activeId) ?? null)
    : null;

  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark"><span /></div>
          <span>Focus</span>
        </div>
        <button
          className="theme-toggle"
          onClick={() => setTheme((current) => (current === "dark" ? "light" : "dark"))}
          aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
        >
          {theme === "dark" ? <Moon size={16} /> : <Sun size={16} />}
        </button>
      </header>

      {composerOpen && (
        <form className="task-composer" onSubmit={addTask}>
          <input
            aria-label="Task title"
            placeholder="Task title"
            value={taskTitle}
            onChange={(event) => setTaskTitle(event.target.value)}
            autoFocus
          />
          <input
            aria-label="Task details"
            placeholder="Short details"
            value={taskDetails}
            onChange={(event) => setTaskDetails(event.target.value)}
          />
          <input
            aria-label="Assigned person"
            placeholder="Assigned person"
            value={assignee}
            onChange={(event) => setAssignee(event.target.value)}
          />
          <div className="composer-actions">
            <button type="button" className="composer-cancel" onClick={() => setComposerOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="composer-submit">
              <Plus size={14} />
              Add task
            </button>
          </div>
        </form>
      )}

      {mounted ? <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragEnd={handleDragEnd}
        onDragCancel={() => setActiveId(null)}
      >
        <div className="board">
          {(Object.keys(initialColumns) as ColumnId[]).map((id) => (
            <BoardColumn
              key={id}
              id={id}
              title={columns[id]}
              tasks={board[id]}
              onRename={(columnId, title) =>
                setColumns((current) => ({ ...current, [columnId]: title }))
              }
              onToggle={toggleTimer}
              onReset={resetTimer}
              onDelete={deleteTask}
              onAdd={() => setComposerOpen(true)}
            />
          ))}
        </div>
        <DragOverlay>
          {activeTask ? (
            <OverlayTaskCard task={activeTask} />
          ) : null}
        </DragOverlay>
      </DndContext> : <div className="board" aria-label="Loading focus board" />}
    </main>
  );
}
