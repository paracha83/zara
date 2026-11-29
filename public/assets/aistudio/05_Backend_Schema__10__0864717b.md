# 05_Backend_Schema.md — VOXA: Backend Schema (Supabase / PostgreSQL)

> Planning document. ChatGPT creates the real Supabase project from this + the final code. Table/column names here are **exact** and must match the frontend code. All ids `uuid default gen_random_uuid()` unless stated. All timestamps `timestamptz default now()`.

## 1. Roles
- `user` (default), `admin`. Stored in `user_roles`. Helper: `public.is_admin()` — `security definer`, `stable`, returns true if `auth.uid()` has role `admin`.

## 2. Tables

### profiles
| Column | Type | Notes |
|--------|------|-------|
| id | uuid PK | = `auth.users.id`, FK → auth.users on delete cascade |
| display_name | text | |
| whatsapp_number | text | stored only; no messaging in v1 |
| calls_user_by | text | nickname the assistant uses |
| quiz_answers | jsonb default '{}' | `{q1, q2, q3}` |
| onboarding_step | int default 1 | 1–9 |
| onboarding_completed | boolean default false | |
| global_gender | text default 'auto' | check in ('male','female','auto') |
| keep_updated | boolean default true | Auto-updates toggle |
| music_on | boolean default true | |
| listening_mode | text default 'tap' | check in ('tap','push_to_talk') |
| noise_filter | boolean default true | |
| ui_language | text default 'mix' | check in ('urdu','hindi','english','mix') |
| voice_speed | numeric default 1.0 | 0.75–1.5 |
| volume | numeric default 1.0 | 0–1 |
| emotion_intensity | numeric default 0.6 | 0–1 |
| active_character_id | uuid null | FK → characters.id on delete set null |
| created_at, updated_at | timestamptz | |

### user_roles
`user_id uuid FK → auth.users on delete cascade`, `role text check in ('user','admin')`, PK (`user_id`,`role`). Trigger on new auth user inserts role `user`.

### characters
| Column | Type | Notes |
|--------|------|-------|
| id | uuid PK | |
| owner_id | uuid null | FK → auth.users cascade; NULL for system characters |
| is_system | boolean default false | |
| name | text not null | |
| gender | text not null | check in ('male','female') |
| grammar_gender | text not null | check in ('masculine','feminine'); set from gender |
| voice_name | text not null | one of `app_config.voices` for that gender |
| look_id | text | 'short_bob','wavy_hair','straight_hair' |
| age | int | check >= 18 |
| vibe | text | Calm, Playful, Caring, Professional, Poetic, ... |
| personality | text | free text |
| language_style | text default 'mix' | check in ('urdu','hindi','english','mix') |
| speaking_speed | numeric default 1.0 | 0.75–1.5 |
| emotions | text[] default '{}' | e.g. khushi, hamdardi, josh, udaasi, hairat |
| is_active | boolean default false | |
| created_at, updated_at | timestamptz | |
Constraint: system rows have `owner_id` null; user rows have `owner_id` not null. Partial unique index: one `is_active = true` per `owner_id`.

### conversations
`id`, `user_id` FK → auth.users cascade, `character_id` uuid null FK → characters set null, `mode` text check in ('single','roundtable') default 'single', `title` text, `started_at`, `ended_at` timestamptz null.

### conversation_characters
`conversation_id` FK → conversations cascade, `character_id` FK → characters cascade, `position` int, PK (`conversation_id`,`character_id`). Used for round-table.

### messages
`id`, `conversation_id` FK cascade, `user_id` FK → auth.users cascade, `character_id` uuid null FK set null, `role` text check in ('user','assistant','system'), `content` text, `emotion` text null, `created_at`.

### memories
`id`, `user_id` FK cascade, `character_id` uuid null FK set null (null = shared across characters), `category` text check in ('profile','preference','date','note'), `content` text not null, `source` text check in ('user','assistant') default 'user', `created_at`, `updated_at`.

### skills (catalog)
`id` text PK (slug: `web_development`, `graphic_design`, `image_generation`, `web_search`, `files`, `reminders`), `name`, `description`, `icon` (Material Symbols name), `version` int default 1, `is_available` boolean default true, `created_at`, `updated_at`.

### user_skills
`user_id` FK cascade, `skill_id` FK → skills cascade, `enabled` boolean default true, `approved_version` int default 1, PK (`user_id`,`skill_id`). Pending update = `skills.version > user_skills.approved_version`.

