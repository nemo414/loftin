import { describe, expect, it } from 'vitest';
import { ROOM_THEMES } from '../data/rooms.ts';
import type { PlacedItem, RotationDeg } from '../types/loftin.ts';
import {
  computeDeskArmBaseRotZ,
  detectCharacterDeskContact,
  evaluateSupportPointWorldY,
  type ArmSupportPoint,
  type DeskContactInfo,
} from './deskInteraction.ts';
import {
  DEFAULT_SURFACE_ID,
  getDynamicChairTransform,
  getSurfaceGridsForRoom,
} from './gridUtils.ts';

const STARTER_BASE_DESK: PlacedItem = {
  instanceId: 'starter_desk_1',
  itemId: 'furn_desk_wood',
  layer: 'main',
  gridX: 2,
  gridZ: 0,
  rotation: 0,
};

const STARTER_BASE_CHAIR: PlacedItem = {
  instanceId: 'starter_chair_1',
  itemId: 'furn_chair_wood',
  layer: 'main',
  gridX: 3,
  gridZ: 2,
  rotation: 0,
};

const STARTER_NOTEBOOK: PlacedItem = {
  instanceId: 'starter_notebook_1',
  itemId: 'prop_notebook',
  layer: 'surface',
  surfaceId: DEFAULT_SURFACE_ID,
  surfaceX: 4,
  surfaceZ: 2,
  rotation: 0,
};

