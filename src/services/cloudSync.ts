import { normalizeRoomGridSize } from '../config/economy.ts';
import {
  DEFAULT_FLOOR_ID,
  DEFAULT_WALL_ID,
  getCatalogItem,
  getCosmeticItem,
  isFloorFinishId,
  isWallFinishId,
} from '../data/catalog.ts';
import { DEFAULT_ROOM_ID } from '../data/rooms.ts';
import type {
  CharacterId,
  CharacterStyle,
  PetCoatId,
  PlacedItem,
  RoomSlot,
  RoomThemeId,
  SpacedReviewTopic,
  StarterRoomTier,
  StudyArcId,
  StudySessionLog,
  TaskItem,
} from '../types/loftin.ts';
import { getSupabaseClient } from './supabaseClient.ts';
import { enqueueSyncEvent, flushSyncQueue, type SyncEvent } from './syncEngine.ts';
import { useRoomStore } from '../store/useRoomStore.ts';
import { useSessionStore } from '../store/useSessionStore.ts';
import { DEFAULT_CHARACTER_STYLE, useUserStore } from '../store/useUserStore.ts';

let isHydratingFromCloud = false;

export function isCloudHydrating(): boolean {
  return isHydratingFromCloud;
}

/**
 * Pulls user state from Supabase after sign-in and merges safely with any local Guest data.
 */
