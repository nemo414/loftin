export type CameraMode = 'isometric' | 'topdown' | 'lockin';
export type CharacterState = 'Idle_Stand' | 'Walk' | 'Sit_Focus' | 'Sit_Break' | 'Celebrate';
export type StudyMethod =
  | 'pomodoro'
  | 'flowtime'
  | 'feynman'
  | 'active_recall'
  | 'interleaving'
  | 'sq3r'
  | 'spaced_repetition';
export type StudyMethodGroupId = 'focus_time' | 'comprehension_memory' | 'reading_practice';
export type Sq3rStep = 'survey' | 'question' | 'read' | 'recite' | 'review';
export type ItemLayer = 'flooring' | 'main' | 'surface' | 'wall';
export type WallId = 'wall_back' | 'wall_left';
export type RotationDeg = 0 | 90 | 180 | 270;
export type TimeOfDay = 'morning' | 'noon' | 'afternoon' | 'night';
export type SessionPhase = 'idle' | 'focus' | 'reflection' | 'break';
export type RenderStyle = 'flat3d' | 'pixel';
export type PixelPreset = 'diorama' | 'kairosoft';
export type PixelScale = 2 | 3 | 4;
export type RoomThemeId = 'starter_room';
export type CharacterId = 'vroid_student';
export type UserRole = 'admin' | 'user';
export type WeatherType = 'rain' | 'snow' | 'petals';
export type CosmeticCategory =
  | 'weather'
  | 'pet'
  | 'render_style'
  | 'floor_finish'
  | 'wall_finish';
export type StudyArcId = 'exam' | 'builder' | 'reader' | 'custom';
export type RoomLevel = 1 | 2 | 3 | 4 | 5;
export type StarterRoomTier = 0 | 1 | 2;
export type RoomGridSize = 8 | 10 | 12 | 16 | 20 | 24 | 30 | 40 | 50;
export type PetCoatId =
  | 'cream_calico'
  | 'tuxedo'
  | 'ginger'
  | 'grey_tabby'
  | 'midnight_black'
  | 'siamese';

export interface RoomPetConfig {
  enabled: boolean;
  name: string;
  coatId: PetCoatId;
}

export interface RoomFloor {
  level: number;
  name: string;
  floorFinishId: string;
  wallFinishId: string;
  placedItems: PlacedItem[];
}

export interface RoomSlot {
  id: string;
  name: string;
  gridSize: RoomGridSize;
  floorFinishId: string;
  wallFinishId: string;
  timeAtmosphereOverride?: TimeOfDay | null;
  placedItems: PlacedItem[];
  floors?: RoomFloor[];
  activeFloorLevel?: number;
  petConfig: RoomPetConfig;
  updatedAt: number;
}

export interface PendingDelivery {
  itemId: string;
  orderedAt: number;
}

export interface AuthUser {
  id: string;
  username: string;
  email: string;
  displayName: string;
  role: UserRole;
  createdAt: number;
}

export interface AuthAccount extends AuthUser {
  password: string; // Local offline testing only; replace with backend auth in production
}

export interface AuthResult {
  ok: boolean;
  error?: string;
}

export interface AuthStore {
  accounts: AuthAccount[];
  currentUser: AuthUser | null;
  login(identifier: string, password: string): Promise<AuthResult>;
  register(
    displayName: string,
    username: string,
    email: string,
    password: string,
  ): Promise<AuthResult>;
  loginWithGoogle(): Promise<AuthResult>;
  initAuthListener(): () => void;
  logout(): Promise<void>;
}

export type BlushStyle = 'none' | 'soft_peach' | 'rosy_pink' | 'sun_kissed' | 'berry';
export type AvatarHatId =
  | 'none'
  | 'bunny_beanie'
  | 'witch_hat'
  | 'beret'
  | 'bucket_hat'
  | 'cat_ears'
  | 'headphones'
  | 'ribbon_bow'
  | 'crown';
export type AvatarNeckId =
  | 'none'
  | 'necktie'
  | 'ribbon_scarf_gold'
  | 'ribbon_scarf_pink'
  | 'ribbon_scarf_blue'
  | 'pearl_necklace';

export interface CharacterStyle {
  sweaterTint: string;
  hairTint: string;
  glassesEnabled: boolean;
  glassesColor: string;
  blushStyle: BlushStyle;
  lipColor: string; // 'default' or hex
  eyeColor: string; // 'default' or hex
  frecklesEnabled: boolean;
  hatId: AvatarHatId;
  neckId: AvatarNeckId;
}

export interface SavedOutfit {
  id: string;
  name: string;
  characterId: CharacterId;
  style: CharacterStyle;
  createdAt: number;
}

export interface CosmeticItem {
  id: string;
  name: string;
  category: CosmeticCategory;
  description: string;
  price: number;
  color: string;
  weatherType?: WeatherType;
}

export interface RoomGridBounds {
  cols: number;
  rows: number;
}

export type ChairSeatStyle = 'task' | 'executive' | 'lounge';

