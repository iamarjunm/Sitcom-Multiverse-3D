'use client';

import { useState } from 'react';
import {
  Check,
  Copy,
  Globe,
  LogOut,
  Send,
  User,
  Users,
  X,
} from 'lucide-react';
import { SCENE_META, type SceneId, type SpawnLocationId } from '@/types/sitcom';
import type { EmoteId, OnlineModeState, RemotePlayerData } from '@/types/multiplayer';

interface OnlineConnectModalProps {
  configured: boolean;
  status: OnlineModeState;
  errorMsg: string | null;
  defaultName: string;
  defaultRoom: string;
  onJoinGuest: (name: string, roomCode: string) => void;
  onJoinGoogle: (roomCode: string) => void;
  onOpenCustomizer: () => void;
  onTryLocal3P: () => void;
  onClose: () => void;
}

const ENV_KEYS = [
  'NEXT_PUBLIC_FIREBASE_API_KEY=',
  'NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=',
  'NEXT_PUBLIC_FIREBASE_DATABASE_URL=',
  'NEXT_PUBLIC_FIREBASE_PROJECT_ID=',
  'NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=',
  'NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=',
  'NEXT_PUBLIC_FIREBASE_APP_ID=',
];

export function OnlineConnectModal({
  configured,
  status,
  errorMsg,
  defaultName,
  defaultRoom,
  onJoinGuest,
  onJoinGoogle,
  onOpenCustomizer,
  onTryLocal3P,
  onClose,
}: OnlineConnectModalProps) {
  const [name, setName] = useState(defaultName || 'Guest');
  const [room, setRoom] = useState(defaultRoom || 'PUBLIC');
  const [copied, setCopied] = useState(false);

  const copyEnv = async () => {
    try {
      await navigator.clipboard.writeText(ENV_KEYS.join('\n'));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="glass-panel online-modal" onClick={(e) => e.stopPropagation()}>
        <div className="avatar-modal-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <Globe size={18} color="#10b981" />
            <div>
              <div className="avatar-eyebrow" style={{ color: '#34d399' }}>
                FIREBASE MULTIPLAYER
              </div>
              <h2 className="avatar-title">Stage 99 Online Mode</h2>
            </div>
          </div>
          <button className="ctrl-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="online-modal-body">
          {!configured ? (
            <>
              <p className="online-note">
                Firebase environment keys are ready in <code>.env.local</code> (git-ignored). Paste
                your Firebase Web App config below, restart <code>pnpm run dev</code>, and players
                joining the same room code will see each other live in every sitcom set.
              </p>

              <div className="env-box">
                <div className="env-box-head">
                  <span>.env.local</span>
                  <button className="jukebox-chip" onClick={() => void copyEnv()}>
                    {copied ? <Check size={11} /> : <Copy size={11} />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <pre className="env-pre">{ENV_KEYS.join('\n')}</pre>
              </div>

              <div className="setup-steps">
                <div>1. Enable <strong>Anonymous</strong> &amp; <strong>Google</strong> in Firebase Authentication.</div>
                <div>2. Create a <strong>Realtime Database</strong> and deploy <code>database.rules.json</code>.</div>
                <div>3. Create <strong>Cloud Firestore</strong> and deploy <code>firestore.rules</code>.</div>
              </div>

              <div className="online-actions">
                <button className="ctrl-btn active" onClick={onOpenCustomizer}>
                  <User size={14} />
                  <span>Customize Blender Avatar</span>
                </button>
                <button className="launch-btn sm" onClick={onTryLocal3P}>
                  <span>Preview Avatar in 3rd Person</span>
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="cust-group">
                <label className="cust-label">Your Display Name</label>
                <input
                  className="studio-input"
                  maxLength={24}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Guest"
                />
              </div>

              <div className="cust-group">
                <label className="cust-label">Room Code (PUBLIC or share with friends)</label>
                <input
                  className="studio-input"
                  maxLength={16}
                  value={room}
                  onChange={(e) => setRoom(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))}
                  placeholder="PUBLIC"
                />
              </div>

              {errorMsg && <div className="online-error">{errorMsg}</div>}

              <div className="online-actions">
                <button
                  className="launch-btn sm"
                  disabled={status === 'connecting'}
                  onClick={() => onJoinGuest(name.trim() || 'Guest', room || 'PUBLIC')}
                >
                  <Users size={15} />
                  <span>{status === 'connecting' ? 'Connecting…' : 'Join Online as Guest'}</span>
                </button>
                <button
                  className="ctrl-btn active"
                  disabled={status === 'connecting'}
                  onClick={() => onJoinGoogle(room || 'PUBLIC')}
                >
                  <span>Sign in with Google</span>
                </button>
                <button className="ctrl-btn" onClick={onOpenCustomizer}>
                  <User size={14} />
                  <span>Avatar</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

interface OnlineHudProps {
  roomCode: string;
  activeScene: SceneId;
  peers: RemotePlayerData[];
  onSwitchRoom: (roomCode: string) => void;
  onJoinPeerSet: (target: SpawnLocationId) => void;
  onEmote: (emote: EmoteId) => void;
  onSendChat: (text: string) => void;
  onDisconnect: () => void;
  onOpenCustomizer: () => void;
}

export function OnlineHud({
  roomCode,
  activeScene,
  peers,
  onSwitchRoom,
  onJoinPeerSet,
  onEmote,
  onSendChat,
  onDisconnect,
  onOpenCustomizer,
}: OnlineHudProps) {
  const [rosterOpen, setRosterOpen] = useState(false);
  const [chatText, setChatText] = useState('');
  const [roomDraft, setRoomDraft] = useState(roomCode);
  const [copied, setCopied] = useState(false);

  const sameSceneCount = peers.filter((p) => p.sceneId === activeScene).length;

  const copyRoom = async () => {
    try {
      await navigator.clipboard.writeText(roomCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Ignore
    }
  };

  const submitChat = () => {
    if (!chatText.trim()) return;
    onSendChat(chatText);
    setChatText('');
  };

  return (
    <>
      <div className="glass-panel online-pill">
        <button className="online-live-btn" onClick={() => setRosterOpen((v) => !v)}>
          <span className="online-dot" />
          <span>{roomCode}</span>
          <span className="online-count">
            {sameSceneCount + 1} here · {peers.length + 1} online
          </span>
        </button>
        <button className="jukebox-chip" onClick={() => void copyRoom()} title="Copy Room Code">
          {copied ? <Check size={11} /> : <Copy size={11} />}
        </button>
        <button className="jukebox-chip" onClick={onOpenCustomizer} title="Edit Avatar">
          <User size={11} />
        </button>
        <button className="jukebox-chip" onClick={onDisconnect} title="Leave Online Mode">
          <LogOut size={11} />
        </button>
      </div>

      {rosterOpen && (
        <div className="glass-panel online-roster">
          <div className="env-box-head">
            <span>ROOM · {roomCode}</span>
            <button className="jukebox-chip" onClick={() => setRosterOpen(false)}>
              <X size={10} />
            </button>
          </div>
          <div className="room-switch-row">
            <input
              className="studio-input sm"
              maxLength={16}
              value={roomDraft}
              onChange={(e) => setRoomDraft(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))}
              placeholder="Room code"
            />
            <button className="jukebox-chip on" onClick={() => onSwitchRoom(roomDraft || 'PUBLIC')}>
              Switch
            </button>
          </div>
          <div className="roster-list">
            {peers.length === 0 ? (
              <div className="roster-empty">
                Share room code <strong>{roomCode}</strong> with friends to explore together!
              </div>
            ) : (
              peers.map((p) => {
                const meta = SCENE_META[p.sceneId];
                return (
                  <div key={p.uid} className="roster-row">
                    <span className="roster-name">{p.name}</span>
                    <span className="roster-set">{meta?.title ?? p.sceneId}</span>
                    {p.sceneId !== activeScene && meta && (
                      <button
                        className="jukebox-chip on"
                        onClick={() => onJoinPeerSet(meta.defaultSpawn)}
                      >
                        Join
                      </button>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      <div className="glass-panel emote-chat-bar">
        <div className="emote-btns">
          {(['wave', 'dance', 'cheer'] as EmoteId[]).map((em) => (
            <button key={em} className="jukebox-chip" onClick={() => onEmote(em)}>
              {em.charAt(0).toUpperCase() + em.slice(1)}
            </button>
          ))}
        </div>
        <div className="chat-row">
          <input
            className="studio-input sm"
            maxLength={60}
            value={chatText}
            onChange={(e) => setChatText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                submitChat();
              }
            }}
            placeholder="Say hi…"
          />
          <button className="jukebox-chip on" onClick={submitChat} aria-label="Send chat">
            <Send size={11} />
          </button>
        </div>
      </div>
    </>
  );
}