export async function pullAndMergeCloudState(userId: string): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (!supabase) return false;

  try {
    const [profileRes, invRes, layoutsRes, sessionsRes, tasksRes, reviewsRes] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
      supabase.from('user_inventory').select('item_id').eq('user_id', userId),
      supabase.from('room_layouts').select('room_id, placed_items').eq('user_id', userId),
      supabase
        .from('study_sessions')
        .select('*')
        .eq('user_id', userId)
        .order('completed_at', { ascending: false })
        .limit(200),
      supabase.from('tasks').select('*').eq('user_id', userId),
      supabase.from('review_topics').select('*').eq('user_id', userId),
    ]);

    const cloudProfile = profileRes.data as Record<string, unknown> | null;
    const cloudOwned = (invRes.data ?? []).map((r) => String((r as { item_id: string }).item_id));
    const cloudLayouts = (layoutsRes.data ?? []) as {
      room_id: string;
      placed_items: PlacedItem[];
    }[];
    const cloudSessionsRaw = (sessionsRes.data ?? []) as Record<string, unknown>[];
    const cloudTasksRaw = (tasksRes.data ?? []) as Record<string, unknown>[];
    const cloudReviewsRaw = (reviewsRes.data ?? []) as Record<string, unknown>[];

    const localUser = useUserStore.getState();
    const localRoom = useRoomStore.getState();
    const localSession = useSessionStore.getState();

    const cloudIsFresh =
      cloudOwned.length === 0 &&
      cloudSessionsRaw.length === 0 &&
      cloudLayouts.length === 0 &&
      cloudReviewsRaw.length === 0;
    const localHasProgress =
      localUser.ownedItemIds.length > 0 ||
      localSession.sessionLogs.length > 0 ||
      localSession.reviewTopics.length > 0;

    // Guest -> Account migration: upload local progress if cloud account is brand new
    if (cloudIsFresh && localHasProgress) {
      await pushFullLocalSnapshot(userId);
      return true;
    }

    isHydratingFromCloud = true;
    try {
      // 1. Merge User Store
      const mergedOwned = Array.from(new Set([...localUser.ownedItemIds, ...cloudOwned]));
      const nextCoins =
        typeof cloudProfile?.coins === 'number'
          ? Math.max(cloudProfile.coins, localUser.coins)
          : localUser.coins;

      const styleObj =
        cloudProfile?.character_style && typeof cloudProfile.character_style === 'object'
          ? {
              ...DEFAULT_CHARACTER_STYLE,
              ...(cloudProfile.character_style as Partial<CharacterStyle>),
            }
          : localUser.characterStyle;

      const mergedUnlocked: RoomThemeId[] = [DEFAULT_ROOM_ID];
      const cloudTier =
        typeof cloudProfile?.starter_room_tier === 'number'
          ? Math.max(0, Math.min(2, Math.floor(cloudProfile.starter_room_tier)))
          : 0;
      const mergedTier = Math.max(localUser.starterRoomTier, cloudTier) as StarterRoomTier;
      const safeActiveRoomId: RoomThemeId = DEFAULT_ROOM_ID;

      const cloudSettings =
        cloudProfile?.settings && typeof cloudProfile.settings === 'object'
          ? (cloudProfile.settings as Record<string, unknown>)
          : null;
      const rawGoal = Number(cloudSettings?.dailyGoalMinutes ?? localUser.dailyGoalMinutes);
      const safeGoal = Number.isFinite(rawGoal)
        ? Math.max(15, Math.min(480, Math.round(rawGoal)))
        : localUser.dailyGoalMinutes;
      const cloudFloorId =
        typeof cloudSettings?.activeFloorId === 'string' &&
        isFloorFinishId(cloudSettings.activeFloorId) &&
        mergedOwned.includes(cloudSettings.activeFloorId)
          ? cloudSettings.activeFloorId
          : localUser.activeFloorId ?? DEFAULT_FLOOR_ID;
      const cloudWallId =
        typeof cloudSettings?.activeWallId === 'string' &&
        isWallFinishId(cloudSettings.activeWallId) &&
        mergedOwned.includes(cloudSettings.activeWallId)
          ? cloudSettings.activeWallId
          : localUser.activeWallId ?? DEFAULT_WALL_ID;

      const cloudMaxGrid = normalizeRoomGridSize(
        Math.max(
          localUser.maxUnlockedGridSize,
          Number(cloudSettings?.maxUnlockedGridSize ?? (mergedTier === 2 ? 12 : mergedTier === 1 ? 10 : 8)),
        ),
      );
      const cloudExtraSlots = Math.max(
        localUser.extraRoomSlots,
        Math.min(4, Math.floor(Number(cloudSettings?.extraRoomSlots ?? 0))),
      );
      const cloudOwnedCoats: PetCoatId[] = Array.from(
        new Set<PetCoatId>([
          ...localUser.ownedPetCoats,
          ...(Array.isArray(cloudSettings?.ownedPetCoats)
            ? (cloudSettings.ownedPetCoats as PetCoatId[])
            : []),
        ]),
      );

      useUserStore.setState({
        coins: nextCoins,
        ownedItemIds: mergedOwned,
        dailyGoalMinutes: safeGoal,
        activeFloorId: cloudFloorId,
        activeWallId: cloudWallId,
        unlockedRooms: mergedUnlocked,
        starterRoomTier: mergedTier,
        maxUnlockedGridSize: cloudMaxGrid,
        extraRoomSlots: cloudExtraSlots,
        ownedPetCoats: cloudOwnedCoats,
        activeRoomId: safeActiveRoomId,
        activeCharacterId: 'vroid_student' as CharacterId,
        studyArc:
          typeof cloudProfile?.study_arc === 'string'
            ? (cloudProfile.study_arc as StudyArcId)
            : localUser.studyArc,
        characterStyle: styleObj,
      });

      // 2. Merge Per-Room Slots & Layouts
      const cloudSlots = Array.isArray(cloudSettings?.roomSlots)
        ? (cloudSettings.roomSlots as RoomSlot[])
        : [];
      if (cloudSlots.length > 0) {
        const mergedById = new Map<string, RoomSlot>();
        for (const s of localRoom.rooms) mergedById.set(s.id, s);
        for (const s of cloudSlots) {
          const existing = mergedById.get(s.id);
          if (!existing || (s.updatedAt ?? 0) >= (existing.updatedAt ?? 0)) {
            mergedById.set(s.id, s);
          }
        }
        const mergedRooms = Array.from(mergedById.values());
        const activeSlot =
          mergedRooms.find((r) => r.id === localRoom.activeRoomSlotId) ?? mergedRooms[0];
        useRoomStore.setState({
          rooms: mergedRooms,
          activeRoomSlotId: activeSlot.id,
          placedItemsByRoom: {
            starter_room: activeSlot.placedItems,
          },
        });
      } else if (cloudLayouts.length > 0) {
        const nextByRoom: Record<RoomThemeId, PlacedItem[]> = {
          ...localRoom.placedItemsByRoom,
        };
        for (const row of cloudLayouts) {
          if (row.room_id === 'starter_room' && Array.isArray(row.placed_items)) {
            nextByRoom.starter_room = row.placed_items;
          }
        }
        useRoomStore.setState({ placedItemsByRoom: nextByRoom });
      }

      // 3. Merge Study Sessions by ID
      if (cloudSessionsRaw.length > 0) {
        const byId = new Map<string, StudySessionLog>();
        for (const log of localSession.sessionLogs) {
          byId.set(log.id, log);
        }
        for (const row of cloudSessionsRaw) {
          const id = String(row.id);
          byId.set(id, {
            id,
            method: row.method as StudySessionLog['method'],
            durationMinutes: Number(row.duration_minutes ?? 0),
            completedFullCycle: Boolean(row.completed_full_cycle),
            focusRating: Number(row.focus_rating ?? 4) as StudySessionLog['focusRating'],
            reflectionNote:
              typeof row.reflection_note === 'string' ? row.reflection_note : undefined,
            coinsEarned: Number(row.coins_earned ?? 0),
            completedAt: row.completed_at ? Date.parse(String(row.completed_at)) : Date.now(),
          });
        }
        const mergedLogs = Array.from(byId.values()).sort((a, b) => b.completedAt - a.completedAt);
        useSessionStore.setState({ sessionLogs: mergedLogs });
      }

      // 4. Merge Tasks by ID
      if (cloudTasksRaw.length > 0) {
        const taskMap = new Map<string, TaskItem>();
        for (const t of localSession.tasks) {
          taskMap.set(t.id, t);
        }
        for (const row of cloudTasksRaw) {
          const id = String(row.id);
          taskMap.set(id, {
            id,
            title: String(row.title ?? ''),
            isCompleted: Boolean(row.is_completed),
            createdAt: row.created_at ? Date.parse(String(row.created_at)) : Date.now(),
            completedAt: row.completed_at ? Date.parse(String(row.completed_at)) : undefined,
            rewardedAt: row.rewarded_at ? Date.parse(String(row.rewarded_at)) : undefined,
          });
        }
        useSessionStore.setState({ tasks: Array.from(taskMap.values()) });
      }

      // 5. Merge Spaced Repetition Review Topics by ID
      if (cloudReviewsRaw.length > 0) {
        const reviewMap = new Map<string, SpacedReviewTopic>();
        for (const topic of localSession.reviewTopics) {
          reviewMap.set(topic.id, topic);
        }
        for (const row of cloudReviewsRaw) {
          const id = String(row.id);
          const incoming: SpacedReviewTopic = {
            id,
            title: String(row.title ?? ''),
            stageIndex: Number(row.stage_index ?? 0),
            nextReviewAt: row.next_review_at ? Date.parse(String(row.next_review_at)) : null,
            lastReviewedAt: row.last_reviewed_at
              ? Date.parse(String(row.last_reviewed_at))
              : undefined,
            createdAt: row.created_at ? Date.parse(String(row.created_at)) : Date.now(),
            completedReviews: Number(row.completed_reviews ?? 0),
          };
          const existing = reviewMap.get(id);
          if (!existing) {
            reviewMap.set(id, incoming);
          } else {
            const incomingStamp = incoming.lastReviewedAt ?? incoming.createdAt;
            const existingStamp = existing.lastReviewedAt ?? existing.createdAt;
            if (
              incoming.completedReviews > existing.completedReviews ||
              (incoming.completedReviews === existing.completedReviews &&
                incomingStamp >= existingStamp)
            ) {
              reviewMap.set(id, incoming);
            }
          }
        }
        const mergedReviews = Array.from(reviewMap.values()).sort(
          (a, b) => b.createdAt - a.createdAt,
        );
        useSessionStore.setState({ reviewTopics: mergedReviews });
      }
    } finally {
      isHydratingFromCloud = false;
    }

    // Flush any queued offline events now that we are authenticated
    await flushCloudSyncQueue(userId);
    return true;
  } catch {
    return false;
  }
}