export interface ChairAnchorConfig {
  offset: readonly [number, number, number];
  style: ChairSeatStyle;
}

export interface CatalogItem {
  id: string;
  name: string;
  layer: ItemLayer;
  price: number;
  footprint: [number, number]; // [width, depth] in grid units (or surface sub-grid units)
  occupiedOffsets?: readonly (readonly [number, number])[]; // Optional non-rectangular floor cell mask relative to [0, 0]
  color: string; // Primary procedural color hex
  modelUrl?: string; // Optional future .glb path
  surfaceRole?: 'underlay' | 'prop'; // Desk underlay (mat) allows props on top
  seatAnchor?: ChairAnchorConfig; // Data-driven seat anchor for chairs and lounge seating
  starterDefault?: boolean; // Granted to every player by default
}

export interface PlacedItem {
  instanceId: string;
  itemId: string;
  layer: ItemLayer;
  gridX?: number; // flooring/main only: smallest X cell AFTER rotation
  gridZ?: number; // flooring/main only: smallest Z cell AFTER rotation
  slotId?: string; // Legacy migration fallback for surface/wall
  surfaceId?: string; // For 'surface' nested sub-grid (e.g. 'main_desk')
  surfaceX?: number; // 0..cols-1 on the surface sub-grid AFTER rotation
  surfaceZ?: number; // 0..rows-1 on the surface sub-grid AFTER rotation
  wallId?: WallId; // For 'wall' 2D grid ('wall_back' | 'wall_left')
  wallX?: number; // 0..cols-1 horizontally along the wall
  wallY?: number; // 0..rows-1 vertically from bottom (0) to top (3)
  rotation: RotationDeg;
}

export interface TaskItem {
  id: string;
  title: string;
  isCompleted: boolean;
  createdAt: number;
  completedAt?: number;
  rewardedAt?: number; // set once the coin bonus is paid
}

export interface StudySessionLog {
  id: string;
  method: StudyMethod;
  durationMinutes: number;
  completedFullCycle: boolean;
  focusRating: 1 | 2 | 3 | 4 | 5;
  reflectionNote?: string;
  coinsEarned: number;
  completedAt: number;
}

export interface InterleavingState {
  topics: string[]; // 2-3 distinct topics
  currentIndex: number; // index into topics
  blockMs: number; // duration per topic block (default 25 min)
  blockStartedAt: number; // Date.now() when current block began
  completedBlocks: number; // count of finished blocks
  awaitingSwitch: boolean; // true when block ended and soft prompt awaits switch
}

export interface Sq3rState {
  step: Sq3rStep;
  surveyMs: number; // 2-3 min (default 3 min)
  readMs: number; // main reading timer (default 25 min)
  stepStartedAt: number; // Date.now() when current step began
  questions: string[]; // 1-3 key questions
  reciteSummary: string; // summary in user's own words
  reviewedQuestionIndices: number[];
}

export interface SpacedReviewTopic {
  id: string;
  title: string;
  stageIndex: number; // 0->Day1, 1->Day3, 2->Day7, 3->Day14, 4->Mastered
  nextReviewAt: number | null; // local start-of-day ms, null when mastered
  lastReviewedAt?: number;
  createdAt: number;
  completedReviews: number;
}

export interface StartSessionOptions {
  interleaving?: {
    topics: string[];
    blockMs: number;
  };
  sq3r?: {
    surveyMs: number;
    readMs: number;
  };
  reviewTopicId?: string;
  reviewTopicTitle?: string;
}

export interface ActiveSession {
  method: StudyMethod;
  phase: SessionPhase;
  startedAt: number; // start of the current phase
  focusMs: number; // planned focus length; 0 for flowtime
  breakMs: number; // 0 until known (flowtime)
  interleaving?: InterleavingState;
  sq3r?: Sq3rState;
  reviewTopicId?: string;
  reviewTopicTitle?: string;
}

