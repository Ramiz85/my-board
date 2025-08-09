import { useEffect, useMemo, useState } from "react";
import "./app.css";

/* LocalStorage helper */
function useLocal(key, init) {
  const [state, setState] = useState(() => {
    try {
      const s = localStorage.getItem(key);
      return s ? JSON.parse(s) : init;
    } catch {
      return init;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(state));
    } catch {}
  }, [key, state]);
  return [state, setState];
}

const initial = {
  title: "Week 1: Aug 11–17",
  goal:
    "Understand 1C schema, secure DB access, map tables to IFRS needs, run first test extract.",
  columns: [
    { id: "todo", name: "To Do" },
    { id: "doing", name: "In Progress" },
    { id: "done", name: "Done" },
  ],
  tasks: [
    {
      id: "t1",
      title: "Secure DB access (read-only) & env details",
      note:
        "Server/instance, DB name, driver, credentials, backup .bak sample if applicable.",
      column: "todo",
      checklist: [
        { id: "t1c1", text: "Confirm MSSQL vs Postgres", done: false },
        { id: "t1c2", text: "Get SERVER\\INSTANCE, DB, port", done: false },
        { id: "t1c3", text: "Create RO user (least privilege)", done: false },
        { id: "t1c4", text: ".bak sample path (if monthly restore flow)", done: false },
      ],
    },
    {
      id: "t2",
      title: "Inventory 1C schema (table map)",
      note:
        "List _Reference, _Document, _AccumRg, _InfoRg. Identify keys: _IDRRef, ...RRef, _Period, _Posted.",
      column: "todo",
      checklist: [
        { id: "t2c1", text: "Dump INFORMATION_SCHEMA.TABLES", done: false },
        { id: "t2c2", text: "Tag core dictionaries (goods, customers)", done: false },
        { id: "t2c3", text: "Tag registers for sales/receivables", done: false },
      ],
    },
  ],
};

function TaskCard({ task, onMove, onUpdate, onAddChecklist }) {
  const donePct = useMemo(() => {
    const total = task.checklist.length || 1;
    const done = task.checklist.filter((c) => c.done).length;
    return Math.round((done / total) * 100);
  }, [task.checklist]);

  return (
    <div className="card">
      <div className="colhead">
        <div style={{ fontWeight: 600 }}>{task.title}</div>
        <div style={{ display: "flex", gap: 6 }}>
          <button className="iconbtn" title="Left" onClick={() => onMove("left")}>◀</button>
          <button className="iconbtn" title="Right" onClick={() => onMove("right")}>▶</button>
        </div>
      </div>

      <div className="progress">Progress: {donePct}%</div>

      <div style={{ marginTop: 8, display: "flex", flexDirection: "column", gap: 6 }}>
        {task.checklist.map((c) => (
          <div key={c.id} className="check" style={{ justifyContent: "space-between", width: "100%" }}>
            <label style={{ display: "flex", gap: 8, flex: 1 }}>
              <input
                type="checkbox"
                checked={c.done}
                onChange={() => {
                  const next = task.checklist.map((x) =>
                    x.id === c.id ? { ...x, done: !x.done } : x
                  );
                  onUpdate({ ...task, checklist: next });
                }}
              />
              <span
                style={{
                  textDecoration: c.done ? "line-through" : "none",
                  color: c.done ? "#777" : "#222",
                }}
              >
                {c.text}
              </span>
            </label>
            <button
              className="iconbtn"
              title="Remove"
              onClick={() => {
                const next = task.checklist.filter((x) => x.id !== c.id);
                onUpdate({ ...task, checklist: next });
              }}
            >
              🗑
            </button>
          </div>
        ))}

        <div style={{ textAlign: "right" }}>
          <button className="iconbtn" onClick={onAddChecklist}>+ add checklist</button>
        </div>
      </div>

      <div style={{ marginTop: 8 }}>
        <details>
          <summary style={{ cursor: "pointer", fontSize: 12, color: "#0a58ca" }}>Add/View notes</summary>
          <textarea
            value={task.note || ""}
            onChange={(e) => onUpdate({ ...task, note: e.target.value })}
            rows={4}
            className="note"
            placeholder="Write any context, decisions, links, or blockers..."
          />
        </details>
      </div>
    </div>
  );
}