export async function pushProfileToCloud(userId: string): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (!supabase || isHydratingFromCloud) return false;
  const u = useUserStore.getState();

  const { error } = await supabase.from('profiles').upsert(
    {
      id: userId,
      coins: u.coins,
      active_room_id: u.activeRoomId,
      unlocked_rooms: u.unlockedRooms,
      starter_room_tier: u.starterRoomTier,
      active_character_id: u.activeCharacterId,
      character_style: u.characterStyle,
      study_arc: u.studyArc,
      settings: {
        dailyGoalMinutes: u.dailyGoalMinutes,
        activeFloorId: u.activeFloorId,
        activeWallId: u.activeWallId,
        favoriteOutfits: u.favoriteOutfits,
        maxUnlockedGridSize: u.maxUnlockedGridSize,
        extraRoomSlots: u.extraRoomSlots,
        ownedPetCoats: u.ownedPetCoats,
        itemQuantities: u.itemQuantities,
        roomSlots: useRoomStore.getState().rooms,
      },
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' },
  );

  if (error) {
    enqueueSyncEvent('profile_updated', { userId });
    return false;
  }
  return true;
}

export async function pushRoomLayoutToCloud(
  userId: string,
  roomId: RoomThemeId,
  placedItems: PlacedItem[],
): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (!supabase || isHydratingFromCloud) return false;

  const { error } = await supabase.from('room_layouts').upsert(
    {
      user_id: userId,
      room_id: roomId,
      placed_items: placedItems,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,room_id' },
  );

  if (error) {
    enqueueSyncEvent('room_layout_saved', { userId, roomId, placedItems });
    return false;
  }
  return true;
}

