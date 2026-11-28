import { useState } from 'preact/hooks';
import {
  PALETTE, PROFILE_ICONS, deleteProfile, listProfiles, newProfileId, saveProfile, type Profile,
} from '../core/profiles';

interface Props {
  onBack: () => void;
}

/** Add, edit and delete saved player profiles. */
export function Profiles({ onBack }: Props) {
  const [profiles, setProfiles] = useState(listProfiles);
  const [editing, setEditing] = useState<Profile | null>(null);
  const refresh = () => setProfiles(listProfiles());

  if (editing) {
    return (
      <ProfileEditor
        profile={editing}
        isNew={!profiles.some((p) => p.id === editing.id)}
        onSave={(p) => { saveProfile(p); refresh(); setEditing(null); }}
        onDelete={(id) => { deleteProfile(id); refresh(); setEditing(null); }}
        onCancel={() => setEditing(null)}
      />
    );
  }

  const blank = (): Profile => {
    const usedIcons = new Set(profiles.map((p) => p.icon));
    const usedColors = new Set(profiles.map((p) => p.color));
    return {
      id: newProfileId(),
      name: '',
      icon: PROFILE_ICONS.find((i) => !usedIcons.has(i)) ?? PROFILE_ICONS[0],
      color: PALETTE.find((c) => !usedColors.has(c)) ?? PALETTE[0],
    };
  };

  return (
    <div class="screen">
      <header class="screen__header">
        <button class="btn btn--sm" onClick={onBack}>Back</button>
        <h1>Players</h1>
      </header>
      <p class="hint">Save the people you play with. In setup, tap a player to add them, with their icon and favorite color.</p>
      <div class="profile-list">
        {profiles.map((p) => (
          <button class="profile-card" style={{ '--player-color': p.color }} onClick={() => setEditing(p)}>
            <span class="profile-card__icon">{p.icon}</span>
            <span class="profile-card__name">{p.name}</span>
            <span class="hint">Edit</span>
          </button>
        ))}
        <button class="profile-card profile-card--add" onClick={() => setEditing(blank())}>
          <span class="profile-card__icon">+</span>
          <span class="profile-card__name">Add player</span>
        </button>
      </div>
    </div>
  );
}

function ProfileEditor({ profile, isNew, onSave, onDelete, onCancel }: {
  profile: Profile;
  isNew: boolean;
  onSave: (p: Profile) => void;
  onDelete: (id: string) => void;
  onCancel: () => void;
}) {
  const [p, setP] = useState(profile);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const name = p.name.trim();

  return (
    <div class="screen">
      <header class="screen__header">
        <button class="btn btn--sm" onClick={onCancel}>Cancel</button>
        <h1>{isNew ? 'New player' : 'Edit player'}</h1>
      </header>

      <div class="profile-preview" style={{ '--player-color': p.color }}>
        <span class="profile-card__icon">{p.icon}</span>
        <span class="profile-card__name">{name || 'Name'}</span>
      </div>

      <section>
        <h2>Name</h2>
        <input class="input" value={p.name} maxLength={12} placeholder="e.g. Mom"
          onInput={(e) => setP({ ...p, name: (e.target as HTMLInputElement).value })} />
      </section>

      <section>
        <h2>Icon</h2>
        <div class="icon-grid">
          {PROFILE_ICONS.map((icon) => (
            <button class={`icon-grid__item ${icon === p.icon ? 'on' : ''}`} onClick={() => setP({ ...p, icon })}>{icon}</button>
          ))}
        </div>
      </section>

      <section>
        <h2>Favorite color</h2>
        <div class="swatches">
          {PALETTE.map((color) => (
            <button class={`swatch ${color === p.color ? 'on' : ''}`} style={{ background: color }}
              aria-label={`Color ${color}`} onClick={() => setP({ ...p, color })} />
          ))}
        </div>
      </section>

      <button class="btn btn--primary btn--lg" disabled={!name} onClick={() => onSave({ ...p, name })}>Save</button>
      {!isNew && (
        <button class={`btn btn--lg ${confirmDelete ? 'btn--danger' : ''}`}
          onClick={() => (confirmDelete ? onDelete(p.id) : setConfirmDelete(true))}>
          {confirmDelete ? 'Tap again to delete' : 'Delete player'}
        </button>
      )}
    </div>
  );
}
