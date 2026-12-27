import { useState } from 'react';

interface ItemThumbnailProps {
  itemId: string;
  accentColor: string;
  isDark?: boolean;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'boxed' | 'bare';
  footprint?: string;
}

function renderArtwork(itemId: string, accentColor: string) {
  switch (itemId) {
    case 'furn_desk_wood':
      return (
        <g>
          <ellipse cx="32" cy="50" rx="23" ry="4" fill="#000" opacity="0.14" />
          {/* Legs */}
          <rect x="13" y="29" width="4" height="20" rx="1" fill="#A67E55" />
          <rect x="47" y="29" width="4" height="20" rx="1" fill="#A67E55" />
          <rect x="19" y="28" width="3" height="17" rx="1" fill="#8C6742" opacity="0.7" />
          <rect x="42" y="28" width="3" height="17" rx="1" fill="#8C6742" opacity="0.7" />
          {/* Oak tabletop */}
          <polygon points="8,27 16,20 48,20 56,27" fill="#D8B38B" />
          <rect x="8" y="27" width="48" height="5" rx="1.5" fill="#B99065" />
        </g>
      );

    case 'furn_chair_wood':
      return (
        <g>
          <ellipse cx="32" cy="52" rx="14" ry="3.5" fill="#000" opacity="0.14" />
          {/* Backrest */}
          <rect x="20" y="13" width="24" height="16" rx="3" fill="#C69D72" />
          <rect x="22" y="16" width="20" height="4" rx="1" fill="#B0875E" opacity="0.55" />
          {/* Legs */}
          <rect x="20" y="34" width="3.5" height="17" rx="1" fill="#9E764E" />
          <rect x="40.5" y="34" width="3.5" height="17" rx="1" fill="#9E764E" />
          <rect x="24" y="34" width="3" height="14" rx="1" fill="#8A643F" opacity="0.7" />
          <rect x="37" y="34" width="3" height="14" rx="1" fill="#8A643F" opacity="0.7" />
          {/* Seat */}
          <rect x="18" y="31" width="28" height="5" rx="2" fill="#D1A97E" />
        </g>
      );

    case 'prop_notebook':
      return (
        <g>
          <rect x="17" y="13" width="32" height="40" rx="3.5" fill="#000" opacity="0.12" transform="translate(1.5 2)" />
          <rect x="16" y="12" width="32" height="40" rx="3" fill="#FAF6F0" />
          <rect x="16" y="12" width="6.5" height="40" rx="2.5" fill="#D96B43" />
          <line x1="27" y1="22" x2="43" y2="22" stroke="#D8CEC0" strokeWidth="2" strokeLinecap="round" />
          <line x1="27" y1="28" x2="43" y2="28" stroke="#D8CEC0" strokeWidth="2" strokeLinecap="round" />
          <line x1="27" y1="34" x2="39" y2="34" stroke="#D8CEC0" strokeWidth="2" strokeLinecap="round" />
          {/* Wooden pencil */}
          <g transform="rotate(-14 48 34)">
            <rect x="46" y="18" width="4.5" height="28" rx="1.5" fill="#E6B85C" />
            <rect x="46" y="16" width="4.5" height="4" rx="1" fill="#D98A82" />
            <polygon points="46,46 50.5,46 48.25,51" fill="#F0DFC2" />
          </g>
        </g>
      );

    case 'prop_clock_led':
      return (
        <g>
          <ellipse cx="32" cy="49" rx="20" ry="4" fill="#000" opacity="0.14" />
          <rect x="11" y="21" width="42" height="24" rx="4.5" fill="#2B2927" />
          <rect x="14.5" y="24.5" width="35" height="17" rx="2.5" fill="#17191E" />
          <text
            x="32"
            y="37"
            textAnchor="middle"
            fontFamily="monospace"
            fontSize="11.5"
            fontWeight="700"
            fill="#FFE2A8"
          >
            10:24
          </text>
        </g>
      );

    case 'prop_laptop':
      return (
        <g>
          <ellipse cx="32" cy="50" rx="22" ry="4" fill="#000" opacity="0.14" />
          {/* Screen lid */}
          <rect x="14" y="15" width="36" height="24" rx="3" fill="#BFC3CB" />
          <rect x="16.5" y="17.5" width="31" height="19" rx="1.8" fill="#2E3554" />
          <path d="M16.5 31l10-6 8 5 7-4 6 5v5.5h-31z" fill="#7D5FA8" opacity="0.85" />
          <circle cx="32" cy="24" r="4" fill="none" stroke="#FFD699" strokeWidth="1.8" />
          {/* Base deck */}
          <polygon points="8,46 14,39 50,39 56,46" fill="#D5D7DC" />
          <polygon points="14,43 17,40.5 47,40.5 50,43" fill="#2C2F36" opacity="0.85" />
        </g>
      );

    case 'prop_mug':
      return (
        <g>
          <ellipse cx="32" cy="50" rx="16" ry="4.5" fill="#000" opacity="0.14" />
          {/* Steam */}
          <path d="M26 17c-2-3 2-5 0-8" stroke="#D96B43" strokeWidth="1.8" strokeLinecap="round" fill="none" opacity="0.55" />
          <path d="M33 15c-2-3 2-5 0-8" stroke="#D96B43" strokeWidth="1.8" strokeLinecap="round" fill="none" opacity="0.7" />
          {/* Handle */}
          <path d="M42 29h4a5 5 0 0 1 0 10h-4" stroke="#B85330" strokeWidth="3.2" fill="none" strokeLinecap="round" />
          {/* Mug body */}
          <rect x="20" y="24" width="22" height="24" rx="5" fill="#D96B43" />
          <rect x="20" y="24" width="10" height="24" rx="4" fill="#E6815B" opacity="0.45" />
          {/* Coffee top */}
          <ellipse cx="31" cy="25.5" rx="9.5" ry="3.2" fill="#4A3222" />
          <ellipse cx="31" cy="25.5" rx="7" ry="2" fill="#6B4730" opacity="0.65" />
        </g>
      );

    case 'prop_books':
      return (
        <g>
          <ellipse cx="32" cy="51" rx="20" ry="4" fill="#000" opacity="0.14" />
          {/* Bottom sage book */}
          <rect x="12" y="38" width="40" height="10" rx="2.5" fill="#7A9A7E" />
          <rect x="15" y="40.5" width="34" height="5" rx="1" fill="#F5EFE6" opacity="0.85" />
          {/* Middle terracotta book */}
          <rect x="15" y="28" width="36" height="10" rx="2.5" fill="#D96B43" />
          <rect x="18" y="30.5" width="30" height="5" rx="1" fill="#F5EFE6" opacity="0.85" />
          {/* Top cream book */}
          <rect x="18" y="19" width="30" height="9" rx="2.5" fill="#E5D9C8" />
          <rect x="21" y="21.5" width="24" height="4" rx="1" fill="#FFFDF9" />
          {/* Bookmark ribbon */}
          <path d="M38 28v8l2.5-2 2.5 2v-8z" fill="#C84B31" />
        </g>
      );

    case 'prop_cactus':
      return (
        <g>
          <ellipse cx="32" cy="52" rx="14" ry="4" fill="#000" opacity="0.14" />
          {/* Pot */}
          <path d="M21 36h22l-3 15H24l-3-15z" fill="#C86A4B" />
          <rect x="19" y="33" width="26" height="5" rx="2" fill="#D97B5C" />
          {/* Soil */}
          <ellipse cx="32" cy="34" rx="10" ry="2.2" fill="#5A4636" />
          {/* Main cactus */}
          <rect x="26" y="15" width="12" height="20" rx="6" fill="#6C946B" />
          <path d="M32 16v18" stroke="#537852" strokeWidth="1.4" opacity="0.55" />
          {/* Side arm */}
          <path d="M38 24h4a3 3 0 0 1 3 3v1a3 3 0 0 1-3 3h-4" stroke="#6C946B" strokeWidth="5" strokeLinecap="round" fill="none" />
          {/* Yellow bloom */}
          <circle cx="32" cy="14" r="3.4" fill="#F2C864" />
        </g>
      );

    case 'wall_poster_1':
      return (
        <g>
          <rect x="17" y="11" width="32" height="44" rx="3.5" fill="#000" opacity="0.12" transform="translate(2 2)" />
          <rect x="16" y="10" width="32" height="44" rx="3" fill="#A8845E" />
          <rect x="19.5" y="13.5" width="25" height="37" rx="1.5" fill="#F5EFE4" />
          <circle cx="32" cy="24" r="6.5" fill="#D96B43" />
          <path d="M22 46V35a10 10 0 0 1 20 0v11z" fill="#7A9A7E" />
          <path d="M26 46v-7a6 6 0 0 1 12 0v7z" fill="#E5B89B" opacity="0.7" />
        </g>
      );

    case 'wall_window_wood':
      return (
        <g>
          <defs>
            <linearGradient id="winSkyGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#93C4E8" />
              <stop offset="100%" stopColor="#FFE9C8" />
            </linearGradient>
          </defs>
          <rect x="11" y="13" width="42" height="38" rx="3" fill="#000" opacity="0.12" transform="translate(1.5 2)" />
          {/* Sky glass panes */}
          <rect x="13" y="15" width="38" height="34" rx="2" fill="url(#winSkyGrad)" />
          {/* Soft sun glow & reflection streaks */}
          <circle cx="24" cy="24" r="5" fill="#FFF8E2" opacity="0.85" />
          <path d="M16 40l10-12h4l-10 12z" fill="#FFFFFF" opacity="0.28" />
          <path d="M36 42l8-10h3l-8 10z" fill="#FFFFFF" opacity="0.24" />
          {/* Outer oak frame */}
          <rect x="11" y="13" width="42" height="38" rx="2.5" fill="none" stroke="#C8A986" strokeWidth="4" />
          {/* Center mullion */}
          <rect x="30.5" y="13" width="3" height="38" fill="#D4B796" />
          {/* Protruding bottom windowsill */}
          <rect x="8" y="48" width="48" height="5" rx="1.8" fill="#B6926D" />
        </g>
      );

    case 'wall_clock':
      return (
        <g>
          <circle cx="33" cy="34" r="19" fill="#000" opacity="0.12" />
          <circle cx="32" cy="32" r="19" fill="#A8845E" />
          <circle cx="32" cy="32" r="15.5" fill="#F5F1E8" />
          {/* Hour markers */}
          <circle cx="32" cy="20" r="1.2" fill="#8C7A68" />
          <circle cx="44" cy="32" r="1.2" fill="#8C7A68" />
          <circle cx="32" cy="44" r="1.2" fill="#8C7A68" />
          <circle cx="20" cy="32" r="1.2" fill="#8C7A68" />
          {/* Hands */}
          <line x1="32" y1="32" x2="32" y2="22" stroke="#2C2A29" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="32" y1="32" x2="40" y2="32" stroke="#2C2A29" strokeWidth="2" strokeLinecap="round" />
          <circle cx="32" cy="32" r="2.5" fill="#D96B43" />
        </g>
      );

    case 'prop_lamp':
      return (
        <g>
          <ellipse cx="32" cy="52" rx="15" ry="4" fill="#000" opacity="0.14" />
          {/* Warm glow */}
          <circle cx="32" cy="26" r="16" fill="#FFCA7A" opacity="0.28" />
          {/* Base & stem */}
          <ellipse cx="32" cy="50" rx="10" ry="3.5" fill="#C49347" />
          <rect x="29.5" y="30" width="5" height="20" rx="2" fill="#D8A95B" />
          {/* Mushroom dome */}
          <path d="M16 32a16 15 0 0 1 32 0z" fill="#FFF0D2" />
          <ellipse cx="32" cy="32" rx="16" ry="3.5" fill="#F7D393" />
        </g>
      );

    case 'floor_rug_1':
      return (
        <g>
          <polygon points="32,16 56,30 32,48 8,34" fill="#B8B5AE" />
          <polygon points="32,20 50,30.5 32,44 14,33.5" fill="#D2CEC6" />
          <polygon points="32,24 44,31 32,40 20,33" fill="#B8B5AE" opacity="0.55" />
          {/* Fringe accents */}
          <line x1="10" y1="36" x2="29" y2="48" stroke="#9B978E" strokeWidth="1.4" strokeDasharray="2 2" />
          <line x1="35" y1="16" x2="54" y2="28" stroke="#9B978E" strokeWidth="1.4" strokeDasharray="2 2" />
        </g>
      );

    case 'prop_deskmat':
      return (
        <g>
          <rect x="9" y="20" width="46" height="26" rx="5" fill="#5C616B" />
          <rect x="12" y="23" width="40" height="20" rx="3" fill="none" stroke="#858B96" strokeWidth="1" strokeDasharray="2.5 2" />
          {/* Keyboard silhouette */}
          <rect x="16" y="28" width="22" height="10" rx="2" fill="#E8E3DA" opacity="0.85" />
          <line x1="19" y1="31.5" x2="35" y2="31.5" stroke="#5C616B" strokeWidth="1.5" strokeDasharray="2 1.5" />
          <line x1="19" y1="35" x2="35" y2="35" stroke="#5C616B" strokeWidth="1.5" strokeDasharray="2 1.5" />
          {/* Mouse */}
          <rect x="42" y="29" width="6" height="9" rx="3" fill="#E8E3DA" opacity="0.85" />
        </g>
      );

    case 'furn_stool':
      return (
        <g>
          <ellipse cx="32" cy="52" rx="16" ry="4" fill="#000" opacity="0.14" />
          {/* Legs */}
          <line x1="22" y1="31" x2="18" y2="50" stroke="#B58B62" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="42" y1="31" x2="46" y2="50" stroke="#B58B62" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="27" y1="32" x2="25" y2="48" stroke="#9A724B" strokeWidth="3" strokeLinecap="round" />
          <line x1="37" y1="32" x2="39" y2="48" stroke="#9A724B" strokeWidth="3" strokeLinecap="round" />
          {/* Cushion */}
          <rect x="15" y="22" width="34" height="11" rx="5.5" fill="#D96B43" />
          <ellipse cx="32" cy="23.5" rx="16" ry="4.5" fill="#E5805B" />
        </g>
      );

    case 'wall_guitar':
      return (
        <g transform="rotate(24 32 32)">
          {/* Neck & headstock */}
          <rect x="29.5" y="9" width="5" height="24" rx="1" fill="#C69C72" />
          <rect x="28.5" y="6" width="7" height="6" rx="1.5" fill="#A8845E" />
          {/* Body */}
          <ellipse cx="32" cy="41" rx="11" ry="12" fill="#C85A38" />
          <ellipse cx="32" cy="34" rx="8" ry="6" fill="#C85A38" />
          {/* Pickguard & pickups */}
          <ellipse cx="34" cy="42" rx="5.5" ry="7" fill="#F3EFE6" />
          <rect x="28" y="38" width="8" height="2.2" rx="1" fill="#2C2A29" />
          <rect x="28" y="44" width="8" height="2.2" rx="1" fill="#2C2A29" />
        </g>
      );

    case 'furn_plant_lg':
      return (
        <g>
          <ellipse cx="32" cy="53" rx="14" ry="3.8" fill="#000" opacity="0.14" />
          {/* Leaves */}
          <ellipse cx="22" cy="24" rx="9" ry="6" transform="rotate(-25 22 24)" fill="#5B825E" />
          <ellipse cx="42" cy="23" rx="9" ry="6" transform="rotate(25 42 23)" fill="#4D704F" />
          <ellipse cx="32" cy="17" rx="8.5" ry="7" fill="#6A926D" />
          <line x1="32" y1="36" x2="23" y2="25" stroke="#456547" strokeWidth="2" />
          <line x1="32" y1="36" x2="41" y2="24" stroke="#456547" strokeWidth="2" />
          <line x1="32" y1="36" x2="32" y2="19" stroke="#456547" strokeWidth="2" />
          {/* Cream planter */}
          <path d="M22 36h20l-2.5 16h-15L22 36z" fill="#EDE6D8" />
          <rect x="20.5" y="34" width="23" height="4" rx="2" fill="#F7F2E8" />
        </g>
      );

    case 'furn_chair_ergo':
      return (
        <g>
          <ellipse cx="32" cy="54" rx="15" ry="3.5" fill="#000" opacity="0.14" />
          {/* Base & lift */}
          <line x1="32" y1="42" x2="32" y2="51" stroke="#2C303A" strokeWidth="3.5" />
          <line x1="20" y1="52" x2="44" y2="52" stroke="#2C303A" strokeWidth="3" strokeLinecap="round" />
          {/* Headrest */}
          <rect x="24" y="10" width="16" height="6" rx="2.5" fill="#3A404D" />
          {/* Mesh backrest */}
          <rect x="20" y="18" width="24" height="19" rx="4" fill="#464D5C" />
          {/* Terracotta lumbar bar */}
          <rect x="22" y="29" width="20" height="4" rx="1.5" fill="#D96B43" />
          {/* Seat & armrests */}
          <rect x="17" y="38" width="30" height="6" rx="2.5" fill="#3A404D" />
          <path d="M16 32v7M48 32v7" stroke="#2C303A" strokeWidth="3" strokeLinecap="round" />
        </g>
      );

    case 'prop_monitor_uw':
      return (
        <g>
          <ellipse cx="32" cy="49" rx="14" ry="3" fill="#000" opacity="0.14" />
          {/* Stand */}
          <rect x="29" y="38" width="6" height="9" fill="#2B2F38" />
          <rect x="22" y="46" width="20" height="3.5" rx="1.5" fill="#3A404D" />
          {/* Bezel */}
          <rect x="8" y="17" width="48" height="23" rx="3" fill="#252932" />
          {/* Glowing screen */}
          <rect x="10.5" y="19.5" width="43" height="18" rx="1.5" fill="#4C447A" />
          <path d="M10.5 32 L22 25 L34 31 L44 26 L53.5 31 V37.5 H10.5 Z" fill="#E89B6C" opacity="0.75" />
          <rect x="14" y="22" width="10" height="6" rx="1.2" fill="#FFF" opacity="0.85" />
          <circle cx="33" cy="28" r="4" fill="none" stroke="#FFF0CE" strokeWidth="1.6" />
        </g>
      );

    case 'furn_shelf':
      return (
        <g>
          <ellipse cx="32" cy="54" rx="18" ry="3.5" fill="#000" opacity="0.14" />
          <rect x="15" y="12" width="34" height="41" rx="2.5" fill="#E8E1D5" stroke="#D5CCBD" strokeWidth="1.5" />
          {/* Shelves */}
          <line x1="16" y1="25" x2="48" y2="25" stroke="#D0C6B6" strokeWidth="2.5" />
          <line x1="16" y1="38" x2="48" y2="38" stroke="#D0C6B6" strokeWidth="2.5" />
          {/* Mini books */}
          <rect x="19" y="16" width="4" height="8" rx="0.8" fill="#D96B43" />
          <rect x="24" y="17" width="3.5" height="7" rx="0.8" fill="#7A9A7E" />
          <rect x="28.5" y="15.5" width="4" height="8.5" rx="0.8" fill="#5E6E85" />
          <rect x="35" y="29" width="4" height="8" rx="0.8" fill="#5E6E85" />
          <rect x="40" y="30" width="4" height="7" rx="0.8" fill="#D96B43" />
          <circle cx="24" cy="34" r="3" fill="#6C946B" />
          <rect x="21" y="42" width="12" height="8" rx="1.5" fill="#C69C72" opacity="0.7" />
        </g>
      );

    case 'furn_cat_bed':
      return (
        <g>
          <ellipse cx="32" cy="46" rx="22" ry="7" fill="#000" opacity="0.14" />
          {/* Plush bouclé outer rim */}
          <ellipse cx="32" cy="36" rx="21" ry="12" fill="#E5D9C8" />
          <ellipse cx="32" cy="34" rx="20" ry="10.5" fill="#F2E9DC" />
          {/* Inner cushion */}
          <ellipse cx="32" cy="34" rx="13" ry="6.2" fill="#D8C8B4" />
          <ellipse cx="32" cy="35" rx="11" ry="4.5" fill="#EFE6D8" />
          {/* Cute paw print */}
          <circle cx="32" cy="35.5" r="2" fill="#C6AE94" opacity="0.7" />
        </g>
      );

    case 'prop_coffee_station':
      return (
        <g>
          <ellipse cx="32" cy="50" rx="22" ry="4.5" fill="#000" opacity="0.14" />
          {/* Wooden tray */}
          <rect x="10" y="42" width="44" height="6" rx="2.5" fill="#B58B62" />
          {/* Pour-over kettle */}
          <path d="M16 42l2-14h10l2 14z" fill="#3A404D" />
          <path d="M28 38c4-1 5-6 8-9" stroke="#3A404D" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <rect x="20" y="25" width="6" height="3" rx="1" fill="#C8A582" />
          {/* Carafe & dripper */}
          <path d="M36 42l2-10h8l2 10z" fill="#E8EEF2" stroke="#9AA5B1" strokeWidth="1.2" />
          <path d="M37 42l1.2-6h7.6l1.2 6z" fill="#5A3924" />
          <path d="M37 27h10l-3 5h-4z" fill="#D96B43" />
        </g>
      );

    case 'furn_floor_lamp':
      return (
        <g>
          <ellipse cx="26" cy="53" rx="11" ry="3.5" fill="#000" opacity="0.14" />
          {/* Glow */}
          <circle cx="43" cy="24" r="11" fill="#FFCA7A" opacity="0.32" />
          {/* Base */}
          <ellipse cx="24" cy="52" rx="8" ry="3" fill="#C9A04F" />
          {/* Arched brass pole */}
          <path d="M24 51V24c0-10 19-10 19-2" stroke="#D8AE58" strokeWidth="3" fill="none" strokeLinecap="round" />
          {/* Frosted globe */}
          <circle cx="43" cy="25" r="6.5" fill="#FFF4DC" stroke="#E6C378" strokeWidth="1" />
        </g>
      );

    case 'furn_bed_mod':
      return (
        <g>
          <ellipse cx="32" cy="50" rx="22" ry="5" fill="#000" opacity="0.14" />
          {/* Headboard */}
          <rect x="13" y="14" width="38" height="14" rx="2.5" fill="#B58B62" />
          {/* Mattress & frame */}
          <rect x="11" y="25" width="42" height="24" rx="3" fill="#F5F0E6" stroke="#C69C72" strokeWidth="2.5" />
          {/* Pillows */}
          <rect x="16" y="21" width="14" height="8" rx="3" fill="#E5D9C8" />
          <rect x="34" y="21" width="14" height="8" rx="3" fill="#E5D9C8" />
          {/* Sage duvet */}
          <rect x="12" y="31" width="40" height="17" rx="2.5" fill="#7A9A7E" />
          <line x1="12" y1="35" x2="52" y2="35" stroke="#648268" strokeWidth="1.5" />
        </g>
      );

    case 'weather_rain':
      return (
        <g>
          <rect x="8" y="8" width="48" height="48" rx="10" fill="#2A3950" />
          <path d="M19 28a7 7 0 0 1 13-3 6 6 0 0 1 11 4H19z" fill="#9BB6D4" />
          <line x1="21" y1="34" x2="18" y2="43" stroke="#7FA2C4" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="30" y1="35" x2="27" y2="46" stroke="#A6C8E8" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="39" y1="34" x2="36" y2="44" stroke="#7FA2C4" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="46" y1="37" x2="44" y2="45" stroke="#A6C8E8" strokeWidth="2" strokeLinecap="round" />
        </g>
      );

    case 'weather_snow':
      return (
        <g>
          <rect x="8" y="8" width="48" height="48" rx="10" fill="#3B4D6B" />
          <circle cx="22" cy="22" r="2.8" fill="#F2F7FC" />
          <circle cx="40" cy="18" r="2.2" fill="#DCE7F3" />
          <circle cx="32" cy="31" r="3.4" fill="#FFFFFF" />
          <circle cx="19" cy="40" r="2.4" fill="#DCE7F3" />
          <circle cx="44" cy="38" r="3" fill="#F2F7FC" />
          <circle cx="31" cy="46" r="2" fill="#DCE7F3" opacity="0.8" />
        </g>
      );

    case 'weather_petals':
      return (
        <g>
          <rect x="8" y="8" width="48" height="48" rx="10" fill="#F5DFDF" />
          <ellipse cx="22" cy="22" rx="5.5" ry="3.2" transform="rotate(-30 22 22)" fill="#E89CB0" />
          <ellipse cx="42" cy="24" rx="5" ry="3" transform="rotate(25 42 24)" fill="#F2B5C4" />
          <ellipse cx="31" cy="35" rx="6" ry="3.4" transform="rotate(-15 31 35)" fill="#E488A0" />
          <ellipse cx="43" cy="43" rx="4.5" ry="2.6" transform="rotate(40 43 43)" fill="#E89CB0" />
          <ellipse cx="20" cy="43" rx="4.2" ry="2.5" transform="rotate(-40 20 43)" fill="#F2B5C4" />
        </g>
      );

    case 'pet_cat':
      return (
        <g>
          <ellipse cx="32" cy="52" rx="16" ry="4" fill="#000" opacity="0.14" />
          {/* Fluffy tail */}
          <path d="M43 45c6-3 7-11 2-14" stroke="#E6DFD6" strokeWidth="5.5" strokeLinecap="round" fill="none" />
          {/* Body */}
          <ellipse cx="32" cy="42" rx="13" ry="10" fill="#ECE6DE" />
          {/* Ears */}
          <polygon points="20,24 23,13 29,21" fill="#DCD4C9" />
          <polygon points="44,24 41,13 35,21" fill="#DCD4C9" />
          <polygon points="22,23 23.5,16 27.5,21.5" fill="#F0B9BD" />
          <polygon points="42,23 40.5,16 36.5,21.5" fill="#F0B9BD" />
          {/* Fluffy head */}
          <circle cx="32" cy="28" r="11.5" fill="#F5F0E8" />
          {/* Olive-amber eyes & nose */}
          <circle cx="27.5" cy="27.5" r="2.2" fill="#8C7A32" />
          <circle cx="36.5" cy="27.5" r="2.2" fill="#8C7A32" />
          <circle cx="27.8" cy="27" r="0.8" fill="#1E1B19" />
          <circle cx="36.8" cy="27" r="0.8" fill="#1E1B19" />
          <polygon points="30.5,31 33.5,31 32,32.8" fill="#E89FA6" />
        </g>
      );

    case 'pet_shiba':
      return (
        <g>
          <ellipse cx="32" cy="52" rx="16" ry="4" fill="#000" opacity="0.14" />
          {/* Curly tail */}
          <path d="M43 43a5.5 5.5 0 1 0 3-10" stroke="#F3ECE2" strokeWidth="4.5" strokeLinecap="round" fill="none" />
          {/* Body & red collar */}
          <ellipse cx="32" cy="42" rx="12.5" ry="10" fill="#C9824B" />
          <ellipse cx="32" cy="43" rx="7.5" ry="7.5" fill="#F3ECE2" />
          <path d="M23 36q9 4 18 0" stroke="#C84B31" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          <circle cx="32" cy="39.5" r="2" fill="#E6B85C" />
          {/* Pointed ears */}
          <polygon points="20,24 22,12 29,20" fill="#C9824B" />
          <polygon points="44,24 42,12 35,20" fill="#C9824B" />
          {/* Head & cream cheeks */}
          <circle cx="32" cy="27" r="11" fill="#C9824B" />
          <ellipse cx="32" cy="30.5" rx="9" ry="6.2" fill="#F3ECE2" />
          {/* Eyes, eyebrows & nose */}
          <circle cx="27.5" cy="26.5" r="1.8" fill="#1E1B19" />
          <circle cx="36.5" cy="26.5" r="1.8" fill="#1E1B19" />
          <circle cx="27.5" cy="22.8" r="1.3" fill="#F3ECE2" />
          <circle cx="36.5" cy="22.8" r="1.3" fill="#F3ECE2" />
          <ellipse cx="32" cy="29.5" rx="2.2" ry="1.5" fill="#242120" />
        </g>
      );

    case 'floor_rug_round':
      return (
        <g>
          <circle cx="32" cy="34" r="22" fill="#3A383A" />
          <circle cx="32" cy="34" r="17" fill="#D9CEBE" />
          <circle cx="32" cy="34" r="10.5" fill="#C97553" />
          <circle cx="32" cy="34" r="6" fill="#EDE4D6" />
        </g>
      );

    case 'furn_sofa_cozy':
      return (
        <g>
          <ellipse cx="32" cy="50" rx="25" ry="4" fill="#000" opacity="0.14" />
          <rect x="8" y="21" width="48" height="17" rx="5" fill="#6B4D3B" />
          <rect x="11" y="31" width="20" height="12" rx="4" fill="#8E6852" />
          <rect x="33" y="31" width="20" height="12" rx="4" fill="#8E6852" />
          <rect x="6" y="27" width="7" height="18" rx="3" fill="#7C5A46" />
          <rect x="51" y="27" width="7" height="18" rx="3" fill="#7C5A46" />
          <rect x="36" y="31" width="11" height="14" rx="2.5" fill="#E6DCCC" />
          <rect x="15" y="25" width="9" height="8" rx="2.5" transform="rotate(-10 19 29)" fill="#7A9A7E" />
          <line x1="12" y1="45" x2="12" y2="50" stroke="#2C2E36" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="52" y1="45" x2="52" y2="50" stroke="#2C2E36" strokeWidth="2.8" strokeLinecap="round" />
        </g>
      );

    case 'furn_togo_chair':
      return (
        <g>
          <ellipse cx="32" cy="51" rx="22" ry="4.5" fill="#000" opacity="0.14" />
          <rect x="12" y="16" width="40" height="20" rx="8" fill="#837B75" />
          <rect x="10" y="28" width="44" height="10" rx="5" fill="#9A928C" />
          <rect x="9" y="36" width="46" height="13" rx="6" fill="#8E8680" />
          <ellipse cx="24" cy="30" rx="6.5" ry="4.2" fill="#EFE8DC" />
          <ellipse cx="39" cy="31" rx="6" ry="3.8" fill="#E5DDD0" />
        </g>
      );

    case 'furn_drawer_nightstand':
      return (
        <g>
          <ellipse cx="32" cy="52" rx="18" ry="3.5" fill="#000" opacity="0.14" />
          <rect x="15" y="47" width="34" height="4" rx="1" fill="#C8BEB0" />
          <rect x="13" y="15" width="38" height="33" rx="4" fill="#ECE6DC" />
          <rect x="12" y="13" width="40" height="4" rx="1.5" fill="#C8A075" />
          <rect x="17" y="20" width="30" height="11" rx="2" fill="#F5F0E8" stroke="#D8D0C4" strokeWidth="1" />
          <rect x="17" y="34" width="30" height="11" rx="2" fill="#F5F0E8" stroke="#D8D0C4" strokeWidth="1" />
          <circle cx="32" cy="25.5" r="2.2" fill="#2A2827" />
          <circle cx="32" cy="39.5" r="2.2" fill="#2A2827" />
        </g>
      );

    case 'furn_coffee_table':
      return (
        <g>
          <ellipse cx="32" cy="50" rx="24" ry="4" fill="#000" opacity="0.16" />
          <rect x="14" y="41" width="36" height="7" rx="2" fill="#232220" />
          <rect x="12" y="39.5" width="40" height="2.8" rx="1" fill="#FFD18A" opacity="0.9" />
          <rect x="8" y="25" width="48" height="15" rx="4" fill="#3A3836" />
          <rect x="14" y="21" width="16" height="4" rx="1" fill="#C49A70" />
          <rect x="35" y="20" width="14" height="5" rx="1.5" fill="#D96B43" />
          <rect x="37" y="16" width="11" height="4" rx="1.2" fill="#F0E9DC" />
        </g>
      );

    case 'furn_vinyl_stand':
      return (
        <g>
          <ellipse cx="32" cy="53" rx="18" ry="3.5" fill="#000" opacity="0.14" />
          <line x1="18" y1="41" x2="16" y2="52" stroke="#8B613B" strokeWidth="3" strokeLinecap="round" />
          <line x1="46" y1="41" x2="48" y2="52" stroke="#8B613B" strokeWidth="3" strokeLinecap="round" />
          <rect x="14" y="24" width="36" height="18" rx="2.5" fill="#B58456" />
          <rect x="18" y="27" width="4" height="13" rx="0.8" fill="#7A9A7E" />
          <rect x="23" y="27" width="4" height="13" rx="0.8" fill="#D96B43" />
          <rect x="28" y="27" width="4" height="13" rx="0.8" fill="#E8DEC8" />
          <rect x="33" y="27" width="4" height="13" rx="0.8" fill="#526582" />
          <rect x="16" y="17" width="32" height="7" rx="2" fill="#8B613B" />
          <ellipse cx="29" cy="17" rx="10" ry="3.5" fill="#1D1E22" />
          <ellipse cx="29" cy="17" rx="3.4" ry="1.2" fill="#D96B43" />
          <line x1="43" y1="15" x2="35" y2="17" stroke="#C5CBD4" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );

    case 'prop_studio_speaker':
      return (
        <g>
          <ellipse cx="32" cy="52" rx="16" ry="3.5" fill="#000" opacity="0.14" />
          <rect x="17" y="11" width="30" height="40" rx="5" fill="#313540" />
          <circle cx="32" cy="21" r="4.5" fill="#1B1D23" />
          <circle cx="32" cy="21" r="2.2" fill="#C4CAD4" />
          <circle cx="32" cy="37" r="9.5" fill="#1B1D23" stroke="#E69B52" strokeWidth="2.4" />
          <circle cx="32" cy="37" r="3" fill="#3A3E4A" />
        </g>
      );

    case 'prop_podcast_mic':
      return (
        <g>
          <ellipse cx="32" cy="51" rx="14" ry="4" fill="#000" opacity="0.14" />
          <ellipse cx="32" cy="49" rx="11" ry="3.2" fill="#2B2E36" />
          <rect x="30" y="37" width="4" height="12" fill="#BFC5CF" />
          <path d="M22 25v7a10 10 0 0 0 20 0v-7" fill="none" stroke="#2B2E36" strokeWidth="2.8" />
          <rect x="26" y="11" width="12" height="24" rx="6" fill="#BFC5CF" />
          <rect x="26" y="21" width="12" height="14" rx="5" fill="#2B2E36" />
          <rect x="26" y="27" width="12" height="2.4" rx="1" fill="#E69B52" />
        </g>
      );

    case 'prop_pc_tower':
      return (
        <g>
          <ellipse cx="32" cy="52" rx="16" ry="3.5" fill="#000" opacity="0.16" />
          <rect x="17" y="10" width="30" height="41" rx="4" fill="#252830" />
          <rect x="20" y="14" width="14" height="33" rx="2" fill="#15171D" />
          <circle cx="41" cy="20" r="4.2" fill="none" stroke="#D96B43" strokeWidth="2" />
          <circle cx="41" cy="31" r="4.2" fill="none" stroke="#D96B43" strokeWidth="2" />
          <circle cx="41" cy="42" r="4.2" fill="none" stroke="#D96B43" strokeWidth="2" />
        </g>
      );

    case 'prop_headphone_stand':
      return (
        <g>
          <ellipse cx="32" cy="51" rx="18" ry="3.5" fill="#000" opacity="0.14" />
          <rect x="12" y="45" width="40" height="5" rx="2" fill="#C69D72" />
          <rect x="23" y="16" width="4" height="30" fill="#B0845A" />
          <path d="M16 32v-8a9 9 0 0 1 18 0v8" fill="none" stroke="#EDE6D8" strokeWidth="3.5" />
          <rect x="13" y="29" width="6" height="10" rx="2.5" fill="#6A5648" />
          <rect x="31" y="29" width="6" height="10" rx="2.5" fill="#6A5648" />
          <rect x="40" y="33" width="10" height="12" rx="2" fill="#E5D9C8" />
          <line x1="43" y1="22" x2="43" y2="33" stroke="#D96B43" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="47" y1="24" x2="47" y2="33" stroke="#7A9A7E" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );

    case 'wall_pegboard':
      return (
        <g>
          <rect x="11" y="12" width="42" height="40" rx="4" fill="#C89A6C" />
          <rect x="15" y="19" width="17" height="4" rx="1" fill="#A67A4D" />
          <circle cx="20" cy="16" r="3.5" fill="#68916B" />
          <rect x="25" y="14" width="5" height="5" rx="1" fill="#F2ECE2" />
          <path d="M37 36v-6a6 6 0 0 1 12 0v6" fill="none" stroke="#2C303A" strokeWidth="2.8" />
          <rect x="38" y="18" width="10" height="6" rx="2.5" fill="#F2ECE2" />
          <rect x="16" y="35" width="14" height="10" rx="2" fill="#F2ECE2" />
        </g>
      );

    case 'wall_slat_panel':
      return (
        <g>
          <rect x="10" y="10" width="44" height="44" rx="3" fill="#232428" />
          <line x1="10" y1="12" x2="10" y2="52" stroke="#FFD18A" strokeWidth="2.2" />
          <line x1="54" y1="12" x2="54" y2="52" stroke="#FFD18A" strokeWidth="2.2" />
          {[14, 21, 28, 35, 42, 48].map((x) => (
            <rect key={x} x={x} y="12" width="4" height="40" rx="1" fill="#A9784E" />
          ))}
        </g>
      );

    case 'wall_ac_unit':
      return (
        <g>
          <rect x="8" y="21" width="48" height="20" rx="6" fill="#F2EFEA" />
          <rect x="12" y="35" width="40" height="4" rx="1.5" fill="#2C3038" />
          <line x1="14" y1="38" x2="50" y2="38" stroke="#E0DAD0" strokeWidth="2" />
          <circle cx="48" cy="27" r="2" fill="#68B87B" />
        </g>
      );

    case 'wall_floating_shelf':
      return (
        <g>
          <rect x="9" y="37" width="46" height="5" rx="1.8" fill="#C69D72" />
          <rect x="14" y="21" width="4.5" height="16" rx="1" fill="#D96B43" />
          <rect x="19.5" y="23" width="4" height="14" rx="1" fill="#526582" />
          <rect x="24.5" y="24" width="4" height="13" rx="1" fill="#E8DFCF" />
          <path d="M40 28h10l-1.5 9h-7z" fill="#F0E9DE" />
          <circle cx="45" cy="23" r="5.5" fill="#5F8B63" />
          <circle cx="50" cy="31" r="2.8" fill="#5F8B63" />
        </g>
      );

    case 'wall_gallery_art':
      return (
        <g>
          <rect x="11" y="11" width="20" height="19" rx="2" fill="#B5875A" />
          <rect x="13" y="13" width="16" height="15" rx="1" fill="#D96B43" />
          <circle cx="21" cy="20.5" r="4.5" fill="#E5C199" />

          <rect x="34" y="13" width="19" height="17" rx="2" fill="#B5875A" />
          <rect x="36" y="15" width="15" height="13" rx="1" fill="#7A9A7E" />
          <circle cx="43.5" cy="21.5" r="4" fill="#F5EFE4" />

          <rect x="12" y="33" width="18" height="20" rx="2" fill="#B5875A" />
          <rect x="14" y="35" width="14" height="16" rx="1" fill="#3C495E" />
          <circle cx="21" cy="43" r="4" fill="#E5C199" />

          <rect x="33" y="33" width="20" height="18" rx="2" fill="#B5875A" />
          <rect x="35" y="35" width="16" height="14" rx="1" fill="#E5C199" />
          <circle cx="43" cy="42" r="4.5" fill="#D96B43" />
        </g>
      );

    case 'style_pixel':
      return (
        <g shapeRendering="crispEdges">
          <rect x="10" y="10" width="44" height="44" rx="8" fill="#2B3330" />
          <rect x="18" y="20" width="8" height="8" fill="#7A9A7E" />
          <rect x="26" y="20" width="8" height="8" fill="#9BB89E" />
          <rect x="34" y="20" width="8" height="8" fill="#D96B43" />
          <rect x="18" y="28" width="8" height="8" fill="#E5D9C8" />
          <rect x="26" y="28" width="8" height="8" fill="#D96B43" />
          <rect x="34" y="28" width="8" height="8" fill="#F2C864" />
          <rect x="18" y="36" width="8" height="8" fill="#5C616B" />
          <rect x="26" y="36" width="8" height="8" fill="#7A9A7E" />
          <rect x="34" y="36" width="8" height="8" fill="#E5D9C8" />
        </g>
      );

    // Walnut Studio separated items (11)
    case 'furn_desk_walnut':
      return (
        <g>
          <ellipse cx="32" cy="50" rx="25" ry="4" fill="#000" opacity="0.14" />
          <rect x="10" y="27" width="12" height="22" rx="1.5" fill="#7D5232" />
          <line x1="12" y1="33" x2="20" y2="33" stroke="#C69D72" strokeWidth="1.5" />
          <line x1="12" y1="39" x2="20" y2="39" stroke="#C69D72" strokeWidth="1.5" />
          <rect x="49" y="27" width="4" height="22" rx="1" fill="#68452A" />
          <polygon points="7,25 14,19 50,19 57,25" fill="#C99463" />
          <rect x="7" y="25" width="50" height="4.5" rx="1.5" fill="#9E6D43" />
        </g>
      );

    case 'furn_chair_walnut':
      return (
        <g>
          <ellipse cx="32" cy="53" rx="14" ry="3.2" fill="#000" opacity="0.15" />
          <rect x="30" y="38" width="4" height="12" fill="#464A55" />
          <line x1="20" y1="50" x2="44" y2="50" stroke="#363A44" strokeWidth="3" strokeLinecap="round" />
          <rect x="19" y="13" width="26" height="20" rx="6" fill="#434854" />
          <rect x="22" y="16" width="20" height="14" rx="4" fill="#545A68" opacity="0.6" />
          <rect x="18" y="33" width="28" height="6" rx="2.5" fill="#2F333D" />
        </g>
      );

    case 'furn_credenza_walnut':
      return (
        <g>
          <ellipse cx="32" cy="50" rx="26" ry="3.5" fill="#000" opacity="0.14" />
          <rect x="7" y="25" width="50" height="23" rx="2" fill="#8C5E39" />
          <rect x="6" y="23" width="52" height="4" rx="1" fill="#B88456" />
          {[10, 22, 34, 46].map((x) => (
            <rect key={x} x={x} y="29" width="9" height="16" rx="1" fill="#634026" />
          ))}
          <rect x="12" y="34" width="3" height="10" fill="#D96B43" />
          <rect x="24" y="35" width="3" height="9" fill="#7A9A7E" />
          <rect x="48" y="34" width="3" height="10" fill="#5E738A" />
        </g>
      );

    case 'furn_alcove_shelf':
      return (
        <g>
          <rect x="17" y="9" width="30" height="46" rx="2" fill="#9A6B44" />
          <rect x="20" y="12" width="24" height="40" rx="1" fill="#785031" />
          <rect x="20" y="22" width="24" height="2.5" fill="#B88456" />
          <rect x="20" y="32" width="24" height="2.5" fill="#B88456" />
          <rect x="20" y="42" width="24" height="2.5" fill="#B88456" />
          <circle cx="27" cy="18" r="3" fill="#D96B43" />
          <rect x="34" y="25" width="6" height="7" rx="1" fill="#7A9A7E" />
          <rect x="24" y="35" width="8" height="7" rx="1" fill="#F2EDE4" />
        </g>
      );

    case 'floor_rug_cream':
      return (
        <g>
          <polygon points="8,36 20,21 56,21 44,36" fill="#EDE5D8" stroke="#D2C5B2" strokeWidth="1.5" />
          <polygon points="15,34 24,23.5 49,23.5 40,34" fill="none" stroke="#C9BAA5" strokeWidth="1.2" />
        </g>
      );

    case 'furn_plant_terracotta':
      return (
        <g>
          <ellipse cx="32" cy="52" rx="14" ry="3.5" fill="#000" opacity="0.14" />
          <polygon points="23,36 41,36 38,51 26,51" fill="#C87556" />
          <ellipse cx="26" cy="24" rx="7" ry="11" transform="rotate(-24 26 24)" fill="#557B58" />
          <ellipse cx="38" cy="23" rx="7" ry="11" transform="rotate(24 38 23)" fill="#6B946D" />
          <ellipse cx="32" cy="19" rx="6" ry="10" fill="#4D7050" />
        </g>
      );

    case 'prop_monitor_studio':
      return (
        <g>
          <ellipse cx="32" cy="50" rx="22" ry="3.8" fill="#000" opacity="0.14" />
          <rect x="29" y="38" width="6" height="9" fill="#3A3F4A" />
          <rect x="22" y="46" width="20" height="3.5" rx="1.5" fill="#2A2E36" />
          <rect x="10" y="16" width="44" height="23" rx="3" fill="#252932" />
          <rect x="12.5" y="18.5" width="39" height="18" rx="1.5" fill="#3C4666" />
          <rect x="16" y="22" width="16" height="10" rx="1.5" fill="#F2C57C" opacity="0.8" />
          <rect x="35" y="22" width="13" height="4" rx="1" fill="#90A8D6" opacity="0.7" />
        </g>
      );

    case 'prop_lamp_walnut':
      return (
        <g>
          <ellipse cx="32" cy="51" rx="13" ry="3.5" fill="#000" opacity="0.14" />
          <path d="M23 50h18l-3-16H26z" fill="#8C5E39" />
          <circle cx="32" cy="24" r="11" fill="#FFF0C8" stroke="#F2C57C" strokeWidth="1.5" />
        </g>
      );

    case 'prop_lamp_mushroom':
      return (
        <g>
          <ellipse cx="32" cy="51" rx="14" ry="3.5" fill="#000" opacity="0.14" />
          <path d="M27 32h10l3 18H24z" fill="#D4A373" />
          <path d="M14 33a18 16 0 0 1 36 0z" fill="#E69F58" />
          <path d="M18 33a14 10 0 0 1 28 0z" fill="#FFE0A6" opacity="0.55" />
        </g>
      );

    case 'prop_plant_snake':
      return (
        <g>
          <ellipse cx="32" cy="52" rx="13" ry="3.2" fill="#000" opacity="0.14" />
          <polygon points="22,36 42,36 39,50 25,50" fill="#EDE6D8" />
          <polygon points="25,36 22,16 28,22 29,36" fill="#4E7351" />
          <polygon points="30,36 32,12 35,36" fill="#68926A" />
          <polygon points="35,36 40,17 41,36" fill="#557D58" />
        </g>
      );

    case 'wall_shelf_walnut':
      return (
        <g>
          <rect x="9" y="20" width="46" height="5" rx="1.5" fill="#B58355" />
          <rect x="11" y="25" width="42" height="1.8" fill="#FFD28A" />
          <rect x="9" y="40" width="46" height="5" rx="1.5" fill="#B58355" />
          <rect x="11" y="45" width="42" height="1.8" fill="#FFD28A" />
          <rect x="15" y="12" width="5" height="8" fill="#D96B43" />
          <rect x="21" y="13" width="4" height="7" fill="#7A9A7E" />
          <circle cx="44" cy="34" r="5" fill="#5E8561" />
          <path d="M44 39v9" stroke="#4F7352" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );

    // NYC Apartment separated items (12)
    case 'furn_desk_nyc':
      return (
        <g>
          <ellipse cx="32" cy="50" rx="24" ry="3.8" fill="#000" opacity="0.14" />
          <rect x="11" y="28" width="4" height="21" fill="#2A2E35" />
          <rect x="49" y="28" width="4" height="21" fill="#2A2E35" />
          <rect x="13" y="34" width="38" height="3" fill="#3A3E46" />
          <polygon points="8,26 16,19 48,19 56,26" fill="#A07E5E" />
          <rect x="8" y="26" width="48" height="4.5" rx="1" fill="#7D6046" />
        </g>
      );

    case 'furn_chair_nyc':
      return (
        <g>
          <ellipse cx="32" cy="53" rx="14" ry="3.2" fill="#000" opacity="0.15" />
          <rect x="30" y="37" width="4" height="12" fill="#262A33" />
          <line x1="20" y1="50" x2="44" y2="50" stroke="#262A33" strokeWidth="3" strokeLinecap="round" />
          <rect x="21" y="15" width="22" height="18" rx="4" fill="#323640" />
          <rect x="19" y="33" width="26" height="5.5" rx="2" fill="#252932" />
        </g>
      );

    case 'furn_bed_nyc':
      return (
        <g>
          <ellipse cx="32" cy="52" rx="24" ry="4" fill="#000" opacity="0.14" />
          <rect x="10" y="34" width="44" height="14" rx="2" fill="#3D3835" />
          <rect x="12" y="27" width="40" height="10" rx="2.5" fill="#E8E4DC" />
          <rect x="12" y="28" width="26" height="11" rx="2.5" fill="#4E5B73" />
          <rect x="39" y="22" width="12" height="7" rx="2.5" fill="#FAF8F4" />
        </g>
      );

    case 'furn_dresser_nyc':
      return (
        <g>
          <ellipse cx="32" cy="52" rx="20" ry="3.5" fill="#000" opacity="0.14" />
          <rect x="14" y="14" width="36" height="36" rx="2" fill="#B89872" />
          {[18, 26, 34, 42].map((y) => (
            <g key={y}>
              <rect x="17" y={y} width="30" height="6" rx="1" fill="#A0805C" />
              <rect x="28" y={y + 2.2} width="8" height="1.8" rx="0.8" fill="#3A3532" />
            </g>
          ))}
        </g>
      );

    case 'furn_bench_nyc':
      return (
        <g>
          <ellipse cx="32" cy="50" rx="22" ry="3.5" fill="#000" opacity="0.14" />
          <rect x="14" y="31" width="4" height="17" fill="#4E3B2B" />
          <rect x="46" y="31" width="4" height="17" fill="#4E3B2B" />
          <rect x="10" y="26" width="44" height="6" rx="1.5" fill="#7E5D42" />
        </g>
      );

    case 'furn_armchair_nyc':
      return (
        <g>
          <ellipse cx="32" cy="52" rx="20" ry="3.8" fill="#000" opacity="0.15" />
          <rect x="15" y="18" width="34" height="22" rx="6" fill="#5C6470" />
          <rect x="12" y="29" width="8" height="16" rx="3" fill="#4A515C" />
          <rect x="44" y="29" width="8" height="16" rx="3" fill="#4A515C" />
          <rect x="18" y="34" width="28" height="9" rx="3" fill="#6E7785" />
          <rect x="17" y="45" width="4" height="6" fill="#32353C" />
          <rect x="43" y="45" width="4" height="6" fill="#32353C" />
        </g>
      );

    case 'prop_monitor_triple':
      return (
        <g>
          <ellipse cx="32" cy="50" rx="26" ry="3.6" fill="#000" opacity="0.14" />
          <rect x="29" y="39" width="6" height="8" fill="#2A2E35" />
          <rect x="21" y="46" width="22" height="3" rx="1.2" fill="#22252C" />
          <polygon points="6,20 19,17 19,38 6,35" fill="#2C354D" stroke="#1E2128" strokeWidth="1.5" />
          <rect x="20" y="16" width="24" height="23" rx="2" fill="#3A4766" stroke="#1E2128" strokeWidth="1.5" />
          <polygon points="45,17 58,20 58,35 45,38" fill="#2C354D" stroke="#1E2128" strokeWidth="1.5" />
        </g>
      );

    case 'prop_laptop_red':
      return (
        <g>
          <ellipse cx="32" cy="50" rx="22" ry="3.8" fill="#000" opacity="0.14" />
          <rect x="14" y="15" width="36" height="24" rx="3" fill="#B8443A" />
          <rect x="16.5" y="17.5" width="31" height="19" rx="1.6" fill="#272D3D" />
          <polygon points="8,46 14,39 50,39 56,46" fill="#9E382F" />
        </g>
      );

    case 'prop_plant_nyc':
      return (
        <g>
          <ellipse cx="32" cy="52" rx="13" ry="3.2" fill="#000" opacity="0.14" />
          <polygon points="23,36 41,36 38,50 26,50" fill="#B5B0A8" />
          <circle cx="27" cy="27" r="7" fill="#4D7050" />
          <circle cx="37" cy="26" r="7" fill="#5D845F" />
          <circle cx="32" cy="21" r="7.5" fill="#68926A" />
        </g>
      );

    case 'wall_sconce_nyc':
      return (
        <g>
          <rect x="24" y="18" width="16" height="28" rx="3" fill="#3A3532" />
          <circle cx="32" cy="32" r="10" fill="#FFE6B0" stroke="#E8B364" strokeWidth="2" />
        </g>
      );

    case 'wall_collage_nyc':
      return (
        <g>
          <rect x="10" y="12" width="44" height="40" rx="3" fill="#E8DEC8" opacity="0.5" />
          <rect x="13" y="15" width="11" height="14" rx="1" fill="#F2C57C" />
          <rect x="26" y="14" width="12" height="11" rx="1" fill="#FAF6EE" />
          <rect x="40" y="16" width="11" height="15" rx="1" fill="#D96B43" opacity="0.85" />
          <rect x="14" y="32" width="13" height="16" rx="1" fill="#FAF6EE" />
          <rect x="29" y="29" width="11" height="18" rx="1" fill="#7A9A7E" opacity="0.85" />
          <rect x="42" y="34" width="9" height="13" rx="1" fill="#9BB3CC" />
        </g>
      );

    case 'wall_bookshelf_nyc':
      return (
        <g>
          <rect x="18" y="8" width="28" height="48" rx="2" fill="#6C513D" />
          <rect x="21" y="11" width="22" height="42" fill="#4E3A2B" />
          {[22, 34, 46].map((y) => (
            <rect key={y} x="21" y={y} width="22" height="2.2" fill="#8C6B52" />
          ))}
          <rect x="23" y="13" width="4" height="9" fill="#D96B43" />
          <rect x="28" y="14" width="4" height="8" fill="#7A9A7E" />
          <rect x="24" y="25" width="4" height="9" fill="#E6B85C" />
          <rect x="30" y="24" width="5" height="10" fill="#5E738A" />
          <rect x="23" y="37" width="4" height="9" fill="#FAF6EE" />
          <rect x="28" y="36" width="5" height="10" fill="#D96B43" />
        </g>
      );

    // Kamar Kos Hujan separated items (9)
    case 'furn_desk_kos':
      return (
        <g>
          <ellipse cx="32" cy="50" rx="23" ry="3.8" fill="#000" opacity="0.14" />
          <rect x="12" y="28" width="4.5" height="21" rx="1" fill="#6D4B32" />
          <rect x="47.5" y="28" width="4.5" height="21" rx="1" fill="#6D4B32" />
          <polygon points="8,26 16,19 48,19 56,26" fill="#A0704A" />
          <rect x="8" y="26" width="48" height="4.8" rx="1.2" fill="#8E6240" />
        </g>
      );

    case 'furn_chair_kos':
      return (
        <g>
          <ellipse cx="32" cy="52" rx="14" ry="3.5" fill="#000" opacity="0.14" />
          <rect x="20" y="12" width="24" height="20" rx="2" fill="#7C5336" />
          <rect x="20" y="35" width="3.5" height="16" fill="#6B472E" />
          <rect x="40.5" y="35" width="3.5" height="16" fill="#6B472E" />
          <rect x="18" y="31" width="28" height="5" rx="1.5" fill="#8A5E3E" />
        </g>
      );

    case 'furn_bed_kos':
      return (
        <g>
          <ellipse cx="32" cy="52" rx="24" ry="4" fill="#000" opacity="0.14" />
          <rect x="10" y="34" width="44" height="14" rx="2" fill="#8A6040" />
          <rect x="12" y="27" width="40" height="10" rx="2.5" fill="#F4EEE3" />
          <rect x="12" y="29" width="26" height="10" rx="2.5" fill="#7A9A7E" />
          <rect x="40" y="22" width="11" height="7" rx="2" fill="#EAE0CE" />
          {/* Guling */}
          <rect x="18" y="23" width="20" height="6" rx="3" fill="#E6D5BE" />
        </g>
      );

    case 'furn_dispenser_galon':
      return (
        <g>
          <ellipse cx="32" cy="53" rx="15" ry="3.2" fill="#000" opacity="0.14" />
          <rect x="20" y="34" width="24" height="18" rx="1.5" fill="#9A6D49" />
          <rect x="23" y="23" width="18" height="13" rx="2" fill="#F5F3EE" />
          <rect x="27" y="29" width="3" height="3" fill="#D9534F" />
          <rect x="34" y="29" width="3" height="3" fill="#4A90D9" />
          <rect x="24" y="9" width="16" height="14" rx="4" fill="#68B5E8" opacity="0.88" />
        </g>
      );

    case 'furn_shelf_kos':
      return (
        <g>
          <ellipse cx="32" cy="52" rx="20" ry="3.5" fill="#000" opacity="0.14" />
          <rect x="12" y="22" width="40" height="28" rx="2" fill="#8E6240" />
          <rect x="16" y="16" width="11" height="6" rx="1" fill="#D96B43" />
          <rect x="33" y="12" width="5" height="10" fill="#7A9A7E" />
          <rect x="39" y="14" width="5" height="8" fill="#5E738A" />
        </g>
      );

    case 'floor_rug_pandan':
      return (
        <g>
          <polygon points="8,36 20,21 56,21 44,36" fill="#E6DAC6" stroke="#C7B69B" strokeWidth="1.5" />
          <polygon points="14,34 23,23 50,23 41,34" fill="#D6C6AC" />
        </g>
      );

    case 'prop_fan_kos':
      return (
        <g>
          <ellipse cx="32" cy="52" rx="14" ry="3.2" fill="#000" opacity="0.14" />
          <ellipse cx="32" cy="49" rx="11" ry="3.5" fill="#E6EFEA" />
          <rect x="29" y="34" width="6" height="15" rx="2" fill="#D5E3DC" />
          <circle cx="32" cy="24" r="13" fill="#EBF2EE" stroke="#7A9A7E" strokeWidth="2.5" />
          <circle cx="32" cy="24" r="3" fill="#7A9A7E" />
          <ellipse cx="32" cy="17" rx="3" ry="5.5" fill="#A8C7AB" />
          <ellipse cx="26" cy="28" rx="3" ry="5.5" transform="rotate(-120 26 28)" fill="#A8C7AB" />
          <ellipse cx="38" cy="28" rx="3" ry="5.5" transform="rotate(120 38 28)" fill="#A8C7AB" />
        </g>
      );

    case 'prop_lamp_kos':
      return (
        <g>
          <ellipse cx="32" cy="52" rx="13" ry="3.2" fill="#000" opacity="0.14" />
          <ellipse cx="32" cy="49" rx="9" ry="3.2" fill="#D96B43" />
          <line x1="30" y1="47" x2="29" y2="26" stroke="#C89E68" strokeWidth="3.2" strokeLinecap="round" />
          <polygon points="22,29 44,29 38,15 28,15" fill="#FFE0A3" stroke="#D96B43" strokeWidth="1.2" />
        </g>
      );

    case 'wall_calendar_kos':
      return (
        <g>
          <rect x="16" y="12" width="32" height="40" rx="2.5" fill="#FAF6EE" stroke="#DFD5C5" strokeWidth="1.5" />
          <rect x="16" y="12" width="32" height="11" rx="2" fill="#D96B43" />
          {[28, 35, 42].map((y) => (
            <line key={y} x1="21" y1={y} x2="43" y2={y} stroke="#CFC4B2" strokeWidth="1.8" strokeLinecap="round" />
          ))}
        </g>
      );

    // Architectural Desk Collection (6 Draco GLBs)
    case 'furn_desk_compact':
      return (
        <g>
          <ellipse cx="32" cy="52" rx="19" ry="3.5" fill="#000" opacity="0.14" />
          <line x1="18" y1="31" x2="14" y2="51" stroke="#B6936E" strokeWidth="3.2" strokeLinecap="round" />
          <line x1="46" y1="31" x2="50" y2="51" stroke="#B6936E" strokeWidth="3.2" strokeLinecap="round" />
          <line x1="23" y1="31" x2="21" y2="48" stroke="#9F7D59" strokeWidth="2.6" strokeLinecap="round" />
          <line x1="41" y1="31" x2="43" y2="48" stroke="#9F7D59" strokeWidth="2.6" strokeLinecap="round" />
          <rect x="16" y="25" width="32" height="7" rx="1.5" fill="#EAE0D1" />
          <line x1="27" y1="28.5" x2="37" y2="28.5" stroke="#C89E52" strokeWidth="2" strokeLinecap="round" />
          <rect x="12" y="19" width="40" height="6" rx="2.5" fill="#D8C2A6" />
        </g>
      );

    case 'furn_desk_exec_curve':
      return (
        <g>
          <ellipse cx="32" cy="52" rx="25" ry="3.5" fill="#000" opacity="0.14" />
          <rect x="11" y="26" width="4" height="24" rx="1" fill="#2C2F36" />
          <rect x="49" y="26" width="4" height="24" rx="1" fill="#2C2F36" />
          <line x1="8" y1="50" x2="19" y2="50" stroke="#2C2F36" strokeWidth="3" strokeLinecap="round" />
          <line x1="45" y1="50" x2="56" y2="50" stroke="#2C2F36" strokeWidth="3" strokeLinecap="round" />
          <path d="M6 21a3 3 0 0 1 3-3h46a3 3 0 0 1 3 3v5H44q-12-4-24 0H6z" fill="#9C6D46" />
          <path d="M6 24h14q12-4 24 0h14v3H44q-12-4-24 0H6z" fill="#704B2D" />
        </g>
      );

    case 'furn_desk_l_left':
      return (
        <g>
          <ellipse cx="32" cy="52" rx="25" ry="3.5" fill="#000" opacity="0.14" />
          <rect x="9" y="26" width="3.5" height="23" rx="1" fill="#2C2F36" />
          <rect x="41" y="26" width="14" height="24" rx="1.5" fill="#2C2F36" />
          <rect x="43" y="30" width="10" height="5" rx="0.8" fill="#A67B51" />
          <rect x="43" y="36.5" width="10" height="5" rx="0.8" fill="#A67B51" />
          <rect x="43" y="43" width="10" height="5" rx="0.8" fill="#A67B51" />
          <path d="M7 16h49a2 2 0 0 1 2 2v12H41v-6a3 3 0 0 0-3-3H7a2 2 0 0 1-2-2v-1a2 2 0 0 1 2-2z" fill="#C49668" />
          <rect x="7" y="16" width="51" height="5" rx="1.5" fill="#B5895D" />
        </g>
      );

    case 'furn_desk_l_right':
      return (
        <g>
          <ellipse cx="32" cy="52" rx="25" ry="3.5" fill="#000" opacity="0.14" />
          <rect x="51.5" y="26" width="3.5" height="23" rx="1" fill="#2C2F36" />
          <rect x="9" y="26" width="14" height="24" rx="1.5" fill="#2C2F36" />
          <rect x="11" y="30" width="10" height="5" rx="0.8" fill="#A67B51" />
          <rect x="11" y="36.5" width="10" height="5" rx="0.8" fill="#A67B51" />
          <rect x="11" y="43" width="10" height="5" rx="0.8" fill="#A67B51" />
          <path d="M57 16H8a2 2 0 0 0-2 2v12h17v-6a3 3 0 0 1 3-3h31a2 2 0 0 0 2-2v-1a2 2 0 0 0-2-2z" fill="#C49668" />
          <rect x="6" y="16" width="51" height="5" rx="1.5" fill="#B5895D" />
        </g>
      );

    case 'furn_desk_corner':
      return (
        <g>
          <ellipse cx="32" cy="52" rx="22" ry="3.5" fill="#000" opacity="0.14" />
          <line x1="14" y1="28" x2="14" y2="51" stroke="#A67E55" strokeWidth="3.2" strokeLinecap="round" />
          <line x1="26" y1="28" x2="26" y2="51" stroke="#A67E55" strokeWidth="3" strokeLinecap="round" />
          <line x1="50" y1="24" x2="50" y2="48" stroke="#A67E55" strokeWidth="3.2" strokeLinecap="round" />
          <rect x="14" y="41" width="12" height="3" rx="1" fill="#C7A078" />
          <path d="M12 14h40a3 3 0 0 1 3 3v8a2 2 0 0 1-2 2H34a6 6 0 0 0-6 6v10a2 2 0 0 1-2 2H13a3 3 0 0 1-3-3V17a3 3 0 0 1 2-3z" fill="#C7A078" />
          <path d="M12 14h40a3 3 0 0 1 3 3v3H10v-3a3 3 0 0 1 2-3z" fill="#D9B690" />
        </g>
      );

    case 'furn_desk_command':
      return (
        <g>
          <ellipse cx="32" cy="52" rx="26" ry="3.8" fill="#000" opacity="0.18" />
          {/* Dual PC pedestals */}
          <rect x="8" y="30" width="12" height="20" rx="2" fill="#23262C" />
          <rect x="44" y="30" width="12" height="20" rx="2" fill="#23262C" />
          <line x1="11" y1="36" x2="17" y2="36" stroke="#8C929E" strokeWidth="1.6" />
          <line x1="47" y1="36" x2="53" y2="36" stroke="#8C929E" strokeWidth="1.6" />
          {/* Lift columns */}
          <line x1="25" y1="26" x2="25" y2="45" stroke="#9AA0AA" strokeWidth="2.4" />
          <line x1="39" y1="26" x2="39" y2="45" stroke="#9AA0AA" strokeWidth="2.4" />
          {/* Sweeping U-shaped cockpit walnut deck with dark rim */}
          <path
            d="M7 22a11 11 0 0 1 11-10h28a11 11 0 0 1 11 10v11a3 3 0 0 1-3 3h-9a3 3 0 0 1-3-3v-4a10 10 0 0 0-20 0v4a3 3 0 0 1-3 3h-9a3 3 0 0 1-3-3z"
            fill="#1D1F24"
          />
          <path
            d="M9 22a9 9 0 0 1 9-8h28a9 9 0 0 1 9 8v9a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2v-3a12 12 0 0 0-24 0v3a2 2 0 0 1-2 2h-7a2 2 0 0 1-2-2z"
            fill="#7A4E2D"
          />
          {/* Built-in cup holder ring */}
          <circle cx="43.5" cy="30" r="2.2" fill="none" stroke="#9AA0AA" strokeWidth="1.2" />
        </g>
      );

    // Monitor Setup Collection (7 Draco GLBs)
    case 'prop_monitor_single':
      return (
        <g>
          <ellipse cx="32" cy="52" rx="18" ry="3" fill="#000" opacity="0.14" />
          <rect x="29" y="34" width="6" height="9" fill="#23262C" />
          <rect x="22" y="42" width="20" height="3" rx="1.2" fill="#2B2F38" />
          <rect x="13" y="13" width="38" height="23" rx="2.5" fill="#2B2F38" />
          <rect x="16" y="16" width="32" height="17" rx="1.2" fill="#3D4C6E" />
          <rect x="18" y="48" width="22" height="5" rx="1.2" fill="#3A3F4B" />
          <rect x="43" y="48" width="6" height="5" rx="2.5" fill="#3A3F4B" />
        </g>
      );

    case 'prop_monitor_stacked_laptop':
      return (
        <g>
          <ellipse cx="32" cy="53" rx="18" ry="3" fill="#000" opacity="0.14" />
          <rect x="29" y="25" width="6" height="10" fill="#23262C" />
          <rect x="14" y="9" width="36" height="18" rx="2.2" fill="#282C35" />
          <rect x="16.5" y="11.5" width="31" height="13" rx="1" fill="#46587C" />
          <rect x="17" y="32" width="30" height="15" rx="2" fill="#343944" />
          <rect x="19.5" y="34.5" width="25" height="10" rx="1" fill="#3D4A68" />
          <polygon points="12,51 17,47 47,47 52,51" fill="#23262C" />
        </g>
      );

    case 'prop_monitor_dual':
      return (
        <g>
          <ellipse cx="32" cy="52" rx="22" ry="3" fill="#000" opacity="0.14" />
          <rect x="16" y="35" width="4" height="8" fill="#B5BAC4" />
          <rect x="44" y="35" width="4" height="8" fill="#B5BAC4" />
          <rect x="11" y="42" width="14" height="2.8" rx="1" fill="#CFD3DC" />
          <rect x="39" y="42" width="14" height="2.8" rx="1" fill="#CFD3DC" />
          <rect x="6" y="19" width="24" height="17" rx="2.2" fill="#E5E7EB" />
          <rect x="8.5" y="21.5" width="19" height="12" rx="1" fill="#465370" />
          <rect x="34" y="19" width="24" height="17" rx="2.2" fill="#E5E7EB" />
          <rect x="36.5" y="21.5" width="19" height="12" rx="1" fill="#52627C" />
          <rect x="17" y="48" width="24" height="5" rx="1.2" fill="#2C303A" />
          <rect x="44" y="48" width="6" height="5" rx="2.5" fill="#2C303A" />
        </g>
      );

    case 'prop_monitor_dev':
      return (
        <g>
          <ellipse cx="32" cy="52" rx="22" ry="3" fill="#000" opacity="0.14" />
          <rect x="20" y="35" width="5" height="8" fill="#23262C" />
          <rect x="46" y="40" width="4" height="5" fill="#23262C" />
          <rect x="7" y="18" width="31" height="19" rx="2" fill="#2D323C" />
          <rect x="9.5" y="20.5" width="26" height="14" rx="1" fill="#3D4E70" />
          <rect x="41" y="10" width="16" height="31" rx="2" fill="#2D323C" />
          <rect x="43.5" y="12.5" width="11" height="26" rx="1" fill="#1D2330" />
          <line x1="45.5" y1="17" x2="52" y2="17" stroke="#E0A166" strokeWidth="1.5" />
          <line x1="45.5" y1="21" x2="51" y2="21" stroke="#7EB385" strokeWidth="1.5" />
          <line x1="45.5" y1="25" x2="53" y2="25" stroke="#B7C0CE" strokeWidth="1.5" />
          <line x1="45.5" y1="29" x2="50" y2="29" stroke="#E0A166" strokeWidth="1.5" />
          <rect x="13" y="48" width="22" height="4.8" rx="1.2" fill="#2B2F38" />
          <rect x="38" y="48" width="5.5" height="4.8" rx="2.2" fill="#2B2F38" />
        </g>
      );

    case 'prop_monitor_dual_arm':
      return (
        <g>
          <ellipse cx="32" cy="54" rx="20" ry="3" fill="#000" opacity="0.16" />
          {/* Heavy clamp & articulated gas-spring arms */}
          <rect x="8" y="46" width="11" height="7" rx="1.5" fill="#1E2026" />
          <line x1="13" y1="46" x2="21" y2="26" stroke="#363B45" strokeWidth="4.2" strokeLinecap="round" />
          <line x1="21" y1="26" x2="32" y2="18" stroke="#363B45" strokeWidth="3.8" strokeLinecap="round" />
          <line x1="15" y1="45" x2="27" y2="39" stroke="#2D313A" strokeWidth="4" strokeLinecap="round" />
          <circle cx="21" cy="26" r="3" fill="#C4CAD4" stroke="#22252C" strokeWidth="1" />
          <circle cx="27" cy="39" r="3" fill="#C4CAD4" stroke="#22252C" strokeWidth="1" />
          {/* Upper upright monitor */}
          <rect x="24" y="8" width="32" height="19" rx="2" fill="#24272E" />
          <rect x="26.5" y="10.5" width="27" height="14" rx="1" fill="#3B507A" />
          {/* Lower angled cockpit display */}
          <polygon points="22,49 28,33 56,33 50,49" fill="#24272E" />
          <polygon points="25.5,47 30,35.5 52.5,35.5 48,47" fill="#2D3E63" />
        </g>
      );

    case 'prop_monitor_tie':
      return (
        <g>
          <ellipse cx="32" cy="52" rx="24" ry="3" fill="#000" opacity="0.14" />
          <rect x="6" y="13" width="12" height="27" rx="1.8" fill="#282C35" />
          <rect x="8" y="15" width="8" height="23" rx="0.8" fill="#1E2433" />
          <line x1="9.5" y1="20" x2="14.5" y2="20" stroke="#E0A166" strokeWidth="1.4" />
          <line x1="9.5" y1="25" x2="14" y2="25" stroke="#7EB385" strokeWidth="1.4" />
          <rect x="20" y="19" width="24" height="16" rx="1.8" fill="#282C35" />
          <rect x="22" y="21" width="20" height="12" rx="0.8" fill="#46587C" />
          <rect x="29.5" y="35" width="5" height="7" fill="#1E2128" />
          <rect x="46" y="13" width="12" height="27" rx="1.8" fill="#282C35" />
          <rect x="48" y="15" width="8" height="23" rx="0.8" fill="#1E2433" />
          <line x1="49.5" y1="20" x2="54.5" y2="20" stroke="#7EB385" strokeWidth="1.4" />
          <line x1="49.5" y1="25" x2="54" y2="25" stroke="#E0A166" strokeWidth="1.4" />
          <rect x="18" y="48" width="22" height="4.8" rx="1.2" fill="#2B2F38" />
          <rect x="43" y="48" width="5.5" height="4.8" rx="2.2" fill="#2B2F38" />
        </g>
      );

    case 'prop_monitor_hex':
      return (
        <g>
          <ellipse cx="32" cy="52" rx="24" ry="3" fill="#000" opacity="0.16" />
          <rect x="6" y="14" width="16" height="11" rx="1.5" fill="#E5E7EB" />
          <rect x="7.5" y="15.5" width="13" height="8" rx="0.6" fill="#465572" />
          <rect x="6" y="27" width="16" height="11" rx="1.5" fill="#E5E7EB" />
          <rect x="7.5" y="28.5" width="13" height="8" rx="0.6" fill="#3B4A66" />
          <rect x="24" y="12" width="16" height="11" rx="1.5" fill="#E5E7EB" />
          <rect x="25.5" y="13.5" width="13" height="8" rx="0.6" fill="#526486" />
          <rect x="24" y="25" width="16" height="11" rx="1.5" fill="#2B2F38" />
          <rect x="25.5" y="26.5" width="13" height="8" rx="0.6" fill="#44577A" />
          <rect x="42" y="14" width="16" height="11" rx="1.5" fill="#2B2F38" />
          <rect x="43.5" y="15.5" width="13" height="8" rx="0.6" fill="#3F4F6D" />
          <rect x="42" y="27" width="16" height="11" rx="1.5" fill="#2B2F38" />
          <rect x="43.5" y="28.5" width="13" height="8" rx="0.6" fill="#37455F" />
          <rect x="29.5" y="36" width="5" height="6.5" fill="#1D2026" />
          <rect x="18" y="48" width="22" height="4.8" rx="1.2" fill="#2B2F38" />
          <rect x="43" y="48" width="5.5" height="4.8" rx="2.2" fill="#2B2F38" />
        </g>
      );

    // Architectural Window Collection (10 Draco GLBs)
    case 'wall_window_awning':
      return (
        <g>
          <rect x="9" y="16" width="46" height="30" rx="2" fill="#B5D8EE" />
          <polygon points="10,18 54,18 57,41 7,41" fill="#8CC2E4" opacity="0.72" />
          <rect x="9" y="16" width="46" height="30" rx="2" fill="none" stroke="#262930" strokeWidth="3.5" />
          <polygon points="11,19 53,19 56,40 8,40" fill="none" stroke="#363B45" strokeWidth="2.4" />
          <line x1="11" y1="30" x2="9" y2="39" stroke="#C4CAD4" strokeWidth="1.6" />
          <line x1="53" y1="30" x2="55" y2="39" stroke="#C4CAD4" strokeWidth="1.6" />
          <rect x="7" y="45" width="50" height="4.5" rx="1.5" fill="#1F2228" />
        </g>
      );

    case 'wall_window_glass_block':
      return (
        <g>
          <rect x="9" y="16" width="46" height="30" rx="2" fill="#D5E5EE" stroke="#262930" strokeWidth="3.2" />
          {[0, 1, 2, 3].map((c) =>
            [0, 1, 2].map((r) => (
              <rect
                key={`${c}-${r}`}
                x={12 + c * 10.5}
                y={19 + r * 8.5}
                width="8.8"
                height="6.8"
                rx="1"
                fill={(c + r) % 2 === 0 ? '#B7D3E3' : '#CBE0EC'}
                stroke="#EAE8E2"
                strokeWidth="0.9"
              />
            )),
          )}
        </g>
      );

    case 'wall_window_round':
      return (
        <g>
          <circle cx="32" cy="32" r="21" fill="#A6CFE9" stroke="#8C623D" strokeWidth="5.5" />
          <line x1="12" y1="32" x2="52" y2="32" stroke="#8C623D" strokeWidth="2.8" />
          <line x1="32" y1="12" x2="32" y2="52" stroke="#8C623D" strokeWidth="2.8" />
          <path d="M21 24l8-8" stroke="#FFF" strokeWidth="2" opacity="0.55" strokeLinecap="round" />
        </g>
      );

    case 'wall_window_casement':
      return (
        <g>
          <rect x="11" y="11" width="42" height="42" rx="1.5" fill="#B5D8EE" stroke="#24272E" strokeWidth="3.5" />
          <line x1="11" y1="24" x2="53" y2="24" stroke="#24272E" strokeWidth="3" />
          <line x1="36" y1="24" x2="36" y2="53" stroke="#24272E" strokeWidth="3" />
          <polygon points="36,24 56,28 56,49 36,53" fill="#89C0E3" opacity="0.82" stroke="#24272E" strokeWidth="2.2" />
          <line x1="40" y1="37" x2="40" y2="42" stroke="#C8CDD6" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      );

    case 'wall_window_lunette':
      return (
        <g>
          <path d="M9 44a23 23 0 0 1 46 0z" fill="#A6CFE9" stroke="#ECE5D8" strokeWidth="4" />
          <path d="M24 44a8 8 0 0 1 16 0z" fill="none" stroke="#ECE5D8" strokeWidth="2" />
          <line x1="32" y1="36" x2="32" y2="21" stroke="#ECE5D8" strokeWidth="1.8" />
          <line x1="26" y1="38" x2="16" y2="28" stroke="#ECE5D8" strokeWidth="1.8" />
          <line x1="38" y1="38" x2="48" y2="28" stroke="#ECE5D8" strokeWidth="1.8" />
          <rect x="6" y="43" width="52" height="5" rx="1.8" fill="#B5895D" />
        </g>
      );

    case 'wall_window_arch':
      return (
        <g>
          <path d="M16 51V29a16 16 0 0 1 32 0v22z" fill="#A6CFE9" stroke="#DCD4C6" strokeWidth="4.5" />
          <rect x="28" y="8" width="8" height="6" rx="1" fill="#CFC6B7" />
          <line x1="17" y1="29" x2="47" y2="29" stroke="#2B2E35" strokeWidth="2" />
          <line x1="32" y1="14" x2="32" y2="50" stroke="#2B2E35" strokeWidth="1.8" />
          <line x1="32" y1="29" x2="21" y2="18" stroke="#2B2E35" strokeWidth="1.4" />
          <line x1="32" y1="29" x2="43" y2="18" stroke="#2B2E35" strokeWidth="1.4" />
          <line x1="18" y1="39" x2="46" y2="39" stroke="#2B2E35" strokeWidth="1.6" />
          <rect x="12" y="50" width="40" height="4.5" rx="1.5" fill="#C9C0B0" />
        </g>
      );

    case 'wall_window_french':
      return (
        <g>
          <rect x="10" y="10" width="44" height="4" rx="1" fill="#CFC6B7" />
          <rect x="12" y="13" width="40" height="38" fill="#A6CFE9" stroke="#DCD4C6" strokeWidth="4.2" />
          <line x1="32" y1="14" x2="32" y2="50" stroke="#282C34" strokeWidth="3" />
          <line x1="22" y1="14" x2="22" y2="50" stroke="#282C34" strokeWidth="1.5" />
          <line x1="42" y1="14" x2="42" y2="50" stroke="#282C34" strokeWidth="1.5" />
          <line x1="13" y1="26" x2="51" y2="26" stroke="#282C34" strokeWidth="1.5" />
          <line x1="13" y1="38" x2="51" y2="38" stroke="#282C34" strokeWidth="1.5" />
          <line x1="29" y1="31" x2="29" y2="36" stroke="#D8AE58" strokeWidth="2" strokeLinecap="round" />
          <line x1="35" y1="31" x2="35" y2="36" stroke="#D8AE58" strokeWidth="2" strokeLinecap="round" />
          <rect x="9" y="50" width="46" height="4.5" rx="1.5" fill="#C9C0B0" />
        </g>
      );

    case 'wall_window_garden':
      return (
        <g>
          <polygon points="10,18 16,12 48,12 54,18 54,48 10,48" fill="#B5D8EE" stroke="#6F8772" strokeWidth="3" />
          <line x1="10" y1="18" x2="54" y2="18" stroke="#6F8772" strokeWidth="2.5" />
          <line x1="32" y1="12" x2="32" y2="48" stroke="#6F8772" strokeWidth="1.8" />
          <rect x="11" y="34" width="42" height="3" fill="#B5895D" />
          <rect x="18" y="28" width="6" height="6" rx="1" fill="#C86A4B" />
          <circle cx="21" cy="26" r="3.2" fill="#5B825E" />
          <rect x="39" y="29" width="6" height="5" rx="1" fill="#EDE6D8" />
          <circle cx="42" cy="27" r="2.8" fill="#5B825E" />
          <rect x="7" y="47" width="50" height="5" rx="1.6" fill="#A67E55" />
        </g>
      );

    case 'wall_window_picture':
      return (
        <g>
          <rect x="5" y="14" width="54" height="36" rx="1.5" fill="#A6CFE9" stroke="#22252C" strokeWidth="3.5" />
          <line x1="18" y1="15" x2="18" y2="49" stroke="#22252C" strokeWidth="2.8" />
          <line x1="46" y1="15" x2="46" y2="49" stroke="#22252C" strokeWidth="2.8" />
          <line x1="6" y1="32" x2="18" y2="32" stroke="#22252C" strokeWidth="2.2" />
          <line x1="46" y1="32" x2="58" y2="32" stroke="#22252C" strokeWidth="2.2" />
          <path d="M24 38l10-12h4l-10 12z" fill="#FFF" opacity="0.32" />
        </g>
      );

    case 'wall_window_bay':
      return (
        <g>
          <polygon points="7,15 18,12 46,12 57,15 57,46 46,49 18,49 7,46" fill="#A6CFE9" stroke="#E5DDD0" strokeWidth="3.5" />
          <polygon points="7,15 18,11 46,11 57,15 57,18 7,18" fill="#2B2E36" />
          <line x1="18" y1="16" x2="18" y2="47" stroke="#E5DDD0" strokeWidth="2.8" />
          <line x1="46" y1="16" x2="46" y2="47" stroke="#E5DDD0" strokeWidth="2.8" />
          <polygon points="5,46 59,46 55,52 9,52" fill="#B5895D" />
        </g>
      );

    // Boss & Designer Chair Collection (8 Draco GLBs)
    case 'furn_chair_boss':
      return (
        <g>
          <ellipse cx="32" cy="54" rx="19" ry="3.5" fill="#000" opacity="0.16" />
          <line x1="32" y1="43" x2="32" y2="51" stroke="#25282E" strokeWidth="4.2" />
          <line x1="18" y1="52" x2="46" y2="52" stroke="#25282E" strokeWidth="3.2" strokeLinecap="round" />
          <rect x="29" y="47" width="6" height="2.4" rx="1" fill="#D8AE58" />
          {/* Sculpted headrest */}
          <rect x="21" y="7" width="22" height="8" rx="3.5" fill="#6B4226" stroke="#3F2413" strokeWidth="1.2" />
          {/* Winged walnut & tufted leather high back */}
          <rect x="16" y="16" width="32" height="21" rx="5" fill="#462815" />
          <rect x="19" y="18" width="26" height="5" rx="2" fill="#7D4E2D" />
          <rect x="19" y="24" width="26" height="5" rx="2" fill="#633A1E" />
          <rect x="19" y="30" width="26" height="5" rx="2" fill="#7D4E2D" />
          {/* Seat & executive armrests */}
          <rect x="15" y="37" width="34" height="7" rx="3" fill="#6B4226" />
          <path d="M13 30v9M51 30v9" stroke="#3F2413" strokeWidth="3.8" strokeLinecap="round" />
        </g>
      );

    case 'furn_chair_walnut_tuft':
      return (
        <g>
          <ellipse cx="32" cy="53" rx="15" ry="3.2" fill="#000" opacity="0.15" />
          <line x1="32" y1="42" x2="32" y2="50" stroke="#23262C" strokeWidth="3.5" />
          <line x1="20" y1="51" x2="44" y2="51" stroke="#23262C" strokeWidth="2.8" strokeLinecap="round" />
          <rect x="18" y="14" width="28" height="22" rx="4.5" fill="#6B4226" />
          <rect x="21" y="17" width="22" height="16" rx="3" fill="#D4953A" />
          <line x1="21" y1="25" x2="43" y2="25" stroke="#A86E22" strokeWidth="1.2" />
          <rect x="17" y="36" width="30" height="6.5" rx="2.5" fill="#2B303A" />
          <path d="M16 30v7M48 30v7" stroke="#6B4226" strokeWidth="3" strokeLinecap="round" />
        </g>
      );

    case 'furn_chair_exec_cream':
      return (
        <g>
          <ellipse cx="32" cy="53" rx="15" ry="3.2" fill="#000" opacity="0.15" />
          <line x1="32" y1="42" x2="32" y2="50" stroke="#9EA4B0" strokeWidth="3.5" />
          <line x1="20" y1="51" x2="44" y2="51" stroke="#9EA4B0" strokeWidth="2.8" strokeLinecap="round" />
          <rect x="20" y="14" width="24" height="10" rx="3" fill="#E8DFD1" />
          <rect x="20" y="26" width="24" height="10" rx="3" fill="#DFD5C5" />
          <rect x="18" y="37" width="28" height="6" rx="2.5" fill="#E8DFD1" />
          <path d="M16 28v11M48 28v11" stroke="#2C303A" strokeWidth="3" strokeLinecap="round" />
        </g>
      );

    case 'furn_chair_retro_office':
      return (
        <g>
          <ellipse cx="32" cy="53" rx="14" ry="3.2" fill="#000" opacity="0.15" />
          <line x1="32" y1="42" x2="32" y2="50" stroke="#23262C" strokeWidth="3.2" />
          <line x1="21" y1="51" x2="43" y2="51" stroke="#23262C" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="32" y1="24" x2="32" y2="41" stroke="#23262C" strokeWidth="3.2" />
          <rect x="19" y="15" width="26" height="12" rx="3" fill="#B5895D" />
          <rect x="18" y="36" width="28" height="7" rx="3" fill="#3C6B82" />
        </g>
      );

    case 'furn_chair_eames':
      return (
        <g>
          <ellipse cx="32" cy="53" rx="15" ry="3.2" fill="#000" opacity="0.14" />
          <line x1="23" y1="38" x2="17" y2="52" stroke="#B68B60" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="41" y1="38" x2="47" y2="52" stroke="#B68B60" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="22" y1="43" x2="42" y2="46" stroke="#23262C" strokeWidth="1.2" />
          <line x1="42" y1="43" x2="22" y2="46" stroke="#23262C" strokeWidth="1.2" />
          <path d="M20 14h24a4 4 0 0 1 4 4v17H16V18a4 4 0 0 1 4-4z" fill="#DFD2C0" />
          <rect x="15" y="34" width="34" height="6" rx="3" fill="#D5C6B2" />
        </g>
      );

    case 'furn_chair_ball':
      return (
        <g>
          <ellipse cx="32" cy="54" rx="16" ry="3.2" fill="#000" opacity="0.14" />
          <path d="M22 52h20l-4-6H26z" fill="#E8E3DC" />
          <circle cx="32" cy="30" r="19" fill="#F0EBE3" stroke="#D8D0C4" strokeWidth="1.5" />
          <ellipse cx="33" cy="30" rx="13" ry="15" fill="#DF9E46" />
          <ellipse cx="33" cy="38" rx="10" ry="5" fill="#C47E28" />
        </g>
      );

    case 'furn_chair_egg':
      return (
        <g>
          <ellipse cx="32" cy="54" rx="15" ry="3.2" fill="#000" opacity="0.14" />
          <line x1="32" y1="43" x2="32" y2="51" stroke="#AEB4C0" strokeWidth="3.2" />
          <line x1="21" y1="52" x2="43" y2="52" stroke="#AEB4C0" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M16 14c0-4 32-4 32 0l3 22c0 6-6 9-19 9s-19-3-19-9z" fill="#EDE8E0" />
          <path d="M20 17c0-2 24-2 24 0l2 18c0 4-4 7-14 7s-14-3-14-7z" fill="#3B6E8C" />
        </g>
      );

    case 'furn_chair_papasan':
      return (
        <g>
          <ellipse cx="32" cy="53" rx="16" ry="3.2" fill="#000" opacity="0.14" />
          <line x1="22" y1="36" x2="17" y2="52" stroke="#25282E" strokeWidth="2.2" />
          <line x1="42" y1="36" x2="47" y2="52" stroke="#25282E" strokeWidth="2.2" />
          <line x1="22" y1="36" x2="43" y2="52" stroke="#25282E" strokeWidth="1.5" />
          <line x1="42" y1="36" x2="21" y2="52" stroke="#25282E" strokeWidth="1.5" />
          <ellipse cx="32" cy="27" rx="22" ry="15" fill="#7D4E2A" />
          <ellipse cx="32" cy="26" rx="19" ry="12" fill="#E5AE4E" />
          <circle cx="32" cy="26" r="4" fill="#C48C2C" />
        </g>
      );

    // Floor Finishes (Wood, Parquet & Marble Swatches)
    case 'floor_oak_default':
      return (
        <g>
          <rect x="8" y="8" width="48" height="48" rx="8" fill="#D4B28C" />
          {[18, 28, 38, 48].map((y) => (
            <line key={y} x1="8" y1={y} x2="56" y2={y} stroke="#A8825A" strokeWidth="1.3" />
          ))}
          <line x1="28" y1="8" x2="28" y2="18" stroke="#A8825A" strokeWidth="1.2" />
          <line x1="40" y1="18" x2="40" y2="28" stroke="#A8825A" strokeWidth="1.2" />
          <line x1="22" y1="28" x2="22" y2="38" stroke="#A8825A" strokeWidth="1.2" />
          <line x1="36" y1="38" x2="36" y2="48" stroke="#A8825A" strokeWidth="1.2" />
        </g>
      );

    case 'floor_herringbone_walnut':
    case 'floor_herringbone_ash': {
      const bg = itemId === 'floor_herringbone_ash' ? '#5E5C58' : '#7A4C2C';
      const alt = itemId === 'floor_herringbone_ash' ? '#4C4A47' : '#653D22';
      const seam = itemId === 'floor_herringbone_ash' ? '#2A2927' : '#3C2110';
      return (
        <g>
          <rect x="8" y="8" width="48" height="48" rx="8" fill={bg} />
          <path d="M12 18 L24 10 L32 18 L44 10 L52 18" fill="none" stroke={alt} strokeWidth="5" />
          <path d="M12 30 L24 22 L32 30 L44 22 L52 30" fill="none" stroke={alt} strokeWidth="5" />
          <path d="M12 42 L24 34 L32 42 L44 34 L52 42" fill="none" stroke={alt} strokeWidth="5" />
          <path d="M12 24 L24 16 L32 24 L44 16 L52 24" fill="none" stroke={seam} strokeWidth="1.2" />
          <path d="M12 36 L24 28 L32 36 L44 28 L52 36" fill="none" stroke={seam} strokeWidth="1.2" />
          <path d="M12 48 L24 40 L32 48 L44 40 L52 48" fill="none" stroke={seam} strokeWidth="1.2" />
        </g>
      );
    }

    case 'floor_planks_espresso':
      return (
        <g>
          <rect x="8" y="8" width="48" height="48" rx="8" fill="#422C1D" />
          {[18, 28, 38, 48].map((y) => (
            <line key={y} x1="8" y1={y} x2="56" y2={y} stroke="#24160D" strokeWidth="1.5" />
          ))}
          <rect x="8" y="18" width="48" height="10" fill="#4C3423" opacity="0.55" />
          <rect x="8" y="38" width="48" height="10" fill="#352216" opacity="0.55" />
        </g>
      );

    case 'floor_versailles_oak':
    case 'floor_versailles_dark': {
      const bg = itemId === 'floor_versailles_dark' ? '#3B2518' : '#8F6039';
      const line = itemId === 'floor_versailles_dark' ? '#1E1109' : '#57361B';
      const hi = itemId === 'floor_versailles_dark' ? '#543826' : '#A9774C';
      return (
        <g>
          <rect x="8" y="8" width="48" height="48" rx="8" fill={bg} />
          <rect x="13" y="13" width="38" height="38" rx="2" fill="none" stroke={line} strokeWidth="2" />
          <line x1="13" y1="32" x2="32" y2="13" stroke={hi} strokeWidth="3.2" />
          <line x1="22" y1="42" x2="42" y2="22" stroke={hi} strokeWidth="3.2" />
          <line x1="32" y1="51" x2="51" y2="32" stroke={hi} strokeWidth="3.2" />
          <line x1="13" y1="32" x2="32" y2="51" stroke={line} strokeWidth="2.4" />
          <line x1="22" y1="22" x2="42" y2="42" stroke={line} strokeWidth="2.4" />
          <line x1="32" y1="13" x2="51" y2="32" stroke={line} strokeWidth="2.4" />
        </g>
      );
    }

    case 'floor_basketweave_oak':
      return (
        <g>
          <rect x="8" y="8" width="48" height="48" rx="8" fill="#9E6A3E" />
          <rect x="10" y="10" width="21" height="21" fill="#AE794B" stroke="#5A391E" strokeWidth="1.2" />
          <rect x="33" y="10" width="21" height="21" fill="#8D5C34" stroke="#5A391E" strokeWidth="1.2" />
          <rect x="10" y="33" width="21" height="21" fill="#8D5C34" stroke="#5A391E" strokeWidth="1.2" />
          <rect x="33" y="33" width="21" height="21" fill="#AE794B" stroke="#5A391E" strokeWidth="1.2" />
          <line x1="10" y1="17" x2="31" y2="17" stroke="#5A391E" strokeWidth="1" />
          <line x1="10" y1="24" x2="31" y2="24" stroke="#5A391E" strokeWidth="1" />
          <line x1="40" y1="10" x2="40" y2="31" stroke="#5A391E" strokeWidth="1" />
          <line x1="47" y1="10" x2="47" y2="31" stroke="#5A391E" strokeWidth="1" />
          <line x1="17" y1="33" x2="17" y2="54" stroke="#5A391E" strokeWidth="1" />
          <line x1="24" y1="33" x2="24" y2="54" stroke="#5A391E" strokeWidth="1" />
          <line x1="33" y1="40" x2="54" y2="40" stroke="#5A391E" strokeWidth="1" />
          <line x1="33" y1="47" x2="54" y2="47" stroke="#5A391E" strokeWidth="1" />
        </g>
      );

    case 'floor_checker_wood':
      return (
        <g>
          <rect x="8" y="8" width="48" height="48" rx="8" fill="#DEC7A2" />
          {[0, 1, 2, 3].map((r) =>
            [0, 1, 2, 3].map((c) =>
              (r + c) % 2 === 1 ? (
                <rect key={`${r}-${c}`} x={8 + c * 12} y={8 + r * 12} width="12" height="12" fill="#5B3A23" />
              ) : null,
            ),
          )}
        </g>
      );

    case 'floor_star_inlay':
      return (
        <g>
          <rect x="8" y="8" width="48" height="48" rx="8" fill="#A6865A" />
          <polygon points="32,11 53,32 32,53 11,32" fill="none" stroke="#3C2718" strokeWidth="2.2" />
          <polygon points="32,20 35,29 44,32 35,35 32,44 29,35 20,32 29,29" fill="#3A2517" />
        </g>
      );

    case 'floor_rustic_barn':
      return (
        <g>
          <rect x="8" y="8" width="48" height="48" rx="8" fill="#8C7A6B" />
          {[18, 28, 38, 48].map((x) => (
            <line key={x} x1={x} y1="8" x2={x} y2="56" stroke="#4D4137" strokeWidth="1.4" />
          ))}
          <rect x="18" y="8" width="10" height="48" fill="#7B6B5D" opacity="0.5" />
          <rect x="38" y="8" width="10" height="48" fill="#9A8879" opacity="0.45" />
        </g>
      );

    case 'floor_marble_calacatta':
    case 'wall_marble_carrara': {
      const vein = itemId === 'floor_marble_calacatta' ? '#B99768' : '#9CA2AA';
      return (
        <g>
          <rect x="8" y="8" width="48" height="48" rx="8" fill="#F0EDE6" stroke="#D8D3CA" strokeWidth="1" />
          <path d="M10 24 C22 18, 34 34, 54 16" fill="none" stroke={vein} strokeWidth="2.2" opacity="0.7" />
          <path d="M12 46 C26 38, 40 46, 54 34" fill="none" stroke={vein} strokeWidth="1.5" opacity="0.55" />
        </g>
      );
    }

    case 'floor_marble_nero':
    case 'wall_marble_nero':
      return (
        <g>
          <rect x="8" y="8" width="48" height="48" rx="8" fill="#191B1E" />
          <path d="M10 22 C24 16, 36 34, 54 18" fill="none" stroke="#EAECEF" strokeWidth="1.6" opacity="0.7" />
          <path d="M12 48 C26 36, 40 44, 54 32" fill="none" stroke="#CFA564" strokeWidth="1.3" opacity="0.65" />
        </g>
      );

    case 'floor_marble_emerald':
    case 'wall_marble_emerald':
      return (
        <g>
          <rect x="8" y="8" width="48" height="48" rx="8" fill="#214138" />
          <path d="M10 26 C24 18, 36 32, 54 14" fill="none" stroke="#CDE5DC" strokeWidth="1.8" opacity="0.62" />
          <path d="M14 48 C28 40, 42 48, 54 36" fill="none" stroke="#8EB8A8" strokeWidth="1.4" opacity="0.5" />
        </g>
      );

    case 'floor_travertine_beige':
      return (
        <g>
          <rect x="8" y="8" width="48" height="48" rx="8" fill="#C9B9A5" />
          <path d="M8 22 Q32 18 56 24" fill="none" stroke="#A6947E" strokeWidth="2.5" opacity="0.6" />
          <path d="M8 38 Q32 42 56 36" fill="none" stroke="#E5D9C8" strokeWidth="2.2" opacity="0.65" />
        </g>
      );

    // Wall Finishes (Architectural & Marble Swatches)
    case 'wall_plaster_default':
      return (
        <g>
          <rect x="8" y="8" width="48" height="48" rx="8" fill="#EDE4D8" stroke="#D5C8B8" strokeWidth="1.2" />
          <circle cx="24" cy="24" r="10" fill="#FAF5EC" opacity="0.55" />
          <circle cx="42" cy="40" r="11" fill="#DFD3C3" opacity="0.4" />
        </g>
      );

    case 'wall_brick_red':
      return (
        <g>
          <rect x="8" y="8" width="48" height="48" rx="8" fill="#C6B8A8" />
          {[11, 22, 33, 44].map((y, row) => {
            const off = row % 2 === 1 ? 8 : 0;
            return (
              <g key={y}>
                <rect x={10 + off} y={y} width="18" height="8" rx="1" fill="#9E4935" />
                <rect x={31 + off} y={y} width={off ? 15 : 22} height="8" rx="1" fill="#AD543D" />
              </g>
            );
          })}
        </g>
      );

    case 'wall_stone_stacked':
      return (
        <g>
          <rect x="8" y="8" width="48" height="48" rx="8" fill="#4A4742" />
          <rect x="10" y="11" width="22" height="9" rx="3" fill="#8F8B83" />
          <rect x="34" y="11" width="19" height="9" rx="3" fill="#77746D" />
          <rect x="10" y="23" width="15" height="9" rx="3" fill="#77746D" />
          <rect x="27" y="23" width="26" height="9" rx="3" fill="#9C968B" />
          <rect x="10" y="35" width="25" height="9" rx="3" fill="#8A857C" />
          <rect x="37" y="35" width="16" height="9" rx="3" fill="#706D67" />
          <rect x="10" y="46" width="18" height="7" rx="2.5" fill="#9A948A" />
          <rect x="30" y="46" width="23" height="7" rx="2.5" fill="#7C7870" />
        </g>
      );

    case 'wall_concrete_raw':
      return (
        <g>
          <rect x="8" y="8" width="48" height="48" rx="8" fill="#A6A8AB" />
          <line x1="32" y1="8" x2="32" y2="56" stroke="#6E7175" strokeWidth="1.4" />
          <line x1="8" y1="32" x2="56" y2="32" stroke="#6E7175" strokeWidth="1.4" />
          <circle cx="16" cy="16" r="1.8" fill="#5D6064" />
          <circle cx="48" cy="16" r="1.8" fill="#5D6064" />
          <circle cx="16" cy="48" r="1.8" fill="#5D6064" />
          <circle cx="48" cy="48" r="1.8" fill="#5D6064" />
        </g>
      );

    case 'wall_timber_horizontal':
      return (
        <g>
          <rect x="8" y="8" width="48" height="48" rx="8" fill="#B87B43" />
          {[17, 26, 35, 44].map((y) => (
            <line key={y} x1="8" y1={y} x2="56" y2={y} stroke="#6E441E" strokeWidth="1.5" />
          ))}
        </g>
      );

    case 'wall_cladding_slat':
      return (
        <g>
          <rect x="8" y="8" width="48" height="48" rx="8" fill="#232120" />
          {[12, 20, 28, 36, 44, 52].map((x) => (
            <rect key={x} x={x} y="8" width="4.8" height="48" fill="#BA8752" />
          ))}
        </g>
      );

    case 'wall_green_botanical':
      return (
        <g>
          <rect x="8" y="8" width="48" height="48" rx="8" fill="#213922" />
          <circle cx="20" cy="20" r="8" fill="#3B6939" />
          <circle cx="36" cy="18" r="7" fill="#528247" />
          <circle cx="46" cy="30" r="8" fill="#335C32" />
          <circle cx="26" cy="36" r="9" fill="#477842" />
          <circle cx="40" cy="44" r="8" fill="#60904F" />
          <circle cx="18" cy="46" r="6" fill="#2F542E" />
        </g>
      );

    case 'wall_glass_curtain':
      return (
        <g>
          <rect x="8" y="8" width="48" height="48" rx="8" fill="#466E80" />
          <polygon points="10,10 30,10 10,30" fill="#A6D5E8" opacity="0.35" />
          <polygon points="34,34 54,34 34,54" fill="#A6D5E8" opacity="0.28" />
          <line x1="24" y1="8" x2="24" y2="56" stroke="#222930" strokeWidth="2.4" />
          <line x1="40" y1="8" x2="40" y2="56" stroke="#222930" strokeWidth="2.4" />
          <line x1="8" y1="24" x2="56" y2="24" stroke="#222930" strokeWidth="2.4" />
          <line x1="8" y1="40" x2="56" y2="40" stroke="#222930" strokeWidth="2.4" />
        </g>
      );

    case 'wall_marble_rose':
      return (
        <g>
          <rect x="8" y="8" width="48" height="48" rx="8" fill="#E4C2B2" />
          <path d="M10 24 C24 16, 36 32, 54 16" fill="none" stroke="#B6765E" strokeWidth="2" opacity="0.65" />
          <path d="M12 46 C28 38, 42 46, 54 34" fill="none" stroke="#FAF0EA" strokeWidth="1.6" opacity="0.65" />
        </g>
      );

    default:
      return (
        <g>
          <rect x="16" y="16" width="32" height="32" rx="8" fill={accentColor} />
        </g>
      );
  }
}