export async function pushItemPurchaseToCloud(userId: string, itemId: string): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (!supabase || isHydratingFromCloud) return false;

  const price = getCatalogItem(itemId)?.price ?? getCosmeticItem(itemId)?.price ?? 0;
  const { error } = await supabase.rpc('rpc_buy_item', {
    p_item_id: itemId,
    p_price: price,
  });

  if (error) {
    enqueueSyncEvent('item_bought', { userId, itemId, price });
    return false;
  }
  return true;
}

export async function pushSessionToCloud(
  userId: string,
  log: StudySessionLog,
  taskBonusCount = 0,
): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (!supabase || isHydratingFromCloud) return false;

  const { error } = await supabase.rpc('rpc_complete_session', {
    p_session_id: log.id,
    p_method: log.method,
    p_duration_minutes: log.durationMinutes,
    p_completed_full_cycle: log.completedFullCycle,
    p_focus_rating: log.focusRating,
    p_task_bonus_count: taskBonusCount,
    p_reflection_note: log.reflectionNote ?? null,
  });

  if (error) {
    enqueueSyncEvent('session_completed', { userId, log, taskBonusCount });
    return false;
  }
  return true;
}

export async function pushReviewTopicToCloud(
  userId: string,
  topic: SpacedReviewTopic,
): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (!supabase || isHydratingFromCloud) return false;

  const { error } = await supabase.from('review_topics').upsert(
    {
      id: topic.id,
      user_id: userId,
      title: topic.title,
      stage_index: Math.max(0, Math.min(4, topic.stageIndex)),
      next_review_at:
        topic.nextReviewAt !== null ? new Date(topic.nextReviewAt).toISOString() : null,
      last_reviewed_at:
        topic.lastReviewedAt !== undefined
          ? new Date(topic.lastReviewedAt).toISOString()
          : null,
      completed_reviews: Math.max(0, topic.completedReviews),
      created_at: new Date(topic.createdAt).toISOString(),
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' },
  );

  if (error) {
    enqueueSyncEvent('review_topic_upserted', { userId, topic });
    return false;
  }
  return true;
}