export default function App() {
  const [data, setData] = useLocal("board-week1", initial);

  // MODAL state (prompt əvəzinə)
  const [modal, setModal] = useState({ open: false, title: "", onSubmit: null });
  const [modalValue, setModalValue] = useState("");

  const addTask = () => {
    setModal({
      open: true,
      title: "New task title",
      onSubmit: (value) => {
        if (!value?.trim()) return;
        const id = `t${Date.now()}`;
        setData((d) => ({
          ...d,
          tasks: [...d.tasks, { id, title: value.trim(), note: "", column: "todo", checklist: [] }],
        }));
      },
    });
    setModalValue("");
  };

  const addChecklist = (taskId) => {
    setModal({
      open: true,
      title: "Checklist item",
      onSubmit: (value) => {
        if (!value?.trim()) return;
        setData((d) => ({
          ...d,
          tasks: d.tasks.map((t) =>
            t.id === taskId
              ? { ...t, checklist: [...t.checklist, { id: `${taskId}-${Date.now()}`, text: value.trim(), done: false }] }
              : t
          ),
        }));
      },
    });
    setModalValue("");
  };

  const moveTask = (id, dir) => {
    setData((d) => {
      const order = d.columns.map((c) => c.id);
      const t = d.tasks.find((x) => x.id === id);
      const i = order.indexOf(t.column);
      const ni = dir === "left" ? Math.max(0, i - 1) : Math.min(order.length - 1, i + 1);
      const nextCol = order[ni];
      return { ...d, tasks: d.tasks.map((x) => (x.id === id ? { ...x, column: nextCol } : x)) };
    });
  };

  const updateTask = (upd) => {
    setData((d) => ({ ...d, tasks: d.tasks.map((t) => (t.id === upd.id ? upd : t)) }));
  };

  const clearDone = () => {
    if (!confirm("Move fully completed tasks to Done?")) return;
    setData((d) => ({
      ...d,
      tasks: d.tasks.map((t) => {
        const all = t.checklist.length > 0 && t.checklist.every((c) => c.done);
        return all ? { ...t, column: "done" } : t;
      }),
    }));
  };

  return (
    <div className="container">
      <div className="header">
        <div>
          <h1 className="title">{data.title}</h1>
          <div className="goal">Goal: {data.goal}</div>
        </div>
        <div className="kpi">
          <button className="btn btn--primary" onClick={addTask}>+ Add Task</button>
          <button className="btn" onClick={clearDone}>✓ Move completed to Done</button>
        </div>
      </div>

      <div className="board">
        {data.columns.map((col) => (
          <div key={col.id} className="card">
            <div className="colhead">
              <div style={{ fontWeight: 600 }}>{col.name}</div>
              <div style={{ fontSize: 12, color: "#666" }}>
                {data.tasks.filter((t) => t.column === col.id).length} tasks
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
              {data.tasks
                .filter((t) => t.column === col.id)
                .map((t) => (
                  <TaskCard
                    key={t.id}
                    task={t}
                    onMove={(dir) => moveTask(t.id, dir)}
                    onUpdate={updateTask}
                    onAddChecklist={() => addChecklist(t.id)}
                  />
                ))}
            </div>
          </div>
        ))}
      </div>

      {/* Modal (prompt əvəzinə) */}
      {modal.open && (
        <div style={{
          position:"fixed", inset:0, background:"rgba(0,0,0,.35)",
          display:"flex", alignItems:"center", justifyContent:"center", zIndex:9999
        }}>
          <div style={{ background:"#fff", borderRadius:12, padding:16, width:360, boxShadow:"0 10px 30px rgba(0,0,0,.2)" }}>
            <div style={{ fontWeight:700, marginBottom:10 }}>{modal.title}</div>
            <input
              autoFocus
              value={modalValue}
              onChange={(e)=>setModalValue(e.target.value)}
              onKeyDown={(e)=>{ if(e.key==="Enter"){ modal.onSubmit?.(modalValue); setModal({open:false,title:"",onSubmit:null}); } }}
              placeholder="Type and press Enter"
              style={{ width:"100%", border:"1px solid #ddd", borderRadius:8, padding:"8px 10px", marginBottom:12 }}
            />
            <div style={{ display:"flex", justifyContent:"flex-end", gap:8 }}>
              <button className="btn" onClick={()=>setModal({open:false,title:"",onSubmit:null})}>Cancel</button>
              <button className="btn btn--primary" onClick={()=>{ modal.onSubmit?.(modalValue); setModal({open:false,title:"",onSubmit:null}); }}>
                Add
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
