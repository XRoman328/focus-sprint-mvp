"use client";

import {
  closestCorners,
  DndContext,
  DragEndEvent,
  DragOverEvent,
  DragOverlay,
  DragStartEvent,
  KeyboardSensor,
  PointerSensor,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { SortableContext, useSortable, verticalListSortingStrategy, arrayMove } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Check,
  ChevronRight,
  GripVertical,
  Moon,
  Pause,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Sun,
  TimerReset,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import { FormEvent, PointerEvent as ReactPointerEvent, useEffect, useState, useSyncExternalStore } from "react";

type ColumnId = "queued" | "active" | "completed";
type Priority = "Critical" | "High" | "Normal";
type Task = {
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
};
type Board = Record<ColumnId, Task[]>;

const initialColumns: Record<ColumnId, string> = {
  queued: "Queued",
  active: "Active Sprint",
  completed: "Completed",
};

const initialBoard: Board = {
  queued: [
    { id:"task-auth", title:"Ship authentication flow", details:"Finish OAuth callbacks and session edge cases.", assignee:"Maya Chen", avatarColor:"#6366F1", priority:"Critical", durationMinutes:25, remainingSeconds:25*60, completedPomodoros:2, targetPomodoros:4, running:false },
    { id:"task-dashboard", title:"Design dashboard states", details:"Explore empty, loading, and success layouts.", assignee:"Leo Park", avatarColor:"#06B6D4", priority:"High", durationMinutes:25, remainingSeconds:25*60, completedPomodoros:0, targetPomodoros:3, running:false },
  ],
  active: [
    { id:"task-api", title:"Refactor billing API", details:"Extract invoice logic into isolated services.", assignee:"Noah Kim", avatarColor:"#10B981", priority:"High", durationMinutes:25, remainingSeconds:18*60+42, completedPomodoros:3, targetPomodoros:5, running:false },
  ],
  completed: [
    { id:"task-research", title:"Interview synthesis", details:"Summarize findings from the latest user calls.", assignee:"Iris Wong", avatarColor:"#A855F7", priority:"Normal", durationMinutes:25, remainingSeconds:25*60, completedPomodoros:4, targetPomodoros:4, running:false },
  ],
};

const columnAccent: Record<ColumnId, string> = { queued:"#6366F1", active:"#06B6D4", completed:"#10B981" };

function formatTime(seconds:number) {
  const minutes = Math.floor(seconds/60);
  const remainder = seconds%60;
  return `${minutes.toString().padStart(2,"0")}:${remainder.toString().padStart(2,"0")}`;
}

function initials(name:string) {
  return name.split(" ").map((part)=>part[0]).join("").slice(0,2).toUpperCase();
}

function findColumn(board:Board,id:string):ColumnId|undefined {
  if (id in board) return id as ColumnId;
  return (Object.keys(board) as ColumnId[]).find((column)=>board[column].some((task)=>task.id===id));
}

function allTasks(board:Board) {
  return (Object.keys(board) as ColumnId[]).flatMap((column)=>board[column]);
}

function OverlayTaskCard({task}:{task:Task}) {
  return (
    <article className={`task-card task-card-overlay ${task.running?"task-running":""}`}>
      <div className="card-topline"><GripVertical size={15}/><span className={`priority priority-${task.priority.toLowerCase()}`}>{task.priority}</span></div>
      <h3>{task.title}</h3>
      <p className="task-details">{task.details}</p>
      <div className="timer-value-large">{formatTime(task.remainingSeconds)}</div>
    </article>
  );
}

function TaskCard({
  task,onToggle,onReset,onDelete,onEdit,onPreset,onComplete,
}:{
  task:Task;
  onToggle:(id:string)=>void;
  onReset:(id:string)=>void;
  onDelete:(id:string)=>void;
  onEdit:(task:Task)=>void;
  onPreset:(id:string,minutes:number)=>void;
  onComplete:(id:string)=>void;
}) {
  const sortable = useSortable({id:task.id});
  const style = { transform:CSS.Transform.toString(sortable.transform), transition:sortable.transition };

  function handlePointerMove(event:ReactPointerEvent<HTMLElement>) {
    if (sortable.isDragging) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX-rect.left)/rect.width-.5;
    const y = (event.clientY-rect.top)/rect.height-.5;
    event.currentTarget.style.setProperty("--rx", `${-y*3}deg`);
    event.currentTarget.style.setProperty("--ry", `${x*4}deg`);
  }

  function handlePointerLeave(event:ReactPointerEvent<HTMLElement>) {
    event.currentTarget.style.setProperty("--rx","0deg");
    event.currentTarget.style.setProperty("--ry","0deg");
  }

  return (
    <article
      ref={sortable.setNodeRef}
      style={style}
      className={`task-card ${sortable.isDragging?"is-dragging":""} ${task.running?"task-running":""}`}
      data-testid={`task-${task.id}`}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <div className="card-topline">
        <button className="drag-handle" aria-label={`Drag ${task.title}`} {...sortable.attributes} {...sortable.listeners}><GripVertical size={15}/></button>
        <div className="card-actions">
          <button className="icon-button" aria-label={`Edit ${task.title}`} onClick={()=>onEdit(task)}><Pencil size={13}/></button>
          <button className="delete-button" aria-label={`Delete ${task.title}`} onClick={()=>onDelete(task.id)}><Trash2 size={14}/></button>
        </div>
      </div>
      <div className="title-row">
        <h3>{task.title}</h3>
        <span className={`priority priority-${task.priority.toLowerCase()}`}>{task.priority}</span>
      </div>
      <p className="task-details">{task.details}</p>
      <div className="assignee-row">
        <span className="avatar" style={{"--avatar":task.avatarColor} as React.CSSProperties}>{initials(task.assignee)}</span>
        <span className="assignee-name">{task.assignee}</span>
      </div>
      <div className="progress-row">
        <div className="progress-track"><span style={{width:`${Math.min(100,(task.completedPomodoros/task.targetPomodoros)*100)}%`}}/></div>
        <span className="progress-count">{task.completedPomodoros} / {task.targetPomodoros}</span>
      </div>
      <div className={`timer-panel ${task.running?"timer-running":""}`}>
        <div className="timer-main">
          {task.running?<span className="live-pulse"/>:<TimerReset size={14}/>}
          <span className="timer-value" aria-label={`${formatTime(task.remainingSeconds)} remaining`}>{formatTime(task.remainingSeconds)}</span>
        </div>
        <div className="timer-actions">
          <button className="timer-button" aria-label={task.running?`Pause ${task.title}`:`Start ${task.title}`} onClick={()=>onToggle(task.id)}>
            {task.running?<Pause size={13}/>:<Play size={13}/>}
          </button>
          <button className="timer-button" aria-label={`Reset ${task.title}`} onClick={()=>onReset(task.id)}><RotateCcw size={13}/></button>
          <button className="complete-button" aria-label={`Complete block ${task.title}`} onClick={()=>onComplete(task.id)}><Check size={13}/></button>
        </div>
      </div>
      <div className="preset-row" aria-label="Timer presets">
        {[25,50,5].map((minutes)=>(
          <button key={minutes} className={task.durationMinutes===minutes?"preset active":"preset"} onClick={()=>onPreset(task.id,minutes)}>{minutes}m</button>
        ))}
      </div>
    </article>
  );
}