export async function deleteReviewTopicFromCloud(
  userId: string,
  topicId: string,
): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (!supabase || isHydratingFromCloud) return false;

  const { error } = await supabase
    .from('review_topics')
    .delete()
    .eq('user_id', userId)
    .eq('id', topicId);

  if (error) {
    enqueueSyncEvent('review_topic_deleted', { userId, topicId });
    return false;
  }
  return true;
}

export async function pushFullLocalSnapshot(userId: string): Promise<void> {
  const supabase = getSupabaseClient();
  if (!supabase) return;

  await pushProfileToCloud(userId);

  const roomState = useRoomStore.getState();
  const starterItems = roomState.placedItemsByRoom.starter_room ?? [];
  if (starterItems.length > 0) {
    await pushRoomLayoutToCloud(userId, 'starter_room', starterItems);
  }

  const userState = useUserStore.getState();
  for (const itemId of userState.ownedItemIds) {
    await supabase
      .from('user_inventory')
      .upsert({ user_id: userId, item_id: itemId }, { onConflict: 'user_id,item_id', ignoreDuplicates: true });
  }

  const sessionState = useSessionStore.getState();
  for (const topic of sessionState.reviewTopics) {
    await pushReviewTopicToCloud(userId, topic);
  }
}

export async function flushCloudSyncQueue(userId: string): Promise<number> {
  const supabase = getSupabaseClient();
  if (!supabase) return 0;

  return flushSyncQueue(async (events: readonly SyncEvent[]) => {
    const syncedIds: string[] = [];
    for (const ev of events) {
      let ok = false;
      if (ev.type === 'profile_updated') {
        ok = await pushProfileToCloud(userId);
      } else if (ev.type === 'room_layout_saved') {
        const roomId = ev.payload.roomId as RoomThemeId;
        const placedItems = (ev.payload.placedItems as PlacedItem[]) ?? [];
        ok = await pushRoomLayoutToCloud(userId, roomId, placedItems);
      } else if (ev.type === 'item_bought') {
        ok = await pushItemPurchaseToCloud(userId, String(ev.payload.itemId));
      } else if (ev.type === 'session_completed' && ev.payload.log) {
        ok = await pushSessionToCloud(
          userId,
          ev.payload.log as StudySessionLog,
          Number(ev.payload.taskBonusCount ?? 0),
        );
      } else if (ev.type === 'review_topic_upserted' && ev.payload.topic) {
        ok = await pushReviewTopicToCloud(userId, ev.payload.topic as SpacedReviewTopic);
      } else if (ev.type === 'review_topic_deleted' && ev.payload.topicId) {
        ok = await deleteReviewTopicFromCloud(userId, String(ev.payload.topicId));
      }
      if (ok) syncedIds.push(ev.id);
    }
    return { syncedIds };
  });
}

export async function submitBetaFeedback(
  category: 'bug' | 'idea' | 'general',
  message: string,
  userId?: string | null,
): Promise<{ ok: boolean; savedToCloud: boolean }> {
  const clean = message.trim();
  if (!clean) return { ok: false, savedToCloud: false };

  const supabase = getSupabaseClient();
  if (supabase) {
    try {
      const { error } = await supabase.from('feedback').insert({
        user_id: userId ?? null,
        category,
        message: clean,
        user_agent: typeof navigator !== 'undefined' ? navigator.userAgent : null,
      });
      if (!error) {
        return { ok: true, savedToCloud: true };
      }
    } catch {
      // Fallback to local log below
    }
  }

  return { ok: true, savedToCloud: false };
}