export interface UserStore {
  coins: number; // starts at 50
  ownedItemIds: string[];
  itemQuantities: Record<string, number>;
  equippedChairId: string | null;
  atmosphereLock: TimeOfDay | null; // null = follow device clock
  focusCamera: CameraMode; // default 'lockin'
  batterySaver: boolean;
  showCharacter: boolean;
  isCameraLocked: boolean;
  notificationsEnabled: boolean;
  dailyGoalMinutes: number;
  unlockedRooms: RoomThemeId[];
  starterRoomTier: StarterRoomTier;
  maxUnlockedGridSize: RoomGridSize;
  extraRoomSlots: number;
  isPro: boolean;
  ownedPetCoats: PetCoatId[];
  renderStyle: RenderStyle;
  pixelPreset: PixelPreset;
  pixelScale: PixelScale;
  activeWeather: WeatherType | null;
  activePetId: string | null;
  activeFloorId: string;
  activeWallId: string;
  activeRoomId: RoomThemeId;
  activeCharacterId: CharacterId;
  characterStyle: CharacterStyle;
  favoriteOutfits: SavedOutfit[];
  studyArc: StudyArcId;
  unlockedChapters: string[];
  pendingDeliveries: PendingDelivery[];
  hasCompletedOnboarding: boolean;
  addCoins(amount: number): void;
  buyItem(itemId: string): boolean; // false if owned or too poor
  setAtmosphereLock(time: TimeOfDay | null): void;
  setFocusCamera(mode: CameraMode): void;
  toggleBatterySaver(): void;
  toggleShowCharacter(): void;
  toggleCameraLocked(): void;
  setNotificationsEnabled(enabled: boolean): void;
  setDailyGoalMinutes(minutes: number): void;
  setRenderStyle(style: RenderStyle): void;
  setPixelPreset(preset: PixelPreset): void;
  setPixelScale(scale: PixelScale): void;
  setActiveWeather(weather: WeatherType | null): void;
  setActivePetId(petId: string | null): void;
  setActiveFloorId(floorId: string): void;
  setActiveWallId(wallId: string): void;
  setActiveRoomId(roomId: RoomThemeId): void;
  unlockRoom(roomId: RoomThemeId, roomLevel: RoomLevel): boolean;
  expandStarterRoom(roomLevel: RoomLevel): boolean;
  unlockGridSize(size: RoomGridSize): boolean;
  buyExtraRoomSlot(): boolean;
  buyPetCoat(coatId: PetCoatId): boolean;
  setIsPro(isPro: boolean): void;
  setActiveCharacterId(characterId: CharacterId): void;
  setCharacterStyle(patch: Partial<CharacterStyle>): void;
  saveFavoriteOutfit(name: string, characterId: CharacterId, style: CharacterStyle): SavedOutfit;
  removeFavoriteOutfit(outfitId: string): void;
  setStudyArc(arc: StudyArcId): void;
  unlockChapter(chapterId: string): void;
  unboxDelivery(itemId: string): void;
  completeOnboarding(): void;
}

export interface RoomStore {
  cameraMode: CameraMode; // not persisted
  isEditMode: boolean; // not persisted
  rooms: RoomSlot[];
  activeRoomSlotId: string;
  placedItemsByRoom: Record<RoomThemeId, PlacedItem[]>;
  setCameraMode(mode: CameraMode): void;
  setEditMode(on: boolean): void;
  createRoomSlot(name?: string, gridSize?: RoomGridSize): RoomSlot | null;
  renameRoomSlot(slotId: string, name: string): boolean;
  switchRoomSlot(slotId: string): boolean;
  duplicateRoomSlot(slotId: string): RoomSlot | null;
  deleteRoomSlot(slotId: string): boolean;
  setActiveRoomGridSize(size: RoomGridSize): boolean;
  setActiveRoomFinishes(patch: { floorFinishId?: string; wallFinishId?: string }): void;
  setActiveRoomPetConfig(patch: Partial<RoomPetConfig>): void;
  setActiveRoomAtmosphere(override: TimeOfDay | null): void;
  addFloorToActiveRoom(): boolean;
  switchActiveFloor(level: number): boolean;
  placeItem(item: PlacedItem, roomId?: RoomThemeId): boolean;
  moveItem(instanceId: string, gridX: number, gridZ: number, roomId?: RoomThemeId): boolean;
  moveSurfaceItem(
    instanceId: string,
    surfaceId: string,
    surfaceX: number,
    surfaceZ: number,
    roomId?: RoomThemeId,
  ): boolean;
  moveWallItem(
    instanceId: string,
    wallId: WallId,
    wallX: number,
    wallY: number,
    roomId?: RoomThemeId,
  ): boolean;
  rotateItem(instanceId: string, roomId?: RoomThemeId): boolean;
  removeItem(instanceId: string, roomId?: RoomThemeId): void;
  setRoomItems(items: PlacedItem[], roomId?: RoomThemeId): void;
  resetRoomToDefault(roomId?: RoomThemeId): void;
}

export interface SessionStore {
  active: ActiveSession | null; // persisted, restored from Date.now()
  tasks: TaskItem[];
  sessionLogs: StudySessionLog[];
  reviewTopics: SpacedReviewTopic[];
  startSession(
    method: StudyMethod,
    focusMs: number,
    breakMs: number,
    options?: StartSessionOptions,
  ): void;
  finishFocus(): void;
  submitReflection(rating: StudySessionLog['focusRating'], note?: string): void;
  abortSession(): void;
  markInterleavingBlockReady(): void;
  advanceInterleavingTopic(): void;
  setSq3rStep(step: Sq3rStep): void;
  updateSq3rQuestions(questions: string[]): void;
  updateSq3rReciteSummary(summary: string): void;
  toggleSq3rReviewedQuestion(index: number): void;
  addReviewTopic(title: string): SpacedReviewTopic | null;
  completeReviewTopic(id: string): void;
  removeReviewTopic(id: string): void;
  addTask(title: string): void;
  toggleTask(id: string): void;
  removeTask(id: string): void;
}