function BoardColumn({
  id,title,tasks,onRename,onToggle,onReset,onDelete,onEdit,onPreset,onComplete,onAdd,
}:{
  id:ColumnId;title:string;tasks:Task[];
  onRename:(id:ColumnId,title:string)=>void;
  onToggle:(id:string)=>void;onReset:(id:string)=>void;onDelete:(id:string)=>void;
  onEdit:(task:Task)=>void;onPreset:(id:string,minutes:number)=>void;onComplete:(id:string)=>void;
  onAdd:(id:ColumnId)=>void;
}) {
  const [renaming,setRenaming]=useState(false);
  const [draft,setDraft]=useState(title);
  const {setNodeRef,isOver}=useDroppable({id});
  const completed=tasks.reduce((sum,task)=>sum+task.completedPomodoros,0);
  const target=tasks.reduce((sum,task)=>sum+task.targetPomodoros,0);

  function submitRename() {
    const next=draft.trim();
    if(next) onRename(id,next); else setDraft(title);
    setRenaming(false);
  }

  return (
    <section ref={setNodeRef} className={`board-column ${isOver?"column-over":""}`} data-testid={`column-${id}`}>
      <header className="column-header">
        <div className="column-title-row">
          <span className="column-dot" style={{background:columnAccent[id]}}/>
          {renaming?(
            <input className="column-title-input" aria-label={`Rename ${title}`} value={draft} autoFocus
              onChange={(event)=>setDraft(event.target.value)}
              onBlur={submitRename}
              onKeyDown={(event)=>{if(event.key==="Enter")submitRename();if(event.key==="Escape"){setDraft(title);setRenaming(false)}}}/>
          ):(
            <button className="column-title" onClick={()=>setRenaming(true)} aria-label={`Rename ${title} column`}>{title}</button>
          )}
        </div>
        <div className="column-metrics"><span>{tasks.length}</span><span>{completed}/{target}</span></div>
      </header>
      <SortableContext items={tasks.map((task)=>task.id)} strategy={verticalListSortingStrategy}>
        <div className="card-list">
          {tasks.map((task)=>(
            <TaskCard key={task.id} task={task} onToggle={onToggle} onReset={onReset} onDelete={onDelete} onEdit={onEdit} onPreset={onPreset} onComplete={onComplete}/>
          ))}
        </div>
      </SortableContext>
      {id==="queued"&&<button className="add-task-button" onClick={()=>onAdd(id)}><Plus size={15}/>Add task</button>}
    </section>
  );
}

