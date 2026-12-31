'use client';

import {
  onDisconnect,
  onValue,
  ref,
  remove,
  set,
  type DatabaseReference,
  type Unsubscribe,
} from 'firebase/database';
import { getFirebaseServices } from '@/lib/firebase';
import { avatarFingerprint, type AvatarConfig, type EmoteId, type RemotePlayerData } from '@/types/multiplayer';
import type { SceneId } from '@/types/sitcom';

export interface LocalPoseSnapshot {
  sceneId: SceneId;
  x: number;
  y: number;
  z: number;
  yaw: number;
  speed: number;
}

export function sanitizeRoomCode(raw: string): string {
  const clean = raw.toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 16);
  return clean || 'PUBLIC';
}

export class MultiplayerClient {
  private uid = '';
  private roomCode = 'PUBLIC';
  private avatar: AvatarConfig;
  private playerRef: DatabaseReference | null = null;
  private roomRef: DatabaseReference | null = null;
  private unsub: Unsubscribe | null = null;
  private connected = false;

  private lastSentAt = 0;
  private lastSentPose: LocalPoseSnapshot | null = null;
  private lastAvatarFp = '';
  private emote: EmoteId = 'none';
  private emoteSeq = 0;
  private emoteResetAt = 0;
  private chat = '';
  private chatSeq = 0;

  private readonly onPeers: (peers: RemotePlayerData[]) => void;

  constructor(avatar: AvatarConfig, onPeers: (peers: RemotePlayerData[]) => void) {
    this.avatar = avatar;
    this.onPeers = onPeers;
  }

  public getRoomCode(): string {
    return this.roomCode;
  }

  public isConnected(): boolean {
    return this.connected;
  }

  public async connect(uid: string, roomCode: string, initialPose: LocalPoseSnapshot): Promise<void> {
    await this.disconnect();
    this.uid = uid;
    this.roomCode = sanitizeRoomCode(roomCode);

    const { rtdb } = getFirebaseServices();
    this.roomRef = ref(rtdb, `rooms/${this.roomCode}/players`);
    this.playerRef = ref(rtdb, `rooms/${this.roomCode}/players/${uid}`);

    try {
      await onDisconnect(this.playerRef).remove();
    } catch (err) {
      console.warn('[Stage99 MP] onDisconnect setup failed:', err);
    }

    this.connected = true;
    this.lastSentPose = null;
    this.lastAvatarFp = '';
    this.pushLocalPose(initialPose, true);

    this.unsub = onValue(this.roomRef, (snap) => {
      const val = snap.val() as Record<string, RemotePlayerData> | null;
      if (!val) {
        this.onPeers([]);
        return;
      }
      const now = Date.now();
      const peers: RemotePlayerData[] = [];
      for (const [key, entry] of Object.entries(val)) {
        if (key === this.uid || !entry || typeof entry !== 'object') continue;
        // Drop stale ghosts older than 2 minutes if a tab crashed before disconnect
        if (typeof entry.updatedAt === 'number' && now - entry.updatedAt > 120_000) continue;
        peers.push({
          ...entry,
          uid: key,
          emote: entry.emote ?? 'none',
          emoteSeq: entry.emoteSeq ?? 0,
          speed: typeof entry.speed === 'number' ? entry.speed : 0,
        });
      }
      this.onPeers(peers);
    });
  }

  public pushLocalPose(pose: LocalPoseSnapshot, force = false): void {
    if (!this.connected || !this.playerRef) return;
    const now = Date.now();

    if (this.emote !== 'none' && now > this.emoteResetAt) {
      this.emote = 'none';
      this.emoteSeq += 1;
      force = true;
    }

    const fp = avatarFingerprint(this.avatar);
    const prev = this.lastSentPose;
    const dt = now - this.lastSentAt;

    if (!force && prev) {
      if (dt < 95) return; // Strict 10 Hz throttle
      const moved =
        Math.abs(pose.x - prev.x) > 0.03 ||
        Math.abs(pose.y - prev.y) > 0.03 ||
        Math.abs(pose.z - prev.z) > 0.03 ||
        Math.abs(pose.yaw - prev.yaw) > 0.045 ||
        Math.abs(pose.speed - prev.speed) > 0.25 ||
        pose.sceneId !== prev.sceneId ||
        fp !== this.lastAvatarFp;
      // Only send heartbeat every 20s if stationary
      if (!moved && dt < 20_000) return;
    }

    this.lastSentAt = now;
    this.lastSentPose = { ...pose };
    this.lastAvatarFp = fp;

    const cleanName = (this.avatar.displayName || 'Guest').trim().slice(0, 24) || 'Guest';
    const payload: Record<string, unknown> = {
      name: cleanName,
      sceneId: pose.sceneId,
      x: Number(pose.x.toFixed(3)),
      y: Number(pose.y.toFixed(3)),
      z: Number(pose.z.toFixed(3)),
      yaw: Number(pose.yaw.toFixed(3)),
      speed: Number(pose.speed.toFixed(2)),
      emote: this.emote,
      emoteSeq: this.emoteSeq,
      chat: this.chat,
      chatSeq: this.chatSeq,
      avatar: {
        ...this.avatar,
        displayName: cleanName,
      },
      updatedAt: now,
    };

    void set(this.playerRef, payload).catch((err) => {
      console.warn('[Stage99 MP] Sync write failed:', err);
    });
  }

  public sendEmote(emote: EmoteId, pose: LocalPoseSnapshot): void {
    this.emote = emote;
    this.emoteSeq += 1;
    this.emoteResetAt = Date.now() + 3400;
    this.pushLocalPose(pose, true);
  }

  public sendChat(text: string, pose: LocalPoseSnapshot): void {
    const clean = text.trim().slice(0, 60);
    if (!clean) return;
    this.chat = clean;
    this.chatSeq += 1;
    this.pushLocalPose(pose, true);
  }

  public updateAvatar(avatar: AvatarConfig, pose: LocalPoseSnapshot): void {
    this.avatar = avatar;
    this.pushLocalPose(pose, true);
  }

  public async disconnect(): Promise<void> {
    this.connected = false;
    if (this.unsub) {
      this.unsub();
      this.unsub = null;
    }
    if (this.playerRef) {
      try {
        await remove(this.playerRef);
      } catch {
        // Already disconnected
      }
      this.playerRef = null;
    }
    this.roomRef = null;
    this.onPeers([]);
  }
}
