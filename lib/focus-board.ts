import type { SupabaseClient } from "@supabase/supabase-js";

export const columnIds = ["queued", "active", "completed"] as const;
export type ColumnId = (typeof columnIds)[number];
export type Priority = "Critical" | "High" | "Normal";

export type Task = {
  id: string;
  title: string;
  details: string;
  assignee: string;
  avatarColor: string;
  priority: Priority;
  durationMinutes: number;
  remainingSeconds: number;
  completedPomodoros: number;
  targetPomodoros: number;
  running: boolean;
  timerStartedAt: string | null;
};

export type Board = Record<ColumnId, Task[]>;
export type ColumnTitles = Record<ColumnId, string>;

export const initialColumns: ColumnTitles = {
  queued: "Queued",
  active: "Active Sprint",
  completed: "Completed",
};

export function emptyBoard(): Board {
  return { queued: [], active: [], completed: [] };
}

type TaskRow = {
  id: string;
  title: string;
  details: string;
  assignee: string;
  avatar_color: string;
  priority: Priority;
  duration_minutes: number;
  remaining_seconds: number;
  completed_pomodoros: number;
  target_pomodoros: number;
  is_running: boolean;
  timer_started_at: string | null;
  column_id: ColumnId;
  position: number;
};

type ColumnRow = {
  column_id: ColumnId;
  title: string;
};

function mapTask(row: TaskRow, now: number): Task {
  const task: Task = {
    id: row.id,
    title: row.title,
    details: row.details,
    assignee: row.assignee,
    avatarColor: row.avatar_color,
    priority: row.priority,
    durationMinutes: row.duration_minutes,
    remainingSeconds: row.remaining_seconds,
    completedPomodoros: row.completed_pomodoros,
    targetPomodoros: row.target_pomodoros,
    running: row.is_running && row.timer_started_at !== null,
    timerStartedAt: row.is_running ? row.timer_started_at : null,
  };

  if (!task.running || !task.timerStartedAt) {
    return task;
  }

  const elapsedSeconds = Math.max(
    0,
    Math.floor((now - Date.parse(task.timerStartedAt)) / 1000),
  );
  if (elapsedSeconds < task.remainingSeconds) {
    return task;
  }

  return {
    ...task,
    running: false,
    timerStartedAt: null,
    remainingSeconds: task.durationMinutes * 60,
    completedPomodoros: task.completedPomodoros + 1,
  };
}

export async function loadFocusBoard(
  client: SupabaseClient,
  userId: string,
): Promise<{ board: Board; columns: ColumnTitles }> {
  const [taskResult, columnResult] = await Promise.all([
    client
      .from("tasks")
      .select(
        "id,title,details,assignee,avatar_color,priority,duration_minutes,remaining_seconds,completed_pomodoros,target_pomodoros,is_running,timer_started_at,column_id,position",
      )
      .eq("user_id", userId)
      .order("position", { ascending: true }),
    client
      .from("board_columns")
      .select("column_id,title")
      .eq("user_id", userId),
  ]);

  if (taskResult.error) {
    throw new Error(`Could not load tasks: ${taskResult.error.message}`);
  }
  if (columnResult.error) {
    throw new Error(`Could not load board columns: ${columnResult.error.message}`);
  }

  const board = emptyBoard();
  for (const row of (taskResult.data ?? []) as TaskRow[]) {
    if (columnIds.includes(row.column_id)) {
      board[row.column_id].push(mapTask(row, Date.now()));
    }
  }

  const columns = { ...initialColumns };
  for (const row of (columnResult.data ?? []) as ColumnRow[]) {
    if (columnIds.includes(row.column_id)) {
      columns[row.column_id] = row.title;
    }
  }

  return { board, columns };
}

export async function saveFocusBoard(
  client: SupabaseClient,
  userId: string,
  board: Board,
  columns: ColumnTitles,
): Promise<void> {
  const columnRows = columnIds.map((columnId) => ({
    user_id: userId,
    column_id: columnId,
    title: columns[columnId],
  }));
  const columnResult = await client
    .from("board_columns")
    .upsert(columnRows, { onConflict: "user_id,column_id" });
  if (columnResult.error) {
    throw new Error(`Could not save board columns: ${columnResult.error.message}`);
  }

  const taskRows = columnIds.flatMap((columnId) =>
    board[columnId].map((task, position) => ({
      id: task.id,
      user_id: userId,
      title: task.title,
      details: task.details,
      assignee: task.assignee,
      avatar_color: task.avatarColor,
      priority: task.priority,
      duration_minutes: task.durationMinutes,
      remaining_seconds: task.remainingSeconds,
      completed_pomodoros: task.completedPomodoros,
      target_pomodoros: task.targetPomodoros,
      is_running: task.running,
      timer_started_at: task.running ? task.timerStartedAt : null,
      column_id: columnId,
      position,
    })),
  );

  if (taskRows.length > 0) {
    const taskResult = await client.from("tasks").upsert(taskRows);
    if (taskResult.error) {
      throw new Error(`Could not save tasks: ${taskResult.error.message}`);
    }
  }

  let deleteQuery = client.from("tasks").delete().eq("user_id", userId);
  if (taskRows.length > 0) {
    const ids = taskRows.map((task) => task.id);
    deleteQuery = deleteQuery.not("id", "in", `(${ids.join(",")})`);
  }
  const deleteResult = await deleteQuery;
  if (deleteResult.error) {
    throw new Error(`Could not remove deleted tasks: ${deleteResult.error.message}`);
  }
}

export function getRemainingSeconds(task: Task, now: number): number {
  if (!task.running || !task.timerStartedAt) {
    return task.remainingSeconds;
  }

  const elapsedSeconds = Math.max(
    0,
    Math.floor((now - Date.parse(task.timerStartedAt)) / 1000),
  );
  return Math.max(0, task.remainingSeconds - elapsedSeconds);
}