describe('detectCharacterDeskContact', () => {
  it('detects desk contact in all four room themes at default seated poses', () => {
    const starterItems: PlacedItem[] = [
      STARTER_BASE_DESK,
      STARTER_BASE_CHAIR,
      STARTER_NOTEBOOK,
    ];
    const starterChair = getDynamicChairTransform(starterItems);
    expect(starterChair).not.toBeNull();

    const starterContact = detectCharacterDeskContact({
      characterPosition: starterChair!.position,
      characterRotationY: starterChair!.rotationY,
      surfaces: getSurfaceGridsForRoom('starter_room', starterItems),
      roomId: 'starter_room',
      placedItems: starterItems,
    });
    expect(starterContact.isAtDesk).toBe(true);
    expect(starterContact.deskSurfaceY).toBeCloseTo(0.744, 3);
    expect(starterContact.activity).toBe('writing');

    for (const roomId of ['walnut_studio', 'nyc_apartment', 'indo_kos_rain'] as const) {
      const theme = ROOM_THEMES[roomId];
      const contact = detectCharacterDeskContact({
        characterPosition: theme.characterPosition,
        characterRotationY: theme.characterRotationY,
        surfaces: getSurfaceGridsForRoom(roomId),
        roomId,
      });
      expect(contact.isAtDesk).toBe(true);
      expect(contact.deskSurfaceY).toBeGreaterThan(0.74);
      expect(contact.deskSurfaceY).toBeLessThan(0.75);
      expect(contact.activity).toBe('typing');
    }
  });

  it('resolves starter room activity from surface items', () => {
    const chair = getDynamicChairTransform([STARTER_BASE_DESK, STARTER_BASE_CHAIR])!;

    const emptyItems: PlacedItem[] = [STARTER_BASE_DESK, STARTER_BASE_CHAIR];
    expect(
      detectCharacterDeskContact({
        characterPosition: chair.position,
        characterRotationY: chair.rotationY,
        surfaces: getSurfaceGridsForRoom('starter_room', emptyItems),
        roomId: 'starter_room',
        placedItems: emptyItems,
      }).activity,
    ).toBe('desk_rest');

    const laptopItems: PlacedItem[] = [
      STARTER_BASE_DESK,
      STARTER_BASE_CHAIR,
      {
        instanceId: 'laptop_1',
        itemId: 'prop_laptop',
        layer: 'surface',
        surfaceId: DEFAULT_SURFACE_ID,
        surfaceX: 2,
        surfaceZ: 1,
        rotation: 0,
      },
    ];
    expect(
      detectCharacterDeskContact({
        characterPosition: chair.position,
        characterRotationY: chair.rotationY,
        surfaces: getSurfaceGridsForRoom('starter_room', laptopItems),
        roomId: 'starter_room',
        placedItems: laptopItems,
      }).activity,
    ).toBe('typing');

    const monitorItems: PlacedItem[] = [
      STARTER_BASE_DESK,
      STARTER_BASE_CHAIR,
      STARTER_NOTEBOOK,
      {
        instanceId: 'monitor_1',
        itemId: 'prop_monitor_uw',
        layer: 'surface',
        surfaceId: DEFAULT_SURFACE_ID,
        surfaceX: 1,
        surfaceZ: 0,
        rotation: 0,
      },
    ];
    expect(
      detectCharacterDeskContact({
        characterPosition: chair.position,
        characterRotationY: chair.rotationY,
        surfaces: getSurfaceGridsForRoom('starter_room', monitorItems),
        roomId: 'starter_room',
        placedItems: monitorItems,
      }).activity,
    ).toBe('typing');

    // Theme monitors and new monitor setup collection all trigger typing.
    for (const monId of [
      'prop_monitor_studio',
      'prop_monitor_triple',
      'prop_laptop_red',
      'prop_monitor_single',
      'prop_monitor_dual',
      'prop_monitor_dev',
      'prop_monitor_hex',
      'prop_monitor_stacked_laptop',
      'prop_monitor_tie',
      'prop_monitor_dual_arm',
    ] as const) {
      const items: PlacedItem[] = [
        STARTER_BASE_DESK,
        STARTER_BASE_CHAIR,
        {
          instanceId: `m_${monId}`,
          itemId: monId,
          layer: 'surface',
          surfaceId: DEFAULT_SURFACE_ID,
          surfaceX: 1,
          surfaceZ: 0,
          rotation: 0,
        },
      ];
      expect(
        detectCharacterDeskContact({
          characterPosition: chair.position,
          characterRotationY: chair.rotationY,
          surfaces: getSurfaceGridsForRoom('starter_room', items),
          roomId: 'walnut_studio',
          placedItems: items,
        }).activity,
        monId,
      ).toBe('typing');
    }

    expect(
      detectCharacterDeskContact({
        characterPosition: chair.position,
        characterRotationY: chair.rotationY,
        surfaces: getSurfaceGridsForRoom('starter_room', emptyItems),
        roomId: 'walnut_studio',
        placedItems: emptyItems,
      }).activity,
    ).toBe('desk_rest');
  });

  it('returns idle_away when chair is moved away, rotated away, or desk is removed', () => {
    const farItems: PlacedItem[] = [
      STARTER_BASE_DESK,
      { ...STARTER_BASE_CHAIR, gridZ: 4 },
      STARTER_NOTEBOOK,
    ];
    const farChair = getDynamicChairTransform(farItems)!;
    const farContact = detectCharacterDeskContact({
      characterPosition: farChair.position,
      characterRotationY: farChair.rotationY,
      surfaces: getSurfaceGridsForRoom('starter_room', farItems),
      roomId: 'starter_room',
      placedItems: farItems,
    });
    expect(farContact.isAtDesk).toBe(false);
    expect(farContact.activity).toBe('idle_away');

    for (const badRot of [90, 180] as const) {
      const turnedItems: PlacedItem[] = [
        STARTER_BASE_DESK,
        { ...STARTER_BASE_CHAIR, rotation: badRot },
        STARTER_NOTEBOOK,
      ];
      const turnedChair = getDynamicChairTransform(turnedItems)!;
      const turnedContact = detectCharacterDeskContact({
        characterPosition: turnedChair.position,
        characterRotationY: turnedChair.rotationY,
        surfaces: getSurfaceGridsForRoom('starter_room', turnedItems),
        roomId: 'starter_room',
        placedItems: turnedItems,
      });
      expect(turnedContact.isAtDesk).toBe(false);
      expect(turnedContact.activity).toBe('idle_away');
    }

    const noDeskItems: PlacedItem[] = [STARTER_BASE_CHAIR];
    const chairOnly = getDynamicChairTransform(noDeskItems)!;
    const noDeskContact = detectCharacterDeskContact({
      characterPosition: chairOnly.position,
      characterRotationY: chairOnly.rotationY,
      surfaces: getSurfaceGridsForRoom('starter_room', noDeskItems),
      roomId: 'starter_room',
      placedItems: noDeskItems,
    });
    expect(noDeskContact.isAtDesk).toBe(false);
    expect(noDeskContact.activity).toBe('idle_away');
  });

  it('tracks desk contact when both desk and chair are moved and rotated together', () => {
    const cases: readonly {
      rotation: RotationDeg;
      deskGrid: readonly [number, number];
      chairGrid: readonly [number, number];
    }[] = [
      { rotation: 90, deskGrid: [1, 2], chairGrid: [3, 3] },
      { rotation: 180, deskGrid: [2, 4], chairGrid: [3, 3] },
      { rotation: 270, deskGrid: [4, 2], chairGrid: [3, 3] },
    ];

    for (const tc of cases) {
      const items: PlacedItem[] = [
        {
          ...STARTER_BASE_DESK,
          gridX: tc.deskGrid[0],
          gridZ: tc.deskGrid[1],
          rotation: tc.rotation,
        },
        {
          ...STARTER_BASE_CHAIR,
          gridX: tc.chairGrid[0],
          gridZ: tc.chairGrid[1],
          rotation: tc.rotation,
        },
        STARTER_NOTEBOOK,
      ];
      const chair = getDynamicChairTransform(items)!;
      const contact = detectCharacterDeskContact({
        characterPosition: chair.position,
        characterRotationY: chair.rotationY,
        surfaces: getSurfaceGridsForRoom('starter_room', items),
        roomId: 'starter_room',
        placedItems: items,
      });
      expect(contact.isAtDesk).toBe(true);
      expect(contact.deskSurfaceY).toBeCloseTo(0.744, 3);
      expect(contact.activity).toBe('writing');
    }
  });

  it('detects desk contact inside the seating bay of all 6 architectural desks', () => {
    const cases: readonly {
      itemId: string;
      deskGrid: readonly [number, number];
      chairGrid: readonly [number, number];
    }[] = [
      { itemId: 'furn_desk_compact', deskGrid: [2, 0], chairGrid: [2, 2] },
      { itemId: 'furn_desk_exec_curve', deskGrid: [2, 0], chairGrid: [3, 2] },
      { itemId: 'furn_desk_l_left', deskGrid: [2, 0], chairGrid: [3, 2] },
      { itemId: 'furn_desk_l_right', deskGrid: [2, 0], chairGrid: [4, 2] },
      { itemId: 'furn_desk_corner', deskGrid: [2, 0], chairGrid: [3, 2] },
      { itemId: 'furn_desk_command', deskGrid: [2, 0], chairGrid: [3, 2] },
    ];

    for (const tc of cases) {
      const items: PlacedItem[] = [
        {
          instanceId: `desk-${tc.itemId}`,
          itemId: tc.itemId,
          layer: 'main',
          gridX: tc.deskGrid[0],
          gridZ: tc.deskGrid[1],
          rotation: 0,
        },
        {
          instanceId: `chair-${tc.itemId}`,
          itemId: 'furn_chair_wood',
          layer: 'main',
          gridX: tc.chairGrid[0],
          gridZ: tc.chairGrid[1],
          rotation: 0,
        },
      ];
      const chair = getDynamicChairTransform(items);
      expect(chair, tc.itemId).not.toBeNull();
      const contact = detectCharacterDeskContact({
        characterPosition: chair!.position,
        characterRotationY: chair!.rotationY,
        surfaces: getSurfaceGridsForRoom('starter_room', items),
        roomId: 'starter_room',
        placedItems: items,
      });
      expect(contact.isAtDesk, tc.itemId).toBe(true);
      expect(contact.deskSurfaceY, tc.itemId).toBeCloseTo(0.744, 3);
    }
  });

  it('detects typing contact when 2x2 CEO Boss Chair sits inside Command Cockpit Desk across all 4 rotations', () => {
    const cases: readonly {
      rotation: RotationDeg;
      deskGrid: readonly [number, number];
      chairGrid: readonly [number, number];
    }[] = [
      { rotation: 0, deskGrid: [2, 0], chairGrid: [3, 2] },
      { rotation: 90, deskGrid: [2, 2], chairGrid: [4, 3] },
      { rotation: 180, deskGrid: [2, 2], chairGrid: [3, 1] },
      { rotation: 270, deskGrid: [2, 2], chairGrid: [1, 3] },
    ];

    for (const tc of cases) {
      const items: PlacedItem[] = [
        {
          instanceId: 'cmd-desk',
          itemId: 'furn_desk_command',
          layer: 'main',
          gridX: tc.deskGrid[0],
          gridZ: tc.deskGrid[1],
          rotation: tc.rotation,
        },
        {
          instanceId: 'boss-chair',
          itemId: 'furn_chair_boss',
          layer: 'main',
          gridX: tc.chairGrid[0],
          gridZ: tc.chairGrid[1],
          rotation: tc.rotation,
        },
        {
          instanceId: 'cmd-mon',
          itemId: 'prop_monitor_hex',
          layer: 'surface',
          surfaceId: DEFAULT_SURFACE_ID,
          surfaceX: 1,
          surfaceZ: 0,
          rotation: 0,
        },
      ];
      const chair = getDynamicChairTransform(items);
      expect(chair, `rot=${tc.rotation}`).not.toBeNull();
      const contact = detectCharacterDeskContact({
        characterPosition: chair!.position,
        characterRotationY: chair!.rotationY,
        surfaces: getSurfaceGridsForRoom('starter_room', items),
        roomId: 'starter_room',
        placedItems: items,
      });
      expect(contact.isAtDesk, `rot=${tc.rotation}`).toBe(true);
      expect(contact.deskSurfaceY, `rot=${tc.rotation}`).toBeCloseTo(0.744, 3);
      expect(contact.activity, `rot=${tc.rotation}`).toBe('typing');
    }
  });
});