### reminders
`id`, `user_id` FK cascade, `text` text, `remind_at` timestamptz, `done` boolean default false, `created_at`.

### user_files
`id`, `user_id` FK cascade, `storage_path` text, `file_name` text, `mime_type` text, `size_bytes` bigint, `created_at`.

### generated_items
`id`, `user_id` FK cascade, `conversation_id` uuid null FK set null, `kind` text check in ('code','image'), `title` text, `content` text null (code), `storage_path` text null (image), `created_at`.

### usage_counters
`user_id` FK cascade, `day` date, `kind` text check in ('voice_seconds','text_calls','images','tts_calls','code_gen'), `count` int default 0, PK (`user_id`,`day`,`kind`). Incremented by Cloudflare Functions through a `security definer` function `increment_usage(kind, amount)`.

### app_config
`key` text PK, `value` jsonb, `updated_at`. Seed keys:
- `live_model`, `text_model`, `image_model`, `tts_model` (strings; model names changeable by admin)
- `voices`: `{"female":["Kore","Aoede","Leda","Zephyr"],"male":["Puck","Charon","Fenrir","Orus"]}`
- `daily_limits`: `{"voice_seconds":3600,"text_calls":300,"images":30,"tts_calls":300,"code_gen":30}`

## 3. Indexes
`characters(owner_id)`, `characters(owner_id) where is_active`, `messages(conversation_id, created_at)`, `conversations(user_id, started_at desc)`, `memories(user_id, category)`, `reminders(user_id, remind_at) where done=false`, `user_files(user_id)`, `generated_items(user_id, created_at desc)`.

## 4. RLS (enable on ALL tables)
| Table | select | insert | update | delete |
|-------|--------|--------|--------|--------|
| profiles | own (`id = auth.uid()`) | own | own (cannot touch roles) | own |
| user_roles | own row; admin all | admin only | admin only | admin only |
| characters | own OR `is_system` | `owner_id = auth.uid()` and `is_system = false` (admin may insert system rows) | own and not system (admin: any) | own and not system (admin: any) |
| conversations, messages, memories, reminders, user_files, generated_items, user_skills | own (`user_id = auth.uid()`) | own | own | own |
| conversation_characters | via owning conversation | via owning conversation | via owning conversation | via owning conversation |
| skills | all authenticated | admin | admin | admin |
| app_config | all authenticated | admin | admin | admin |
| usage_counters | own (read) | via `increment_usage()` only | via function only | none |
Users must **never** be able to set roles or `is_system`.

## 5. Functions & Triggers
- `handle_new_user()` trigger on `auth.users` insert → create `profiles` row (`id`, `display_name` from metadata) and `user_roles` (`user`).
- `set_updated_at()` trigger on tables with `updated_at`.
- `is_admin()` as above.
- `increment_usage(p_kind text, p_amount int)` security definer; upserts into `usage_counters` for `auth.uid()` and today.
- `get_usage_today()` returns counters for `auth.uid()`.
- Trigger on `characters` insert/update: set `grammar_gender` from `gender` (male → masculine, female → feminine); enforce single active character per owner.
- Trigger on `profiles` insert: seed `user_skills` for all `skills` where `is_available`.

## 6. Storage
| Bucket | Public | Path convention | Policy |
|--------|--------|-----------------|--------|
| `user-files` | private | `{user_id}/{uuid}-{filename}` | user can read/insert/delete only objects whose first folder = `auth.uid()`; max 10 MB |
| `generated-images` | private | `{user_id}/{uuid}.png` | same folder rule; read via signed URLs |

## 7. Seed Data
- `skills`: six rows listed above with names/descriptions/icons (Web Development `code`, Graphic Design `palette`, Image Generation `image`, Web Search `travel_explore`, Files `folder`, Reminders `alarm`).
- `app_config` keys in §2.
- System characters (original, not real people): **Sufi Baba** (male, voice Charon, "deep, slow, soulful, Qawwali-inspired poetic style", Urdu/Punjabi-flavoured mix, vibe Poetic) and **Meera** (female, voice Kore, "playful, fast, warm", mix, vibe Playful).

## 8. Auth Settings
Email provider with OTP enabled; "Confirm email" via OTP; site URL = Cloudflare domain; redirect URLs include local dev URL. Rate limits on OTP. Disable unused providers.