const THUMBNAIL_SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-8 w-8',
  md: 'h-12 w-12',
  lg: 'h-14 w-14',
};

export function ItemThumbnail({
  itemId,
  accentColor,
  isDark = false,
  size = 'md',
  variant = 'boxed',
  footprint,
}: ItemThumbnailProps) {
  const [failedItemId, setFailedItemId] = useState<string | null>(null);
  const sizeClass = THUMBNAIL_SIZE_CLASSES[size];
  const surfaceClass =
    variant === 'bare'
      ? ''
      : isDark
        ? 'overflow-hidden rounded-xl border border-white/12 bg-[#2B2723]/70'
        : 'overflow-hidden rounded-xl border border-[#DFD8CA] bg-[#EFEAE0]';

  const showFallback = failedItemId === itemId;

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center ${sizeClass} ${surfaceClass}`}
      aria-hidden="true"
    >
      {showFallback ? (
        <svg viewBox="0 0 64 64" className="h-full w-full">
          {renderArtwork(itemId, accentColor)}
        </svg>
      ) : (
        <img
          key={itemId}
          src={`/thumbnails/items/${itemId}.webp`}
          alt=""
          loading="lazy"
          decoding="async"
          draggable={false}
          onError={() => setFailedItemId(itemId)}
          className="h-full w-full select-none object-contain p-0.5"
        />
      )}
      {footprint && (
        <span className="pointer-events-none absolute right-1 bottom-1 rounded bg-[#2B2723]/78 px-1 py-0.5 text-[9px] leading-none font-semibold text-[#F7F4EE] tabular-nums">
          {footprint}
        </span>
      )}
    </div>
  );
}