describe('computeDeskArmBaseRotZ', () => {
  const deskContactTyping: DeskContactInfo = {
    isAtDesk: true,
    deskSurfaceY: 0.745,
    deskFrontEdgeDist: 0.28,
    lateralOffset: 0,
    activity: 'typing',
  };

  const deskContactBreak: DeskContactInfo = {
    isAtDesk: true,
    deskSurfaceY: 0.745,
    deskFrontEdgeDist: 0.28,
    lateralOffset: 0,
    activity: 'desk_rest',
  };

  const profiles: readonly {
    label: string;
    torsoBaseX: number;
    torsoBaseY: number;
    armLocalX: number;
    armLocalY: number;
    supportPoints: readonly ArmSupportPoint[];
  }[] = [
    {
      label: 'Yuki (post-lift)',
      torsoBaseX: 0.02,
      torsoBaseY: 0.59,
      armLocalX: -0.01,
      armLocalY: 0.31,
      supportPoints: [
        { relX: -0.33, relY: -0.151 },
        { relX: -0.39, relY: -0.152 },
        { relX: -0.455, relY: -0.144 },
      ],
    },
    {
      label: 'Peter (post-lift)',
      torsoBaseX: 0.02,
      torsoBaseY: 0.52,
      armLocalX: -0.01,
      armLocalY: 0.34,
      supportPoints: [
        { relX: -0.32, relY: -0.114 },
        { relX: -0.392, relY: -0.113 },
        { relX: -0.43, relY: -0.104 },
      ],
    },
    {
      label: 'Peter (worst-case pre-lift)',
      torsoBaseX: 0.02,
      torsoBaseY: 0.52,
      armLocalX: -0.01,
      armLocalY: 0.34,
      supportPoints: [
        { relX: -0.222, relY: -0.194 },
        { relX: -0.392, relY: -0.179 },
        { relX: -0.43, relY: -0.17 },
      ],
    },
  ];

  it('keeps every over-desk support point strictly at or above desk surface without floating', () => {
    for (const profile of profiles) {
      for (const torsoTiltZ of [0.06, -0.02]) {
        for (const breathOffset of [-0.007, 0.007]) {
          for (const contact of [deskContactTyping, deskContactBreak]) {
            const params = {
              ...profile,
              isArmChildOfTorso: true,
              torsoTiltZ,
              breathOffset,
              deskContact: contact,
            };
            const armRotZ = computeDeskArmBaseRotZ(params);
            const overDeskPts = profile.supportPoints.filter(
              (pt) => pt.relX <= -0.25,
            );
            let lowestY = Infinity;
            for (const pt of overDeskPts) {
              const y = evaluateSupportPointWorldY(params, pt, armRotZ);
              expect(y, `${profile.label} tilt=${torsoTiltZ}`).toBeGreaterThanOrEqual(
                contact.deskSurfaceY! - 1e-4,
              );
              lowestY = Math.min(lowestY, y);
            }
            expect(lowestY, `${profile.label} float check`).toBeLessThanOrEqual(
              contact.deskSurfaceY! + 0.05,
            );
          }
        }
      }
    }
  });

  it('relaxes arms onto lap above skirt height when away from desk', () => {
    const awayContact: DeskContactInfo = {
      isAtDesk: false,
      deskSurfaceY: null,
      deskFrontEdgeDist: null,
      lateralOffset: 0,
      activity: 'idle_away',
    };

    for (const profile of profiles.slice(0, 2)) {
      const params = {
        ...profile,
        isArmChildOfTorso: true,
        torsoTiltZ: -0.02,
        breathOffset: 0,
        deskContact: awayContact,
      };
      const armRotZ = computeDeskArmBaseRotZ(params);
      expect(armRotZ).toBeGreaterThan(0.15);
      const handPt = profile.supportPoints[profile.supportPoints.length - 1];
      const handY = evaluateSupportPointWorldY(params, handPt, armRotZ);
      expect(handY).toBeLessThan(0.7);
      expect(handY).toBeGreaterThanOrEqual(0.62);
    }
  });
});
