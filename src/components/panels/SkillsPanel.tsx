import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EXTRA_PLUGIN_SKILLS, getPendingSkillUpdates } from '../../features/skills/catalog';
import { callAiCodeGen, callAiImage } from '../../lib/apiClient';
import { useVoxaStore } from '../../store/voxaStore';
import { BracketButton } from '../ui/BracketButton';

const MAX_FILE_BYTES = 10 * 1024 * 1024;

export function SkillsPanel() {
  const navigate = useNavigate();
  const skillsCatalog = useVoxaStore((s) => s.skillsCatalog);
  const userSkills = useVoxaStore((s) => s.userSkills);
  const reminders = useVoxaStore((s) => s.reminders);
  const userFiles = useVoxaStore((s) => s.userFiles);
  const generatedItems = useVoxaStore((s) => s.generatedItems);

  const toggleSkill = useVoxaStore((s) => s.toggleSkill);
  const approveAllSkillUpdates = useVoxaStore((s) => s.approveAllSkillUpdates);
  const addCatalogSkill = useVoxaStore((s) => s.addCatalogSkill);
  const addReminder = useVoxaStore((s) => s.addReminder);
  const toggleReminder = useVoxaStore((s) => s.toggleReminder);
  const addUserFile = useVoxaStore((s) => s.addUserFile);
  const addGeneratedItem = useVoxaStore((s) => s.addGeneratedItem);
  const showToast = useVoxaStore((s) => s.showToast);

  const [activeStudio, setActiveStudio] = useState<'none' | 'web_dev' | 'image_gen' | 'reminders' | 'files'>('none');
  const [pluginModalOpen, setPluginModalOpen] = useState(false);

  // Web Dev state
  const [codePrompt, setCodePrompt] = useState('A sleek neon Pomodoro timer card');
  const [codeLoading, setCodeLoading] = useState(false);

  // Image Gen state
  const [imgPrompt, setImgPrompt] = useState('Holographic futuristic desk setup in deep navy and cyan light');
  const [imgLoading, setImgLoading] = useState(false);

  // Reminder state
  const [remText, setRemText] = useState('');

  const pendingUpdates = getPendingSkillUpdates(skillsCatalog, userSkills);
  const userSkillMap = new Map(userSkills.map((u) => [u.skill_id, u]));

  const latestCode = generatedItems.find((g) => g.kind === 'code');
  const latestImages = generatedItems.filter((g) => g.kind === 'image');

  const handleGenerateCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!codePrompt.trim()) return;
    setCodeLoading(true);
    try {
      const res = await callAiCodeGen(codePrompt.trim());
      addGeneratedItem({
        conversation_id: 'conv-1',
        kind: 'code',
        title: res.title || 'Generated App',
        content: res.html,
        storage_path: null,
      });
      showToast('Code generated inside sandbox preview', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Code generation failed', 'error');
    } finally {
      setCodeLoading(false);
    }
  };

  const handleGenerateImage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imgPrompt.trim()) return;
    setImgLoading(true);
    try {
      const res = await callAiImage({ prompt: imgPrompt.trim(), aspectRatio: '16:9' });
      addGeneratedItem({
        conversation_id: 'conv-1',
        kind: 'image',
        title: imgPrompt.trim(),
        content: res.caption || null,
        storage_path: res.imageDataUrl,
      });
      showToast('Image generated', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Image generation failed', 'error');
    } finally {
      setImgLoading(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      showToast('File exceeds 10 MB limit.', 'error');
      return;
    }
    const textPreview = file.type.startsWith('text/') || file.name.endsWith('.md') || file.name.endsWith('.json')
      ? (await file.text()).slice(0, 600)
      : `Uploaded binary file (${Math.round(file.size / 1024)} KB)`;

    addUserFile({
      storage_path: `local/${file.name}`,
      file_name: file.name,
      mime_type: file.type || 'application/octet-stream',
      size_bytes: file.size,
      text_preview: textPreview,
    });
    showToast(`Uploaded ${file.name}`, 'success');
  };

  return (
    <div className="relative min-h-screen overflow-y-auto bg-surface text-on-surface flex flex-col">
      <header className="w-full max-w-[1280px] mx-auto px-gutter-md md:px-gutter-xl pt-gutter-lg pb-gutter-md border-b border-outline-variant flex items-center justify-between">
        <div className="flex items-center gap-gutter-sm">
          <span className="w-3 h-3 rounded-full bg-accent-skills" aria-hidden="true" />
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface uppercase tracking-wider">
            Skills
          </h1>
        </div>
        <button
          type="button"
          onClick={() => navigate('/app')}
          aria-label="Close skills panel"
          className="w-10 h-10 border border-outline-variant bg-surface-container flex items-center justify-center text-on-surface-variant hover:border-accent-skills hover:text-accent-skills"
        >
          <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
            close
          </span>
        </button>
      </header>

      <main className="flex-1 w-full max-w-[1280px] mx-auto px-gutter-md md:px-gutter-xl py-gutter-lg md:py-gutter-xl flex flex-col gap-gutter-xl">
        {/* Updates Banner Card */}
        {pendingUpdates.length > 0 && (
          <section className="bg-surface-container border border-accent-skills/70 p-gutter-lg rounded-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-md">
              <span
                className="material-symbols-outlined text-headline-md text-accent-skills"
                aria-hidden="true"
              >
                system_update_alt
              </span>
              <div>
                <span className="font-label text-label-sm text-accent-skills uppercase">
                  Updates ({pendingUpdates.length})
                </span>
                <p className="font-title text-title-md text-on-surface">
                  New skills available — Review &amp; approve ({pendingUpdates.map((s) => s.name).join(', ')})
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                approveAllSkillUpdates();
                showToast('Skill updates approved', 'success');
              }}
              className="px-gutter-lg py-gutter-sm bg-accent-skills text-on-primary font-label text-label-md uppercase hover:opacity-90"
            >
              Update
            </button>
          </section>
        )}

        {/* Skill Cards Grid */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-lg">
          {skillsCatalog.map((skill) => {
            const us = userSkillMap.get(skill.id);
            const enabled = us?.enabled ?? false;
            const studioTarget =
              skill.id === 'web_development'
                ? 'web_dev'
                : skill.id === 'image_generation' || skill.id === 'graphic_design'
                  ? 'image_gen'
                  : skill.id === 'reminders'
                    ? 'reminders'
                    : skill.id === 'files'
                      ? 'files'
                      : null;

            return (
              <article
                key={skill.id}
                className={`bg-surface-container p-gutter-lg rounded-sm flex flex-col justify-between gap-gutter-md border transition-colors ${
                  enabled ? 'border-accent-skills/60' : 'border-outline-variant'
                }`}
              >
                <div className="flex items-start justify-between">
                  <span
                    className={`material-symbols-outlined text-headline-md ${
                      enabled ? 'text-accent-skills' : 'text-on-surface-variant'
                    }`}
                    aria-hidden="true"
                  >
                    {skill.icon}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={enabled}
                    aria-label={`Toggle ${skill.name}`}
                    onClick={() => toggleSkill(skill.id)}
                    className={`inline-flex items-center w-11 h-6 rounded-full p-0.5 transition-colors ${
                      enabled
                        ? 'bg-accent-skills justify-end'
                        : 'bg-surface-container-high border border-outline-variant justify-start'
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded-full ${
                        enabled ? 'bg-on-primary' : 'bg-on-surface-variant'
                      }`}
                    />
                  </button>
                </div>

                <div>
                  <h3 className="font-title text-title-lg text-on-surface">{skill.name}</h3>
                  <p className="font-body text-body-md text-on-surface-variant">
                    {skill.description}
                  </p>
                </div>

                {studioTarget && (
                  <button
                    type="button"
                    onClick={() =>
                      setActiveStudio(activeStudio === studioTarget ? 'none' : studioTarget)
                    }
                    className="self-start font-label text-label-sm text-accent-skills uppercase underline underline-offset-4 hover:text-on-surface"
                  >
                    {activeStudio === studioTarget ? 'Hide workspace' : 'Open workspace'}
                  </button>
                )}
              </article>
            );
          })}
        </section>

        {/* Interactive Skill Workspaces */}
        {activeStudio === 'web_dev' && (
          <section className="bg-surface-container-low border border-accent-skills/60 p-gutter-lg rounded-sm flex flex-col gap-gutter-md">
            <h2 className="font-label text-label-md text-accent-skills uppercase">
              Web Development · Sandboxed Preview Studio
            </h2>
            <form onSubmit={handleGenerateCode} className="flex flex-col sm:flex-row gap-gutter-sm">
              <label htmlFor="code-gen-prompt" className="sr-only">
                Describe what to build
              </label>
              <input
                id="code-gen-prompt"
                type="text"
                value={codePrompt}
                onChange={(e) => setCodePrompt(e.target.value)}
                placeholder="Describe HTML/CSS/JS component to build..."
                className="flex-1 bg-surface-container border border-outline-variant px-gutter-md py-gutter-sm font-body text-body-md text-on-surface focus:border-accent-skills focus:outline-none"
              />
              <BracketButton type="submit" disabled={codeLoading}>
                {codeLoading ? 'Building…' : 'Generate & Preview'}
              </BracketButton>
            </form>
            {latestCode?.content && (
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between">
                  <span className="font-title text-title-md text-on-surface">
                    {latestCode.title}
                  </span>
                  <span className="font-label text-label-sm text-accent-skills uppercase">
                    sandbox=&quot;allow-scripts&quot;
                  </span>
                </div>
                <iframe
                  title={latestCode.title}
                  sandbox="allow-scripts"
                  srcDoc={latestCode.content}
                  className="w-full h-80 bg-white border border-outline-variant rounded-sm"
                />
              </div>
            )}
          </section>
        )}

        {activeStudio === 'image_gen' && (
          <section className="bg-surface-container-low border border-accent-skills/60 p-gutter-lg rounded-sm flex flex-col gap-gutter-md">
            <h2 className="font-label text-label-md text-accent-skills uppercase">
              Image Generation &amp; Graphic Design
            </h2>
            <form onSubmit={handleGenerateImage} className="flex flex-col sm:flex-row gap-gutter-sm">
              <label htmlFor="img-gen-prompt" className="sr-only">
                Describe image to generate
              </label>
              <input
                id="img-gen-prompt"
                type="text"
                value={imgPrompt}
                onChange={(e) => setImgPrompt(e.target.value)}
                placeholder="Describe image or graphic..."
                className="flex-1 bg-surface-container border border-outline-variant px-gutter-md py-gutter-sm font-body text-body-md text-on-surface focus:border-accent-skills focus:outline-none"
              />
              <BracketButton type="submit" disabled={imgLoading}>
                {imgLoading ? 'Generating…' : 'Generate Image'}
              </BracketButton>
            </form>
            {latestImages.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                {latestImages.slice(0, 4).map((img) => (
                  <figure
                    key={img.id}
                    className="bg-surface-container border border-outline-variant p-gutter-sm"
                  >
                    {img.storage_path && (
                      <img
                        src={img.storage_path}
                        alt={img.title}
                        className="w-full h-48 object-cover rounded-sm"
                      />
                    )}
                    <figcaption className="pt-gutter-xs font-body text-body-md text-on-surface-variant">
                      {img.title}
                    </figcaption>
                  </figure>
                ))}
              </div>
            )}
          </section>
        )}

        {activeStudio === 'reminders' && (
          <section className="bg-surface-container-low border border-accent-skills/60 p-gutter-lg rounded-sm flex flex-col gap-gutter-md">
            <h2 className="font-label text-label-md text-accent-skills uppercase">
              Reminders
            </h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!remText.trim()) return;
                addReminder(remText.trim());
                setRemText('');
                showToast('Reminder added', 'success');
              }}
              className="flex flex-col sm:flex-row gap-gutter-sm"
            >
              <label htmlFor="new-reminder-text" className="sr-only">
                New reminder
              </label>
              <input
                id="new-reminder-text"
                type="text"
                value={remText}
                onChange={(e) => setRemText(e.target.value)}
                placeholder="Remind me to..."
                className="flex-1 bg-surface-container border border-outline-variant px-gutter-md py-gutter-sm font-body text-body-md text-on-surface focus:border-accent-skills focus:outline-none"
              />
              <BracketButton type="submit">Add Reminder</BracketButton>
            </form>
            <ul className="flex flex-col gap-gutter-xs">
              {reminders.map((r) => (
                <li
                  key={r.id}
                  className="flex items-center justify-between bg-surface-container border border-outline-variant px-gutter-md py-gutter-sm"
                >
                  <label className="flex items-center gap-gutter-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={r.done}
                      onChange={() => toggleReminder(r.id)}
                      className="bg-surface border-outline-variant text-accent-skills focus:ring-0"
                    />
                    <span
                      className={`font-body text-body-md ${
                        r.done ? 'line-through text-on-surface-variant' : 'text-on-surface'
                      }`}
                    >
                      {r.text}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          </section>
        )}

        {activeStudio === 'files' && (
          <section className="bg-surface-container-low border border-accent-skills/60 p-gutter-lg rounded-sm flex flex-col gap-gutter-md">
            <h2 className="font-label text-label-md text-accent-skills uppercase">
              Uploaded Files (Max 10 MB)
            </h2>
            <input
              type="file"
              aria-label="Upload project file"
              onChange={(e) => void handleFileUpload(e)}
              className="font-body text-body-md text-on-surface-variant"
            />
            {userFiles.length === 0 ? (
              <p className="font-body text-body-md text-on-surface-variant">
                No files uploaded yet.
              </p>
            ) : (
              <div className="flex flex-col gap-gutter-sm">
                {userFiles.map((f) => (
                  <div
                    key={f.id}
                    className="bg-surface-container border border-outline-variant p-gutter-md"
                  >
                    <p className="font-title text-title-md text-on-surface">{f.file_name}</p>
                    {f.text_preview && (
                      <pre className="mt-2 font-label text-label-sm text-on-surface-variant whitespace-pre-wrap">
                        {f.text_preview}
                      </pre>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Plugins Section */}
        <section className="flex flex-col gap-gutter-sm">
          <h2 className="font-label text-label-md text-accent-skills uppercase">Plugins</h2>
          <button
            type="button"
            onClick={() => setPluginModalOpen(true)}
            className="w-full sm:w-72 border border-dashed border-accent-skills/60 bg-surface-container-low p-gutter-lg flex items-center justify-center gap-gutter-sm text-accent-skills hover:bg-surface-container"
          >
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              add_circle
            </span>
            <span className="font-label text-label-lg uppercase">+ Add skill</span>
          </button>
        </section>
      </main>

      {/* Plugin Catalog Modal */}
      {pluginModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-plugin-title"
          className="fixed inset-0 z-50 bg-surface/80 backdrop-blur-sm flex items-center justify-center p-gutter-md"
        >
          <div className="w-full max-w-md bg-surface-container-low border border-accent-skills p-gutter-xl flex flex-col gap-gutter-md">
            <h2 id="add-plugin-title" className="font-headline text-headline-md text-accent-skills uppercase">
              Add Skill Plugin
            </h2>
            <div className="flex flex-col gap-gutter-sm">
              {EXTRA_PLUGIN_SKILLS.map((plugin) => (
                <div
                  key={plugin.id}
                  className="bg-surface-container border border-outline-variant p-gutter-md flex items-center justify-between gap-gutter-md"
                >
                  <div>
                    <h3 className="font-title text-title-md text-on-surface">{plugin.name}</h3>
                    <p className="font-body text-body-md text-on-surface-variant">
                      {plugin.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      addCatalogSkill(plugin);
                      setPluginModalOpen(false);
                      showToast(`Added ${plugin.name}`, 'success');
                    }}
                    className="px-gutter-md py-gutter-xs bg-accent-skills text-on-primary font-label text-label-sm uppercase shrink-0"
                  >
                    Install
                  </button>
                </div>
              ))}
            </div>
            <div className="flex justify-end">
              <BracketButton variant="secondary" onClick={() => setPluginModalOpen(false)}>
                Close
              </BracketButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
