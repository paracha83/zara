import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCharacterImage } from '../../assets/images';
import { BracketButton } from '../ui/BracketButton';
import { useVoxaStore } from '../../store/voxaStore';
import type { MemoryItem } from '../../types/database';

export function MemoryPanel() {
  const navigate = useNavigate();
  const profile = useVoxaStore((s) => s.profile);
  const characters = useVoxaStore((s) => s.characters);
  const memories = useVoxaStore((s) => s.memories);
  const messages = useVoxaStore((s) => s.messages);
  const brainThought = useVoxaStore((s) => s.brainThought);
  const addMemory = useVoxaStore((s) => s.addMemory);
  const updateMemory = useVoxaStore((s) => s.updateMemory);
  const deleteMemory = useVoxaStore((s) => s.deleteMemory);
  const clearAllMemories = useVoxaStore((s) => s.clearAllMemories);
  const clearMessages = useVoxaStore((s) => s.clearMessages);
  const showToast = useVoxaStore((s) => s.showToast);

  const [query, setQuery] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [newCategory, setNewCategory] = useState<MemoryItem['category']>('note');
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const activeChar =
    characters.find((c) => c.id === profile.active_character_id) ||
    characters.find((c) => c.is_active) ||
    characters[0];

  const filtered = memories.filter((m) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      m.content.toLowerCase().includes(q) ||
      (m.title || '').toLowerCase().includes(q) ||
      m.category.toLowerCase().includes(q)
    );
  });

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newContent.trim()) return;
    addMemory({
      category: newCategory,
      title: newTitle.trim() || newCategory.toUpperCase(),
      content: newContent.trim(),
      source: 'user',
    });
    setNewTitle('');
    setNewContent('');
    setAddOpen(false);
    showToast('Memory saved', 'success');
  };

  const handleSaveEdit = (id: string) => {
    if (!editValue.trim()) return;
    updateMemory(id, editValue.trim());
    setEditingId(null);
    showToast('Memory updated', 'success');
  };

  const handleConfirmClearAll = () => {
    clearAllMemories();
    clearMessages();
    setConfirmClear(false);
    showToast('All memories cleared', 'info');
  };

  return (
    <div className="relative min-h-screen overflow-hidden bg-surface text-on-surface flex justify-end">
      {/* Dimmed Main Screen Backdrop on Left */}
      <div
        className="hidden lg:flex flex-1 items-center justify-center opacity-35 pointer-events-none"
        aria-hidden="true"
      >
        <div className="relative w-72 h-72 flex items-center justify-center">
          <div className="w-56 h-72 rounded-full overflow-hidden flex items-center justify-center">
            <img
              src={getCharacterImage(activeChar?.look_id, activeChar?.name)}
              alt=""
              className="w-full h-full object-cover object-top mix-blend-lighten"
            />
          </div>
        </div>
      </div>

      {/* Cyan-Themed Slide-In Panel */}
      <aside className="relative z-10 w-full lg:w-[760px] min-h-screen bg-surface-container-low border-l border-outline p-gutter-md md:p-gutter-xl flex flex-col justify-between gap-gutter-lg overflow-y-auto">
        <div className="flex flex-col gap-gutter-lg">
          {/* Header */}
          <header className="flex items-center justify-between border-b border-outline-variant pb-gutter-md">
            <div className="flex items-center gap-gutter-sm">
              <span className="w-2.5 h-2.5 rounded-full bg-primary" aria-hidden="true" />
              <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface uppercase tracking-wider">
                Memory
              </h1>
            </div>
            <button
              type="button"
              onClick={() => navigate('/app')}
              aria-label="Close memory panel"
              className="w-10 h-10 border border-outline-variant bg-surface-container flex items-center justify-center text-on-surface-variant hover:border-outline hover:text-primary"
            >
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                close
              </span>
            </button>
          </header>

          {/* Search + Actions */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-gutter-sm">
            <div className="flex-1 flex items-center gap-gutter-sm bg-surface-container border border-outline-variant px-gutter-md py-gutter-sm focus-within:border-outline">
              <span className="material-symbols-outlined text-primary text-title-md" aria-hidden="true">
                search
              </span>
              <label htmlFor="memory-search" className="sr-only">
                Search memories
              </label>
              <input
                id="memory-search"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search memories..."
                className="flex-1 bg-transparent border-0 p-0 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:outline-none focus:ring-0"
              />
            </div>
            <button
              type="button"
              onClick={() => setAddOpen((v) => !v)}
              className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm bg-primary-container/60 border border-outline text-on-primary-container font-label text-label-md uppercase hover:bg-primary hover:text-on-primary"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                add
              </span>
              Add memory
            </button>
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm bg-surface-container border border-error text-error font-label text-label-md uppercase hover:bg-error hover:text-on-error"
            >
              Clear all
            </button>
          </div>

          {/* Add Memory Form */}
          {addOpen && (
            <form
              onSubmit={handleAddSubmit}
              className="bg-surface-container border border-outline p-gutter-md rounded-sm flex flex-col gap-gutter-sm"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
                <div className="flex flex-col gap-1">
                  <label htmlFor="new-mem-cat" className="font-label text-label-sm text-primary uppercase">
                    Category
                  </label>
                  <select
                    id="new-mem-cat"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as MemoryItem['category'])}
                    className="bg-surface-container-low border border-outline-variant px-gutter-sm py-gutter-xs font-body text-body-md text-on-surface focus:border-outline focus:outline-none"
                  >
                    <option value="profile">Profile</option>
                    <option value="preference">Preference</option>
                    <option value="date">Important Date</option>
                    <option value="note">Note</option>
                  </select>
                </div>
                <div className="flex flex-col gap-1">
                  <label htmlFor="new-mem-title" className="font-label text-label-sm text-primary uppercase">
                    Label
                  </label>
                  <input
                    id="new-mem-title"
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="e.g. Favorite Tea"
                    className="bg-surface-container-low border border-outline-variant px-gutter-sm py-gutter-xs font-body text-body-md text-on-surface focus:border-outline focus:outline-none"
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <label htmlFor="new-mem-content" className="font-label text-label-sm text-primary uppercase">
                  Memory Content
                </label>
                <input
                  id="new-mem-content"
                  type="text"
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  placeholder="What should VOXA remember?"
                  className="bg-surface-container-low border border-outline-variant px-gutter-sm py-gutter-xs font-body text-body-md text-on-surface focus:border-outline focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-gutter-sm">
                <BracketButton variant="secondary" onClick={() => setAddOpen(false)}>
                  Cancel
                </BracketButton>
                <BracketButton type="submit">Save Memory</BracketButton>
              </div>
            </form>
          )}

          {/* Active Brain Reflection */}
          {brainThought && (
            <section
              aria-label="Autonomous brain reflection"
              className="bg-primary-container/25 border border-outline/70 p-gutter-md rounded-sm flex flex-col gap-1"
            >
              <div className="flex items-center gap-gutter-xs">
                <span className="w-2 h-2 rounded-full bg-primary animate-pulse" aria-hidden="true" />
                <h2 className="font-label text-label-sm text-primary uppercase">
                  {activeChar?.name || 'VOXA'} Brain · Active Thought
                </h2>
              </div>
              <p className="font-body text-body-md text-on-surface-variant">{brainThought}</p>
            </section>
          )}

          {/* Section 1: What I know about you */}
          <section className="flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between">
              <h2 className="font-label text-label-md text-primary uppercase">
                What I know about you ({filtered.length})
              </h2>
              <span className="font-label text-label-sm text-on-surface-variant uppercase">
                Auto-learning active
              </span>
            </div>

            {filtered.length === 0 ? (
              <div className="bg-surface-container/60 border border-outline-variant p-gutter-xl text-center">
                <p className="font-body text-body-md text-on-surface-variant">
                  Nothing remembered yet.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                {filtered.map((item) => {
                  const isEditing = editingId === item.id;
                  return (
                    <article
                      key={item.id}
                      className="bg-surface-container border border-outline-variant p-gutter-md rounded-sm flex items-start justify-between gap-gutter-sm"
                    >
                      <div className="flex-1 flex flex-col gap-1 min-w-0">
                        <div className="flex items-center gap-gutter-xs">
                          <span className="font-label text-label-sm text-primary uppercase truncate">
                            {item.title || item.category}
                          </span>
                          <span
                            className={`px-1.5 py-0.2 border font-label text-[10px] uppercase ${
                              item.source === 'assistant'
                                ? 'border-outline/70 text-primary bg-primary-container/30'
                                : 'border-outline-variant text-on-surface-variant'
                            }`}
                          >
                            {item.source === 'assistant' ? 'Brain' : 'You'}
                          </span>
                        </div>
                        {isEditing ? (
                          <div className="flex items-center gap-1 pt-1">
                            <input
                              type="text"
                              value={editValue}
                              onChange={(e) => setEditValue(e.target.value)}
                              aria-label="Edit memory content"
                              className="flex-1 bg-surface-container-low border border-outline px-2 py-1 font-body text-body-md text-on-surface focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveEdit(item.id)}
                              className="px-2 py-1 bg-primary text-on-primary font-label text-label-sm uppercase"
                            >
                              Save
                            </button>
                          </div>
                        ) : (
                          <p className="font-body text-body-md text-on-surface break-words">
                            {item.content}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(item.id);
                            setEditValue(item.content);
                          }}
                          aria-label={`Edit ${item.title || item.category}`}
                          className="text-on-surface-variant hover:text-primary p-1"
                        >
                          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                            edit
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteMemory(item.id)}
                          aria-label={`Delete ${item.title || item.category}`}
                          className="text-on-surface-variant hover:text-error p-1"
                        >
                          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                            delete
                          </span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Section 2: Recent Conversations Timeline */}
          <section className="flex flex-col gap-gutter-sm">
            <h2 className="font-label text-label-md text-primary uppercase">
              Recent conversations
            </h2>
            {messages.length === 0 ? (
              <p className="font-body text-body-md text-on-surface-variant">
                No recent conversation logs stored.
              </p>
            ) : (
              <div className="border-l border-outline/50 pl-gutter-md flex flex-col gap-gutter-md">
                {messages
                  .slice(-6)
                  .reverse()
                  .map((m) => (
                    <div
                      key={m.id}
                      className="flex items-start justify-between gap-gutter-md bg-surface-container/60 border border-outline-variant p-gutter-md"
                    >
                      <div className="flex flex-col gap-1">
                        <span className="font-label text-label-sm text-on-surface-variant tabular-nums uppercase">
                          {m.role === 'user' ? 'YOU' : m.speaker_name || activeChar?.name} ·{' '}
                          {new Date(m.created_at).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                        <p className="font-body text-body-md text-on-surface">{m.content}</p>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </section>
        </div>
      </aside>

      {/* Clear All Confirmation Modal */}
      {confirmClear && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="clear-memory-title"
          className="fixed inset-0 z-50 bg-surface/80 backdrop-blur-sm flex items-center justify-center p-gutter-md"
        >
          <div className="w-full max-w-md bg-surface-container-low border border-error p-gutter-xl flex flex-col gap-gutter-md">
            <h2 id="clear-memory-title" className="font-headline text-headline-md text-error uppercase">
              Clear all memories?
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              This will permanently remove everything {activeChar?.name || 'VOXA'} knows about you
              and clear saved conversation summaries.
            </p>
            <div className="flex justify-end gap-gutter-sm pt-gutter-sm">
              <BracketButton variant="secondary" onClick={() => setConfirmClear(false)}>
                Cancel
              </BracketButton>
              <BracketButton variant="danger" onClick={handleConfirmClearAll}>
                Confirm Clear
              </BracketButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
