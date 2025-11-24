import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Trash2, GripVertical, CheckCircle2, Circle, Clock, Pencil, X, ChevronDown, FileText, ChevronLeft, ChevronRight, Download, Upload, RotateCcw, Pin, Maximize2, MoreHorizontal, Target, Check, Menu, Settings } from "lucide-react";
import { ThemeProvider } from "@/components/theme-provider";
import { SettingsView } from "@/components/SettingsView";
import './index.css';

const extractTags = (text) => {
  if (!text) return [];
  const matches = text.match(/#[\wäöüÄÖÜß]+/g);
  return matches ? Array.from(new Set(matches.map(t => t.toUpperCase()))) : [];
};

const getTagColor = (tag) => {
  const colors = [
    'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
    'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
    'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
    'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300',
    'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300',
    'bg-pink-100 text-pink-800 dark:bg-pink-900/30 dark:text-pink-300',
    'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-300',
  ];
  let hash = 0;
  for (let i = 0; i < tag.length; i++) {
    hash = tag.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
};

function App() {
  const [tasks, setTasks] = useState([]);
  const [view, setView] = useState('daily'); // 'daily' or 'weekly'
  const [editingTask, setEditingTask] = useState(null); // Task being edited
  const [alwaysOnTop, setAlwaysOnTop] = useState(() => {
    const saved = localStorage.getItem('alwaysOnTop');
    return saved === 'true';
  });
  const [lastBackup, setLastBackup] = useState(() => localStorage.getItem('lastBackup'));
  const [lastRestore, setLastRestore] = useState(() => localStorage.getItem('lastRestore'));
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeFilters, setActiveFilters] = useState([]);
  const [isFilterDropdownOpen, setIsFilterDropdownOpen] = useState(false);

  // --- Data Persistence ---
  useEffect(() => {
    const loadData = async () => {
      if (window.electronAPI) {
        const data = await window.electronAPI.readData();
        if (data && data.tasks) {
          setTasks(data.tasks);
        }
      }
    };
    loadData();
  }, []);

  useEffect(() => {
    if (window.electronAPI) {
      window.electronAPI.saveData({ tasks });
    }
  }, [tasks]);

  // --- Always on Top ---
  useEffect(() => {
    if (window.electronAPI && window.electronAPI.toggleAlwaysOnTop) {
      window.electronAPI.toggleAlwaysOnTop(alwaysOnTop);
    }
  }, [alwaysOnTop]);

  const toggleAlwaysOnTop = () => {
    const newValue = !alwaysOnTop;
    setAlwaysOnTop(newValue);
    localStorage.setItem('alwaysOnTop', newValue.toString());
  };

  // --- Task Management ---
  const onDragEnd = (result) => {
    const { destination, source, draggableId } = result;

    if (!destination) return;

    if (
      destination.droppableId === source.droppableId &&
      destination.index === source.index
    ) {
      return;
    }

    const movedTask = tasks.find(t => t.id.toString() === draggableId);
    if (!movedTask) return;

    if (source.droppableId !== destination.droppableId) {
      // Move to different column
      moveTask(movedTask.id, destination.droppableId);
    } else {
      // Reorder within same column
      reorderTasks(source.droppableId, source.index, destination.index);
    }
  };

  const addTask = (text, status = 'todo') => {
    const now = new Date().toISOString();
    const statusTasks = tasks.filter(t => t.status === status);
    const maxOrder = statusTasks.length > 0 ? Math.max(...statusTasks.map(t => t.order || 0)) : 0;

    const newTask = {
      id: Date.now(),
      text,
      description: '',
      status,
      order: maxOrder + 1,
      date: now,
      history: [{
        timestamp: now,
        action: 'created',
        status: status,
        text: text
      }]
    };
    setTasks([...tasks, newTask]);
  };

  const moveTask = (id, newStatus) => {
    setTasks(tasks.map(t => {
      if (t.id === id) {
        const now = new Date().toISOString();
        const historyEntry = {
          timestamp: now,
          action: 'status_changed',
          oldStatus: t.status,
          newStatus: newStatus
        };
        return {
          ...t,
          status: newStatus,
          completedAt: newStatus === 'done' ? now : (newStatus === 'todo' ? null : t.completedAt),
          history: [...(t.history || []), historyEntry]
        };
      }
      return t;
    }));
  };

  const deleteTask = (id) => {
    setTasks(tasks.map(t => {
      if (t.id === id) {
        const now = new Date().toISOString();
        const historyEntry = {
          timestamp: now,
          action: 'deleted'
        };
        return {
          ...t,
          deleted: true,
          deletedAt: now,
          history: [...(t.history || []), historyEntry]
        };
      }
      return t;
    }));
  };

  const restoreTask = (id) => {
    setTasks(tasks.map(t => {
      if (t.id === id && t.deleted) {
        const now = new Date().toISOString();
        const historyEntry = {
          timestamp: now,
          action: 'restored'
        };
        return {
          ...t,
          deleted: false,
          deletedAt: null,
          history: [...(t.history || []), historyEntry]
        };
      }
      return t;
    }));
  };

  const updateTask = (id, updates) => {
    setTasks(tasks.map(t => {
      if (t.id === id) {
        const now = new Date().toISOString();
        const historyEntry = {
          timestamp: now,
          action: 'edited',
          changes: updates
        };
        return {
          ...t,
          ...updates,
          history: [...(t.history || []), historyEntry]
        };
      }
      return t;
    }));
  };

  const reorderTasks = (status, sourceIndex, destIndex) => {
    const statusTasks = tasks.filter(t => t.status === status).sort((a, b) => (a.order || 0) - (b.order || 0));
    const [removed] = statusTasks.splice(sourceIndex, 1);
    statusTasks.splice(destIndex, 0, removed);

    // Update order for all tasks in this status
    const updatedTasks = tasks.map(t => {
      if (t.status === status) {
        const newIndex = statusTasks.findIndex(st => st.id === t.id);
        return { ...t, order: newIndex };
      }
      return t;
    });

    setTasks(updatedTasks);
  };

  const deferTask = (id, status) => {
    const statusTasks = tasks.filter(t => t.status === status).sort((a, b) => (a.order || 0) - (b.order || 0));
    const currentIndex = statusTasks.findIndex(t => t.id === id);
    if (currentIndex === -1) return;

    // Move to end
    reorderTasks(status, currentIndex, statusTasks.length - 1);
  };

  // --- Derived State ---
  const isToday = (dateString) => {
    if (!dateString) return false;
    const date = new Date(dateString);
    const today = new Date();
    return date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear();
  };

  const getAllTags = () => {
    const allTags = new Set();
    tasks.filter(t => !t.deleted).forEach(task => {
      const taskTags = [...extractTags(task.text), ...extractTags(task.description || '')];
      taskTags.forEach(tag => allTags.add(tag));
    });
    return Array.from(allTags).sort();
  };

  const filterTasks = (taskList) => {
    if (activeFilters.length === 0) return taskList;
    return taskList.filter(task => {
      const taskTags = [...extractTags(task.text), ...extractTags(task.description || '')];
      return activeFilters.some(filter => taskTags.includes(filter));
    });
  };

  const todoTasks = filterTasks(tasks.filter(t => t.status === 'todo' && !t.deleted).sort((a, b) => (a.order || 0) - (b.order || 0)));
  const waitTasks = filterTasks(tasks.filter(t => t.status === 'wait' && !t.deleted).sort((a, b) => (a.order || 0) - (b.order || 0)));
  const doneTasks = filterTasks(tasks.filter(t => t.status === 'done' && isToday(t.completedAt) && !t.deleted).sort((a, b) => (a.order || 0) - (b.order || 0)));

  return (
    <ThemeProvider defaultTheme="dark" storageKey="work-diary-theme">
      <div className="flex flex-col h-screen bg-background text-foreground overflow-hidden">
        {/* Header */}
        {view === 'focus' ? (
          <div className="w-full flex items-center justify-between px-2 md:px-6 h-14 border-b border-border/40 bg-card/50 backdrop-blur-sm titlebar-drag shrink-0">
            <div className="flex items-center gap-2 no-drag">
              <Button
                variant={alwaysOnTop ? "secondary" : "ghost"}
                size="sm"
                className="h-7 w-7 p-0 shrink-0"
                onClick={toggleAlwaysOnTop}
                title={alwaysOnTop ? "Lösen" : "Anheften"}
              >
                <Pin className={`w-3 h-3 transition-transform duration-300 ${alwaysOnTop ? 'rotate-45 fill-current' : ''}`} />
              </Button>
            </div>
            <div className="no-drag mr-32 md:mr-36">
              <Button
                variant="ghost"
                size="icon"
                className="h-7 w-7 text-muted-foreground hover:text-foreground"
                onClick={() => setView('daily')}
                title="Fokus beenden"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>
        ) : (
          <div className="w-full flex flex-col md:flex-row md:items-center md:justify-between px-2 md:px-6 py-2 md:py-0 md:h-14 shrink-0 titlebar-drag bg-background/50 backdrop-blur-sm border-b border-border/40 gap-2 md:gap-0">
            {/* First row: Pin + Title + Date */}
            <div className="flex items-center gap-2 md:gap-4 min-w-0">
              {/* Pin Button */}
              <Button
                variant={alwaysOnTop ? "secondary" : "ghost"}
                size="sm"
                className="h-7 w-7 p-0 no-drag shrink-0"
                onClick={toggleAlwaysOnTop}
                title={alwaysOnTop ? "Fenster nicht mehr im Vordergrund halten" : "Fenster im Vordergrund halten"}
              >
                <Pin className={`w-3 h-3 ${alwaysOnTop ? 'fill-current' : ''}`} />
              </Button>

              <h1 className="text-lg md:text-xl font-bold tracking-tight shrink-0">Work Diary</h1>
              <p className="text-xs md:text-sm text-muted-foreground border-l border-border/50 pl-2 md:pl-4 truncate hidden sm:block">{new Date().toLocaleDateString('de-DE', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</p>
            </div>

            {/* Second row: All buttons */}
            <div className="flex gap-2 items-center justify-between md:justify-end no-drag w-full md:w-auto">
              <div className="flex gap-2 items-center">
                {/* Backup Buttons */}
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs px-2"
                  onClick={() => {
                    const dataStr = JSON.stringify({ tasks, exportDate: new Date().toISOString() }, null, 2);
                    const dataBlob = new Blob([dataStr], { type: 'application/json' });
                    const url = URL.createObjectURL(dataBlob);
                    const link = document.createElement('a');
                    link.href = url;
                    link.download = `work-diary-backup-${new Date().toISOString().split('T')[0]}.json`;
                    link.click();
                    URL.revokeObjectURL(url);

                    const now = new Date().toISOString();
                    setLastBackup(now);
                    localStorage.setItem('lastBackup', now);
                  }}
                  title={lastBackup ? `Letztes Backup: ${new Date(lastBackup).toLocaleString('de-DE')}` : "Backup erstellen"}
                >
                  <Download className="w-3 h-3 mr-1" />
                  Backup
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs px-2"
                  onClick={() => {
                    const input = document.createElement('input');
                    input.type = 'file';
                    input.accept = '.json';
                    input.onchange = (e) => {
                      const file = e.target.files[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onload = (event) => {
                          try {
                            const data = JSON.parse(event.target.result);
                            if (data.tasks && Array.isArray(data.tasks)) {
                              setTasks(data.tasks);
                              const now = new Date().toISOString();
                              setLastRestore(now);
                              localStorage.setItem('lastRestore', now);
                            }
                          } catch (error) {
                            console.error('Error loading backup:', error);
                          }
                        };
                        reader.readAsText(file);
                      }
                    };
                    input.click();
                  }}
                  title={lastRestore ? `Zuletzt geladen: ${new Date(lastRestore).toLocaleString('de-DE')}` : "Backup laden"}
                >
                  <Upload className="w-3 h-3 mr-1" />
                  Laden
                </Button>
              </div>

              {/* Settings Button */}
              <Button
                variant={view === 'settings' ? "secondary" : "ghost"}
                size="icon"
                className="h-7 w-7 text-muted-foreground hover:text-foreground mr-2"
                onClick={() => setView('settings')}
                title="Einstellungen"
              >
                <Settings className="w-4 h-4" />
              </Button>

              {/* View Toggle - Desktop */}
              <div className="hidden md:flex gap-2 bg-muted/50 p-1 rounded-lg shrink-0 mr-36">
                <Button
                  variant={view === 'daily' ? "secondary" : "ghost"}
                  size="sm"
                  className="h-7 text-xs px-2 md:px-3"
                  onClick={() => setView('daily')}
                >
                  Heute
                </Button>
                <Button
                  variant={view === 'weekly' ? "secondary" : "ghost"}
                  size="sm"
                  className="h-7 text-xs px-2 md:px-3"
                  onClick={() => setView('weekly')}
                >
                  Woche
                </Button>
                <Button
                  variant={view === 'history' ? "secondary" : "ghost"}
                  size="sm"
                  className="h-7 text-xs px-2 md:px-3"
                  onClick={() => setView('history')}
                >
                  Verlauf
                </Button>

              </div>

              {/* View Toggle - Mobile */}
              <div className="md:hidden flex items-center justify-end w-full">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                >
                  <Menu className="w-3 h-3 mr-2" />
                  {view === 'daily' ? 'Heute' : view === 'weekly' ? 'Woche' : view === 'history' ? 'Verlauf' : view === 'settings' ? 'Einstellungen' : 'Fokus'}
                </Button>

                {isMobileMenuOpen && createPortal(
                  <>
                    <div className="fixed inset-0 z-[9990] bg-black/20 backdrop-blur-[1px]" onClick={() => setIsMobileMenuOpen(false)} />
                    <div className="fixed top-12 right-2 w-40 bg-background border border-border rounded-md shadow-2xl z-[9999] flex flex-col p-1 animate-in fade-in zoom-in duration-200">
                      <Button
                        variant={view === 'daily' ? "secondary" : "ghost"}
                        size="sm"
                        className="justify-start h-9"
                        onClick={() => { setView('daily'); setIsMobileMenuOpen(false); }}
                      >
                        Heute
                      </Button>
                      <Button
                        variant={view === 'weekly' ? "secondary" : "ghost"}
                        size="sm"
                        className="justify-start h-9"
                        onClick={() => { setView('weekly'); setIsMobileMenuOpen(false); }}
                      >
                        Woche
                      </Button>
                      <Button
                        variant={view === 'history' ? "secondary" : "ghost"}
                        size="sm"
                        className="justify-start h-9"
                        onClick={() => { setView('history'); setIsMobileMenuOpen(false); }}
                      >
                        Verlauf
                      </Button>

                      <Button
                        variant={view === 'settings' ? "secondary" : "ghost"}
                        size="sm"
                        className="justify-start h-9"
                        onClick={() => { setView('settings'); setIsMobileMenuOpen(false); }}
                      >
                        <Settings className="w-3 h-3 mr-2" />
                        Einstellungen
                      </Button>
                    </div>
                  </>,
                  document.body
                )}
              </div>
            </div>
          </div>
        )}

        {/* Main Content */}
        <div className="flex-1 flex flex-col p-2 md:p-6 gap-2 md:gap-6 min-h-0 overflow-hidden">
          {view === 'daily' ? (
            <>
              {/* Filter Bar */}
              {getAllTags().length > 0 && (
                <>
                  {/* Mobile: Dropdown Button */}
                  <div className="md:hidden relative shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-8 text-xs w-full justify-between"
                      onClick={() => setIsFilterDropdownOpen(!isFilterDropdownOpen)}
                    >
                      <span>
                        {activeFilters.length > 0
                          ? `${activeFilters.length} Filter aktiv`
                          : 'Filter'}
                      </span>
                      <ChevronDown className={`w-3 h-3 ml-2 transition-transform ${isFilterDropdownOpen ? 'rotate-180' : ''}`} />
                    </Button>

                    {isFilterDropdownOpen && createPortal(
                      <>
                        <div className="fixed inset-0 z-[9990]" onClick={() => setIsFilterDropdownOpen(false)} />
                        <div className="fixed left-2 right-2 top-32 bg-background border border-border rounded-md shadow-2xl z-[9999] p-3 animate-in fade-in zoom-in duration-200 max-h-[60vh] overflow-y-auto">
                          <div className="flex flex-wrap gap-2">
                            {getAllTags().map(tag => (
                              <button
                                key={tag}
                                onClick={() => {
                                  if (activeFilters.includes(tag)) {
                                    setActiveFilters(activeFilters.filter(t => t !== tag));
                                  } else {
                                    setActiveFilters([...activeFilters, tag]);
                                  }
                                }}
                                className={`
                                  text-xs px-2.5 py-1.5 rounded-full whitespace-nowrap transition-all border
                                  ${activeFilters.includes(tag)
                                    ? 'bg-primary text-primary-foreground border-primary'
                                    : 'bg-muted/50 text-muted-foreground border-transparent hover:bg-muted hover:text-foreground'
                                  }
                                `}
                              >
                                {tag.replace(/^#/, '').toUpperCase()}
                              </button>
                            ))}
                          </div>
                          {activeFilters.length > 0 && (
                            <button
                              onClick={() => {
                                setActiveFilters([]);
                                setIsFilterDropdownOpen(false);
                              }}
                              className="mt-3 w-full text-xs px-2.5 py-1.5 rounded-md transition-all border border-destructive/30 text-destructive hover:bg-destructive/10"
                            >
                              <X className="w-3 h-3 inline mr-1" />
                              Alle Filter zurücksetzen
                            </button>
                          )}
                        </div>
                      </>,
                      document.body
                    )}
                  </div>

                  {/* Desktop: Horizontal Chips */}
                  <div className="hidden md:flex gap-2 overflow-x-auto pb-0 show-scrollbar shrink-0">
                    {getAllTags().map(tag => (
                      <button
                        key={tag}
                        onClick={() => {
                          if (activeFilters.includes(tag)) {
                            setActiveFilters(activeFilters.filter(t => t !== tag));
                          } else {
                            setActiveFilters([...activeFilters, tag]);
                          }
                        }}
                        className={`
                          text-xs px-2.5 py-1 rounded-full whitespace-nowrap transition-all border
                          ${activeFilters.includes(tag)
                            ? 'bg-primary text-primary-foreground border-primary'
                            : 'bg-muted/50 text-muted-foreground border-transparent hover:bg-muted hover:text-foreground'
                          }
                        `}
                      >
                        {tag.replace(/^#/, '').toUpperCase()}
                      </button>
                    ))}
                    {activeFilters.length > 0 && (
                      <button
                        onClick={() => setActiveFilters([])}
                        className="text-xs px-2.5 py-1 rounded-full whitespace-nowrap transition-all border border-destructive/30 text-destructive hover:bg-destructive/10"
                      >
                        <X className="w-3 h-3 inline mr-1" />
                        Reset
                      </button>
                    )}
                  </div>
                </>
              )}

              <DragDropContext onDragEnd={onDragEnd}>
                <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-3 md:gap-6 min-h-0 overflow-y-auto md:overflow-hidden pr-0 md:pr-2">
                  <Column
                    title="To Do"
                    tasks={todoTasks}
                    status="todo"
                    onAdd={addTask}
                    onDelete={deleteTask}
                    onEdit={updateTask}
                    onOpen={setEditingTask}
                    onTagClick={(tag) => {
                      if (activeFilters.includes(tag)) {
                        setActiveFilters(activeFilters.filter(t => t !== tag));
                      } else {
                        setActiveFilters([...activeFilters, tag]);
                      }
                    }}
                    icon={<Circle className="w-4 h-4" />}
                    headerAction={
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6 -mr-2 text-muted-foreground hover:text-primary"
                        onClick={() => setView('focus')}
                        title="Fokus-Modus starten"
                      >
                        <Target className="w-3 h-3" />
                      </Button>
                    }
                  />
                  <Column
                    title="Done"
                    tasks={doneTasks}
                    status="done"
                    onAdd={addTask}
                    onDelete={deleteTask}
                    onEdit={updateTask}
                    onOpen={setEditingTask}
                    onTagClick={(tag) => {
                      if (activeFilters.includes(tag)) {
                        setActiveFilters(activeFilters.filter(t => t !== tag));
                      } else {
                        setActiveFilters([...activeFilters, tag]);
                      }
                    }}
                    icon={<CheckCircle2 className="w-4 h-4 text-green-500" />}
                  />
                  <Column
                    title="Wait"
                    tasks={waitTasks}
                    status="wait"
                    onAdd={addTask}
                    onDelete={deleteTask}
                    onEdit={updateTask}
                    onOpen={setEditingTask}
                    onTagClick={(tag) => {
                      if (activeFilters.includes(tag)) {
                        setActiveFilters(activeFilters.filter(t => t !== tag));
                      } else {
                        setActiveFilters([...activeFilters, tag]);
                      }
                    }}
                    icon={<Clock className="w-4 h-4 text-orange-500" />}
                  />
                </div>
              </DragDropContext>
            </>
          ) : view === 'weekly' ? (
            <WeeklyView tasks={tasks} onTaskClick={setEditingTask} />
          ) : view === 'focus' ? (
            <FocusView
              tasks={tasks}
              onComplete={(id) => moveTask(id, 'done')}
              onWait={(id) => moveTask(id, 'wait')}
              onDefer={(id) => deferTask(id, 'todo')}
              onUpdate={updateTask}
              onClose={() => setView('daily')}
            />
          ) : view === 'settings' ? (
            <SettingsView />
          ) : (
            <HistoryView tasks={tasks} onRestore={restoreTask} />
          )}
        </div>

        {/* Edit Drawer */}
        <EditDrawer
          task={editingTask}
          onClose={() => setEditingTask(null)}
          onSave={(id, updates) => {
            updateTask(id, updates);
            setEditingTask(null);
          }}
          onDelete={(id) => {
            deleteTask(id);
            setEditingTask(null);
          }}
          onStatusChange={(id, status) => {
            moveTask(id, status);
            setEditingTask(null);
          }}
        />
      </div>
    </ThemeProvider>
  );
}

// --- Sub-Components ---

function Column({ title, tasks, status, onAdd, onDelete, onEdit, onOpen, icon, headerAction, onTagClick }) {
  const [inputValue, setInputValue] = useState('');

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && inputValue.trim()) {
      onAdd(inputValue, status);
      setInputValue('');
    }
  };

  return (
    <Card className="flex flex-col h-auto md:h-full overflow-hidden border-border/50 bg-card/50 shrink-0">
      <CardHeader className="p-3 md:p-4 pb-2 border-b border-border/40 flex flex-row items-center justify-between space-y-0">
        <div className="flex items-center gap-2 font-semibold">
          {icon}
          {title}
        </div>
        <div className="flex items-center gap-2">
          {headerAction}
          <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
            {tasks.length}
          </span>
        </div>
      </CardHeader>

      <Droppable droppableId={status}>
        {(provided, snapshot) => (
          <CardContent
            ref={provided.innerRef}
            {...provided.droppableProps}
            className={`flex-1 overflow-y-auto p-2 md:p-4 space-y-3 transition-colors ${snapshot.isDraggingOver ? 'bg-accent/50' : ''}`}
          >
            {tasks.map((task, index) => (
              <Draggable key={task.id} draggableId={task.id.toString()} index={index}>
                {(provided, snapshot) => (
                  <TaskCard
                    task={task}
                    onDelete={onDelete}
                    onEdit={onEdit}
                    onOpen={onOpen}
                    onTagClick={onTagClick}
                    provided={provided}
                    isDragging={snapshot.isDragging}
                  />
                )}
              </Draggable>
            ))}
            {provided.placeholder}
          </CardContent>
        )}
      </Droppable>

      <div className="p-2 md:p-4 border-t border-border/40 bg-muted/20">
        <Input
          placeholder="+ Neue Aufgabe..."
          className="bg-background/50 border-border/50"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyDown}
        />
      </div>
    </Card >
  );
}

function TaskCard({ task, onDelete, onEdit, onOpen, provided, isDragging, onTagClick }) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [isEditingDescription, setIsEditingDescription] = useState(false);
  const [editTitle, setEditTitle] = useState(task.text);
  const [editDescription, setEditDescription] = useState(task.description || '');
  const hasDescription = task.description && task.description.trim() !== '';
  const tags = [...extractTags(task.text), ...extractTags(task.description)];

  const removeTags = (text) => text.replace(/#[\wäöüÄÖÜß]+/g, '').trim();

  const handleTitleSave = () => {
    if (editTitle.trim() && editTitle !== task.text) {
      onEdit(task.id, { text: editTitle.trim() });
    }
    setIsEditingTitle(false);
  };

  const handleDescriptionSave = () => {
    if (editDescription !== task.description) {
      onEdit(task.id, { description: editDescription });
    }
    setIsEditingDescription(false);
  };

  const handleTitleKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      handleTitleSave();
    } else if (e.key === 'Escape') {
      setEditTitle(task.text);
      setIsEditingTitle(false);
    }
  };

  const handleDescriptionKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      e.stopPropagation();
      handleDescriptionSave();
    } else if (e.key === 'Escape') {
      setEditDescription(task.description || '');
      setIsEditingDescription(false);
    }
  };

  return (
    <div
      ref={provided.innerRef}
      {...provided.draggableProps}
      className={`
                relative group flex flex-col rounded-md border bg-card text-card-foreground shadow-sm transition-all
                ${isDragging ? 'shadow-xl ring-2 ring-primary z-50 rotate-2 scale-105' : 'hover:border-primary/50'}
            `}
      style={provided.draggableProps.style}
    >
      {/* Main Task Row */}
      <div className="flex items-start justify-between p-3">
        <div className="flex gap-3 items-start flex-1 min-w-0">
          <div {...provided.dragHandleProps}>
            <GripVertical className="w-4 h-4 text-muted-foreground/50 mt-1 opacity-0 group-hover:opacity-100 transition-opacity cursor-grab" />
          </div>
          <div
            className="flex-1 flex items-center gap-2"
            onClick={() => hasDescription && !isEditingTitle && setIsExpanded(!isExpanded)}
          >
            {isEditingTitle ? (
              <Input
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                onBlur={handleTitleSave}
                onKeyDown={handleTitleKeyDown}
                className="h-7 text-sm flex-1"
                autoFocus
                onClick={(e) => e.stopPropagation()}
              />
            ) : (
              <>
                <span
                  className="text-sm leading-relaxed cursor-text"
                  onDoubleClick={(e) => {
                    e.stopPropagation();
                    setEditTitle(task.text);
                    setIsEditingTitle(true);
                  }}
                >
                  {removeTags(task.text) || <span className="text-muted-foreground italic">Kein Titel</span>}
                  {hasDescription && !isEditingTitle && (
                    <MoreHorizontal className="inline w-3 h-3 ml-1 text-muted-foreground/50" />
                  )}
                </span>
                {tags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {tags.map((tag, index) => (
                      <span
                        key={index}
                        onClick={(e) => {
                          e.stopPropagation();
                          onTagClick && onTagClick(tag);
                        }}
                        className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${getTagColor(tag)} cursor-pointer hover:opacity-80 transition-opacity`}
                      >
                        {tag.replace(/^#/, '').toUpperCase()}
                      </span>
                    ))}
                  </div>
                )}
              </>
            )}
            {hasDescription && !isEditingTitle && (
              <div onClick={(e) => { e.stopPropagation(); setIsExpanded(!isExpanded); }} className="cursor-pointer p-1 hover:bg-muted rounded">
                {/* Invisible hit area for expanding if clicking the dots wasn't enough, but dots are inside span now */}
                {/* Actually, let's keep the chevron but make it very subtle or remove it as requested. 
                      User said: "vllt suptiller mit einem ... icon direct hinter dem titel?"
                      So I put it in the span above. I will remove the old indicator block.
                  */}
              </div>
            )}
          </div>
          <div className="flex items-center opacity-0 group-hover:opacity-100 transition-opacity">
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 text-muted-foreground hover:text-primary"
              onClick={(e) => {
                e.stopPropagation();
                onOpen(task);
              }}
            >
              <Maximize2 className="w-3 h-3" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6 text-muted-foreground hover:text-destructive"
              onClick={(e) => {
                e.stopPropagation();
                onDelete(task.id);
              }}
            >
              <Trash2 className="w-3 h-3" />
            </Button>
          </div>
        </div>
      </div>

      {/* Expandable Description */}
      {
        hasDescription && isExpanded && (
          <div className="px-3 pb-3 pt-0 border-t border-border/30 mt-1">
            {isEditingDescription ? (
              <Textarea
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                onBlur={handleDescriptionSave}
                onKeyDown={handleDescriptionKeyDown}
                className="text-xs mt-2 min-h-[60px]"
                autoFocus
                placeholder="Beschreibung (Markdown unterstützt)..."
              />
            ) : (
              <div
                className="text-xs text-muted-foreground leading-relaxed mt-2 prose prose-sm prose-invert max-w-none markdown-content cursor-text"
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  setEditDescription(task.description || '');
                  setIsEditingDescription(true);
                }}
              >
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {task.description}
                </ReactMarkdown>
              </div>
            )}
          </div>
        )
      }
    </div >
  );
}

function WeeklyView({ tasks, onTaskClick }) {
  const [weekOffset, setWeekOffset] = useState(0); // 0 = current week, -1 = last week, etc.

  const getWeekNumber = (d) => {
    d = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
    var yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
    var weekNo = Math.ceil((((d - yearStart) / 86400000) + 1) / 7);
    return weekNo;
  }

  const currentWeek = getWeekNumber(new Date());

  // Get start of week with offset
  const getStartOfWeek = (offset = 0) => {
    const now = new Date();
    const day = now.getDay();
    const diff = now.getDate() - day + (day === 0 ? -6 : 1); // adjust when day is sunday
    const startOfCurrentWeek = new Date(now.setDate(diff));
    startOfCurrentWeek.setDate(startOfCurrentWeek.getDate() + (offset * 7));
    return startOfCurrentWeek;
  };

  const startOfWeek = getStartOfWeek(weekOffset);
  const displayWeek = getWeekNumber(startOfWeek);

  // Create array of weekdays
  const weekdays = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
  const weekdaysFull = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];

  // Group tasks by weekday
  const tasksByDay = weekdays.map((day, index) => {
    const dayDate = new Date(startOfWeek);
    dayDate.setDate(startOfWeek.getDate() + index);

    const dayTasks = tasks.filter(t => {
      if (t.status !== 'done' || !t.completedAt || t.deleted) return false;
      const completedDate = new Date(t.completedAt);
      return completedDate.toDateString() === dayDate.toDateString();
    });

    return {
      day,
      fullDay: weekdaysFull[index],
      date: dayDate,
      tasks: dayTasks
    };
  });

  const doneCount = tasks.filter(t => t.status === 'done' && t.completedAt && !t.deleted && getWeekNumber(new Date(t.completedAt)) === currentWeek).length;
  const waitCount = tasks.filter(t => t.status === 'wait' && !t.deleted).length;
  const todoCount = tasks.filter(t => t.status === 'todo' && !t.deleted).length;

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-2xl font-bold tracking-tight">Wochenübersicht (KW {displayWeek})</h2>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setWeekOffset(weekOffset - 1)}
          >
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setWeekOffset(0)}
            disabled={weekOffset === 0}
          >
            Heute
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setWeekOffset(weekOffset + 1)}
          >
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-3xl text-green-500">{doneCount}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium">Erledigt</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-3xl text-orange-500">{waitCount}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium">Wartend</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-3xl text-muted-foreground">{todoCount}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium">Offen</p>
          </CardContent>
        </Card>
      </div>

      {/* Weekday Columns */}
      <div className="flex-1 grid grid-cols-1 md:grid-cols-7 gap-2 md:gap-3 min-h-0 overflow-hidden">
        {tasksByDay.map((dayData, index) => {
          const isToday = dayData.date.toDateString() === new Date().toDateString();

          return (
            <Card key={index} className={`flex flex-col overflow-hidden ${isToday ? 'bg-primary/10 border-primary shadow-sm' : ''}`}>
              <CardHeader className="p-3 pb-2 border-b border-border/40">
                <div className="text-center">
                  <div className={`text-xs font-semibold ${isToday ? 'text-primary' : 'text-muted-foreground'}`}>
                    {dayData.day}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {dayData.date.getDate()}.{dayData.date.getMonth() + 1}
                  </div>
                </div>
                <div className="text-center mt-1">
                  <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">
                    {dayData.tasks.length}
                  </span>
                </div>
              </CardHeader>
              <CardContent className="flex-1 overflow-y-auto p-2 space-y-2">
                {dayData.tasks.map(task => (
                  <div
                    key={task.id}
                    className="p-2 rounded bg-muted/50 border border-border/30 hover:bg-muted transition-colors cursor-pointer"
                    onClick={() => onTaskClick(task)}
                  >
                    <p className="text-xs leading-relaxed line-clamp-3">{task.text}</p>
                  </div>
                ))}
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function FocusView({ tasks, onComplete, onWait, onDefer, onUpdate, onClose }) {
  const todoTasks = tasks.filter(t => t.status === 'todo' && !t.deleted).sort((a, b) => (a.order || 0) - (b.order || 0));
  const currentTask = todoTasks[0];

  if (!currentTask) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-center animate-in fade-in zoom-in duration-500">
        <div className="bg-green-100 dark:bg-green-900/20 p-6 rounded-full mb-6">
          <Check className="w-12 h-12 text-green-600 dark:text-green-400" />
        </div>
        <h2 className="text-3xl font-bold mb-2">Alles geschafft!</h2>
        <p className="text-muted-foreground max-w-md mb-8">
          Keine offenen Aufgaben mehr. Genieß deinen Feierabend oder füge neue Aufgaben hinzu.
        </p>
        <Button onClick={onClose} variant="outline">
          Fokus beenden
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full max-w-5xl mx-auto w-full animate-in slide-in-from-bottom-4 duration-500">
      <div className="w-full flex-none text-center mb-6">
        <span className="text-sm font-medium text-muted-foreground uppercase tracking-widest mb-2 block">
          Aktueller Fokus
        </span>
        <h1 className="text-3xl md:text-4xl font-bold leading-tight">
          {currentTask.text}
        </h1>
      </div>

      <div className="flex-1 w-full bg-card border border-border/50 rounded-lg p-4 md:p-6 shadow-sm mb-4 md:mb-6 flex flex-col min-h-0">
        <Textarea
          value={currentTask.description || ''}
          onChange={(e) => onUpdate(currentTask.id, { description: e.target.value })}
          placeholder="Notizen zur Aufgabe..."
          className="flex-1 bg-transparent border-none focus-visible:ring-0 resize-none text-base p-0 leading-relaxed"
        />
      </div>

      <div className="flex-none flex flex-wrap gap-4 justify-center mb-2">
        <Button
          size="lg"
          variant="outline"
          className="h-12 px-6 text-base"
          onClick={() => onDefer(currentTask.id)}
        >
          <RotateCcw className="w-4 h-4 mr-2" />
          Später
        </Button>
        <Button
          size="lg"
          variant="outline"
          className="h-12 px-6 text-base"
          onClick={() => onWait(currentTask.id)}
        >
          <Clock className="w-4 h-4 mr-2" />
          Warten
        </Button>
        <Button
          size="lg"
          className="h-12 px-8 text-base bg-green-600 hover:bg-green-700 text-white"
          onClick={() => onComplete(currentTask.id)}
        >
          <CheckCircle2 className="w-5 h-5 mr-2" />
          Erledigt
        </Button>
      </div>

      <div className="flex-none text-center text-sm text-muted-foreground">
        Noch {todoTasks.length - 1} weitere Aufgaben in der Warteschlange
      </div>
    </div>
  );
}

function EditDrawer({ task, onClose, onSave, onDelete, onStatusChange }) {
  const [editText, setEditText] = useState('');
  const [editDescription, setEditDescription] = useState('');

  useEffect(() => {
    if (task) {
      setEditText(task.text);
      setEditDescription(task.description || '');
    }
  }, [task]);

  const handleSave = () => {
    if (editText.trim()) {
      onSave(task.id, {
        text: editText.trim(),
        description: editDescription.trim()
      });
    }
  };

  const handleKeyDown = (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      e.preventDefault();
      handleSave();
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  if (!task) return null;

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity duration-300 z-40 ${task ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={onClose}
      />

      {/* Drawer */}
      <div
        className={`fixed top-0 right-0 h-full w-full md:w-96 bg-card border-l border-border shadow-2xl z-50 transition-transform duration-300 ease-out ${task ? 'translate-x-0' : 'translate-x-full'}`}
      >
        <div className="flex flex-col h-full">
          {/* Header */}
          <div className="p-6 border-b border-border/40">
            <h2 className="text-lg font-semibold">Aufgabe bearbeiten</h2>
          </div>

          {/* Content */}
          <div className="flex-1 p-6 overflow-y-auto">
            <div className="space-y-6">
              <div>
                <label className="text-sm font-medium text-muted-foreground mb-2 block">
                  Titel
                </label>
                <Input
                  value={editText}
                  onChange={(e) => setEditText(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Aufgabe eingeben..."
                  className="w-full"
                  autoFocus
                />
              </div>

              <div>
                <label className="text-sm font-medium text-muted-foreground mb-2 block">
                  Status
                </label>
                <div className="flex gap-2">
                  <Button
                    variant={task.status === 'todo' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => onStatusChange(task.id, 'todo')}
                    className="flex-1"
                  >
                    <Circle className="w-3 h-3 mr-2" />
                    To Do
                  </Button>
                  <Button
                    variant={task.status === 'wait' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => onStatusChange(task.id, 'wait')}
                    className="flex-1"
                  >
                    <Clock className="w-3 h-3 mr-2" />
                    Wait
                  </Button>
                  <Button
                    variant={task.status === 'done' ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => onStatusChange(task.id, 'done')}
                    className="flex-1"
                  >
                    <CheckCircle2 className="w-3 h-3 mr-2" />
                    Done
                  </Button>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-muted-foreground mb-2 block">
                  Beschreibung
                </label>
                <Textarea
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Markdown verwenden: **fett**, *kursiv*, # Überschrift, - Liste..."
                  className="w-full min-h-[200px] resize-none font-mono text-sm"
                  rows={10}
                />
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="p-6 border-t border-border/40 flex flex-col gap-3">
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={onClose}
                className="flex-1"
              >
                Abbrechen
              </Button>
              <Button
                onClick={handleSave}
                className="flex-1"
                disabled={!editText.trim()}
              >
                Speichern
              </Button>
            </div>
            <Button
              variant="destructive"
              onClick={() => onDelete(task.id)}
              className="w-full"
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Löschen
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}

function HistoryView({ tasks, onRestore }) {
  // Collect all history entries from all tasks
  const allHistory = tasks.flatMap(task =>
    (task.history || []).map(entry => ({
      ...entry,
      taskId: task.id,
      taskText: task.text,
      taskDeleted: task.deleted
    }))
  );

  // Sort by timestamp, newest first
  const sortedHistory = allHistory.sort((a, b) =>
    new Date(b.timestamp) - new Date(a.timestamp)
  );

  const formatTimestamp = (timestamp) => {
    const date = new Date(timestamp);
    return date.toLocaleString('de-DE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getActionText = (entry) => {
    switch (entry.action) {
      case 'created':
        return `Aufgabe erstellt`;
      case 'status_changed':
        const statusMap = { todo: 'To Do', done: 'Done', wait: 'Wait' };
        return `Status geändert: ${statusMap[entry.oldStatus]} → ${statusMap[entry.newStatus]}`;
      case 'edited':
        return 'Aufgabe bearbeitet';
      case 'deleted':
        return 'Aufgabe gelöscht';
      case 'restored':
        return 'Aufgabe wiederhergestellt';
      default:
        return entry.action;
    }
  };

  const getActionIcon = (action) => {
    switch (action) {
      case 'created':
        return <Circle className="w-4 h-4 text-blue-500" />;
      case 'status_changed':
        return <CheckCircle2 className="w-4 h-4 text-green-500" />;
      case 'edited':
        return <Pencil className="w-4 h-4 text-orange-500" />;
      case 'deleted':
        return <Trash2 className="w-4 h-4 text-red-500" />;
      case 'restored':
        return <RotateCcw className="w-4 h-4 text-blue-500" />;
      default:
        return <Clock className="w-4 h-4 text-muted-foreground" />;
    }
  };

  return (
    <div className="flex flex-col h-full">
      <h2 className="text-2xl font-bold mb-6 tracking-tight">Änderungsverlauf</h2>

      <Card className="flex-1 min-h-0 flex flex-col">
        <CardContent className="flex-1 overflow-y-auto p-0 show-scrollbar">
          {sortedHistory.length === 0 ? (
            <div className="flex items-center justify-center h-full text-muted-foreground">
              <p>Noch keine Änderungen vorhanden</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {sortedHistory.map((entry, index) => (
                <div key={`${entry.taskId}-${index}`} className="p-3 md:p-4 hover:bg-muted/30 transition-colors">
                  <div className="flex items-start gap-3">
                    <div className="mt-0.5">
                      {getActionIcon(entry.action)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline gap-2 mb-1">
                        <span className="font-medium text-sm">{getActionText(entry)}</span>
                        <span className="text-xs text-muted-foreground">
                          {formatTimestamp(entry.timestamp)}
                        </span>
                      </div>
                      <p className={`text-sm text-muted-foreground truncate ${entry.taskDeleted ? 'line-through opacity-60' : ''}`}>
                        {entry.taskText}
                        {entry.taskDeleted && <span className="ml-2 text-xs text-red-500">(gelöscht)</span>}
                      </p>
                      {entry.action === 'edited' && entry.changes && (
                        <div className="mt-2 text-xs text-muted-foreground space-y-1">
                          {entry.changes.text && (
                            <p>• Titel geändert</p>
                          )}
                          {entry.changes.description !== undefined && (
                            <p>• Beschreibung {entry.changes.description ? 'hinzugefügt/geändert' : 'entfernt'}</p>
                          )}
                        </div>
                      )}
                    </div>
                    {entry.taskDeleted && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-7 text-xs shrink-0"
                        onClick={() => onRestore(entry.taskId)}
                      >
                        <RotateCcw className="w-3 h-3 mr-1" />
                        Wiederherstellen
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default App;