export default function Home() {
  const [board,setBoard]=useState<Board>(initialBoard);
  const [columns,setColumns]=useState(initialColumns);
  const [theme,setTheme]=useState<"dark"|"light">("dark");
  const mounted=useSyncExternalStore(()=>()=>{},()=>true,()=>false);
  const [activeId,setActiveId]=useState<string|null>(null);
  const [editorTask,setEditorTask]=useState<Task|null>(null);
  const [editorOpen,setEditorOpen]=useState(false);
  const [draft,setDraft]=useState({title:"",details:"",assignee:"",priority:"Normal" as Priority,duration:"25",target:"3"});
  const sensors=useSensors(
    useSensor(PointerSensor,{activationConstraint:{distance:6}}),
    useSensor(KeyboardSensor),
  );

  useEffect(()=>{document.documentElement.dataset.theme=theme},[theme]);
  useEffect(()=>{
    const interval=window.setInterval(()=>{
      setBoard((current)=>{
        let changed=false;
        const next={...current};
        (Object.keys(next) as ColumnId[]).forEach((column)=>{
          next[column]=next[column].map((task)=>{
            if(!task.running)return task;
            changed=true;
            if(task.remainingSeconds<=1){
              return {...task,running:false,remainingSeconds:task.durationMinutes*60,completedPomodoros:task.completedPomodoros+1};
            }
            return {...task,remainingSeconds:task.remainingSeconds-1};
          });
        });
        return changed?next:current;
      });
    },1000);
    return()=>window.clearInterval(interval);
  },[]);

  const tasks=allTasks(board);
  const runningTask=tasks.find((task)=>task.running);
  const completedTotal=tasks.reduce((sum,task)=>sum+task.completedPomodoros,0);

  function updateTask(taskId:string,updater:(task:Task)=>Task) {
    setBoard((current)=>{
      const next={...current};
      (Object.keys(next) as ColumnId[]).forEach((column)=>{
        next[column]=next[column].map((task)=>task.id===taskId?updater(task):task);
      });
      return next;
    });
  }

  function toggleTimer(taskId:string) {
    setBoard((current)=>{
      const next={...current};
      (Object.keys(next) as ColumnId[]).forEach((column)=>{
        next[column]=next[column].map((task)=>task.id===taskId?{...task,running:!task.running}:runningTask&&task.running?{...task,running:false}:task);
      });
      return next;
    });
  }

  function resetTimer(taskId:string){updateTask(taskId,(task)=>({...task,running:false,remainingSeconds:task.durationMinutes*60}))}
  function presetTimer(taskId:string,minutes:number){updateTask(taskId,(task)=>({...task,running:false,durationMinutes:minutes,remainingSeconds:minutes*60}))}
  function completeBlock(taskId:string){updateTask(taskId,(task)=>({...task,running:false,completedPomodoros:task.completedPomodoros+1,remainingSeconds:task.durationMinutes*60}))}
  function deleteTask(taskId:string){setBoard((current)=>{const next={...current};(Object.keys(next) as ColumnId[]).forEach((column)=>{next[column]=next[column].filter((task)=>task.id!==taskId)});return next})}

  function openNewEditor() {
    setEditorTask(null);
    setDraft({title:"",details:"",assignee:"",priority:"Normal",duration:"25",target:"3"});
    setEditorOpen(true);
  }

  function openEditEditor(task:Task) {
    setEditorTask(task);
    setDraft({title:task.title,details:task.details,assignee:task.assignee,priority:task.priority,duration:String(task.durationMinutes),target:String(task.targetPomodoros)});
    setEditorOpen(true);
  }

  function saveTask(event:FormEvent) {
    event.preventDefault();
    if(!draft.title.trim())return;
    const duration=Math.max(1,Number(draft.duration)||25);
    const target=Math.max(1,Number(draft.target)||1);
    if(editorTask){
      updateTask(editorTask.id,(task)=>({...task,title:draft.title.trim(),details:draft.details.trim(),assignee:draft.assignee.trim()||"Unassigned",priority:draft.priority,durationMinutes:duration,targetPomodoros:target,remainingSeconds:task.id===editorTask.id?duration*60:task.remainingSeconds}));
    }else{
      const task:Task={id:`task-${Date.now()}`,title:draft.title.trim(),details:draft.details.trim()||"No additional notes",assignee:draft.assignee.trim()||"Unassigned",avatarColor:"#6366F1",priority:draft.priority,durationMinutes:duration,remainingSeconds:duration*60,completedPomodoros:0,targetPomodoros:target,running:false};
      setBoard((current)=>({...current,queued:[task,...current.queued]}));
    }
    setEditorOpen(false);
  }

  function handleDragStart(event:DragStartEvent){setActiveId(String(event.active.id))}
  function handleDragOver(event:DragOverEvent){
    const {active,over}=event;if(!over)return;
    setBoard((current)=>{
      const source=findColumn(current,String(active.id));const destination=findColumn(current,String(over.id));
      if(!source||!destination||source===destination)return current;
      const sourceItems=[...current[source]];const destinationItems=[...current[destination]];
      const sourceIndex=sourceItems.findIndex((task)=>task.id===String(active.id));if(sourceIndex<0)return current;
      const [moved]=sourceItems.splice(sourceIndex,1);const overIndex=destinationItems.findIndex((task)=>task.id===String(over.id));
      destinationItems.splice(overIndex>=0?overIndex:destinationItems.length,0,moved);
      return {...current,[source]:sourceItems,[destination]:destinationItems};
    });
  }
  function handleDragEnd(event:DragEndEvent){
    const {active,over}=event;setActiveId(null);if(!over)return;
    setBoard((current)=>{
      const source=findColumn(current,String(active.id));const destination=findColumn(current,String(over.id));
      if(!source||!destination)return current;
      if(source===destination){
        const items=[...current[source]];const oldIndex=items.findIndex((task)=>task.id===String(active.id));const newIndex=items.findIndex((task)=>task.id===String(over.id));
        if(oldIndex<0||newIndex<0)return current;return {...current,[source]:arrayMove(items,oldIndex,newIndex)};
      }
      const destinationItems=[...current[destination]];const movedIndex=destinationItems.findIndex((task)=>task.id===String(active.id));const targetIndex=destinationItems.findIndex((task)=>task.id===String(over.id));
      if(movedIndex<0||targetIndex<0)return current;return {...current,[destination]:arrayMove(destinationItems,movedIndex,targetIndex)};
    });
  }

  const activeTask=activeId?tasks.find((task)=>task.id===activeId)??null:null;

  return (
    <main className="app-shell">
      <header className="status-bar">
        <div className="brand"><div className="brand-mark"><Zap size={13}/></div><span>Focus</span></div>
        <div className="running-banner">
          {runningTask?<>
            <span className="live-pulse"/>
            <div><span className="banner-label">In focus</span><strong>{runningTask.title}</strong></div>
            <span className="banner-time">{formatTime(runningTask.remainingSeconds)}</span>
            <button aria-label={`Pause ${runningTask.title}`} onClick={()=>toggleTimer(runningTask.id)}><Pause size={13}/></button>
            <button aria-label={`Add pomodoro to ${runningTask.title}`} onClick={()=>completeBlock(runningTask.id)}><Plus size={13}/><span>Pomodoro</span></button>
          </>:<>
            <span className="live-pulse idle"/>
            <div><span className="banner-label">Focus status</span><strong>No timer running</strong></div>
          </>}
        </div>
        <div className="header-actions">
          <div className="session-count"><span>Session</span><strong>{completedTotal}</strong></div>
          <button className="add-primary" onClick={openNewEditor}><Plus size={15}/>Add task</button>
          <button className="theme-toggle" onClick={()=>setTheme((current)=>current==="dark"?"light":"dark")} aria-label={`Switch to ${theme==="dark"?"light":"dark"} mode`}>
            {theme==="dark"?<Moon size={16}/>:<Sun size={16}/>}
          </button>
        </div>
      </header>

      {mounted?<DndContext sensors={sensors} collisionDetection={closestCorners} onDragStart={handleDragStart} onDragOver={handleDragOver} onDragEnd={handleDragEnd} onDragCancel={()=>setActiveId(null)}>
        <div className="board">
          {(Object.keys(initialColumns) as ColumnId[]).map((id)=>(
            <BoardColumn key={id} id={id} title={columns[id]} tasks={board[id]} onRename={(columnId,title)=>setColumns((current)=>({...current,[columnId]:title}))}
              onToggle={toggleTimer} onReset={resetTimer} onDelete={deleteTask} onEdit={openEditEditor} onPreset={presetTimer} onComplete={completeBlock} onAdd={()=>openNewEditor()}/>
          ))}
        </div>
        <DragOverlay>{activeTask?<OverlayTaskCard task={activeTask}/>:null}</DragOverlay>
      </DndContext>:<div className="board" aria-label="Loading focus board"/>}

      {editorOpen&&(
        <div className="editor-backdrop" role="presentation" onMouseDown={(event)=>{if(event.target===event.currentTarget)setEditorOpen(false)}}>
          <aside className="task-editor" role="dialog" aria-modal="true" aria-label={editorTask?"Edit task":"Add task"}>
            <header><div><span className="editor-eyebrow">{editorTask?"Task editor":"New focus task"}</span><h2>{editorTask?"Edit task":"Add task"}</h2></div><button className="editor-close" aria-label="Close editor" onClick={()=>setEditorOpen(false)}><X size={18}/></button></header>
            <form onSubmit={saveTask}>
              <label>Title<input aria-label="Task title" value={draft.title} onChange={(event)=>setDraft((current)=>({...current,title:event.target.value}))} autoFocus/></label>
              <label>Notes<textarea aria-label="Task details" value={draft.details} onChange={(event)=>setDraft((current)=>({...current,details:event.target.value}))}/></label>
              <label>Assigned person<input aria-label="Assigned person" value={draft.assignee} onChange={(event)=>setDraft((current)=>({...current,assignee:event.target.value}))}/></label>
              <div className="editor-grid">
                <label>Priority<select aria-label="Priority" value={draft.priority} onChange={(event)=>setDraft((current)=>({...current,priority:event.target.value as Priority}))}><option>Critical</option><option>High</option><option>Normal</option></select></label>
                <label>Duration<select aria-label="Duration" value={draft.duration} onChange={(event)=>setDraft((current)=>({...current,duration:event.target.value}))}><option value="25">25 minutes</option><option value="50">50 minutes</option><option value="5">5 minutes</option></select></label>
                <label>Target blocks<input aria-label="Target pomodoros" type="number" min="1" max="99" value={draft.target} onChange={(event)=>setDraft((current)=>({...current,target:event.target.value}))}/></label>
              </div>
              <footer><button type="button" className="editor-cancel" onClick={()=>setEditorOpen(false)}>Cancel</button><button type="submit" className="editor-save"><ChevronRight size={15}/>Save task</button></footer>
            </form>
          </aside>
        </div>
      )}
    </main>
  );
}
