import React from 'react';
import Svg, {
  Circle,
  Ellipse,
  Line,
  Path,
  Polyline,
  Rect,
} from 'react-native-svg';
import {COLORS} from '../utils/theme';

interface SportMateIconProps {
  name?: string;
  size?: number;
  color?: string;
}

const normalizeName = (name?: string) => {
  if (!name) {
    return 'SPARK';
  }

  const normalized = name
    .trim()
    .toUpperCase()
    .replace(/Ç/g, 'C')
    .replace(/Ğ/g, 'G')
    .replace(/İ/g, 'I')
    .replace(/Ö/g, 'O')
    .replace(/Ş/g, 'S')
    .replace(/Ü/g, 'U');

  const aliases: Record<string, string> = {
    EMAIL: 'EMAIL',
    'EMAIL-OUTLINE': 'EMAIL',
    LOCK: 'LOCK',
    'LOCK-OUTLINE': 'LOCK',
    'LOCK-CHECK-OUTLINE': 'LOCK',
    ACCOUNT: 'PROFILE',
    'ACCOUNT-OUTLINE': 'PROFILE',
    PHONE: 'PHONE',
    'PHONE-OUTLINE': 'PHONE',
    INFORMATION: 'INFO',
    'INFORMATION-OUTLINE': 'INFO',
    BOOK: 'LESSON',
    'BOOK-OUTLINE': 'LESSON',
    'CURRENCY-TRY': 'PRICE',
    TEXT: 'TEXT',
    SA: 'SH',
    SH: 'SH',
    EK: 'EK',
    KU: 'PROFILE',
    KL: 'USERS',
    KY: 'USERS',
    BL: 'BELL',
    HR: 'MAP',
    MP: 'MAP',
    ARA: 'SEARCH',
    SF: 'KEY',
    GP: 'TRUST',
    ES: 'MATCH',
    DR: 'LESSON',
    EG: 'INSTRUCTOR',
    PU: 'STAR',
    OK: 'CHECK',
    SY: 'FLAG',
    SG: 'FLAG',
    OG: 'STUDENT',
    TK: 'REQUESTS',
    CK: 'LOGOUT',
    GL: 'PRIVACY',
    PR: 'PROFILE',
    SV: 'LEVEL',
    YR: 'SUPPORT',
    DS: 'SUPPORT',
    KM: 'LOCATION',
    MS: 'CLOCK',
    YN: 'CLOCK',
    BAN: 'BAN',
    BLOCK: 'BAN',
    CLOSE: 'CLOSE',
    X: 'CLOSE',
    AS: 'HOME',
    KR: 'RENTAL',
    AK: 'FEED',
    CAL: 'CALENDAR',
    TKV: 'CALENDAR',
    PH: 'PHOTO',
    FL: 'FILTER',
    RP: 'REPORT',
    GR: 'REPORT',
    AY: 'SETTINGS',
    PY: 'DASHBOARD',
    ON: 'CHECK',
    CH: 'CHAT',
    CHAT: 'CHAT',
    FT: 'SOCCER',
    BS: 'BASKETBALL',
    TN: 'TENNIS',
    VL: 'VOLLEYBALL',
    YZ: 'SWIM',
    KS: 'RUN',
    FN: 'FITNESS',
    BK: 'BIKE',
    SP: 'SPORT',
    '+': 'ADD',
    '>': 'ARROW_RIGHT',
    '...': 'DOTS',
    KADIN: 'FEMALE',
    ERKEK: 'MALE',
    DIGER: 'OTHER',
    GOOGLE: 'GOOGLE',
    FACEBOOK: 'FACEBOOK',
  };

  return aliases[normalized] || normalized;
};

const SportMateIcon: React.FC<SportMateIconProps> = ({
  name,
  size = 20,
  color = COLORS.primary,
}) => {
  const icon = normalizeName(name);
  const strokeWidth = size <= 18 ? 2.2 : 2;

  const common = {
    stroke: color,
    strokeWidth,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none' as const,
  };

  const renderIcon = () => {
    switch (icon) {
      case 'EMAIL':
        return (
          <>
            <Rect x="3.5" y="6" width="17" height="12" rx="3" {...common} />
            <Path d="M5.5 8l6.5 5 6.5-5" {...common} />
          </>
        );
      case 'LOCK':
        return (
          <>
            <Rect x="5.5" y="10" width="13" height="9.5" rx="2.8" {...common} />
            <Path d="M8.5 10V8a3.5 3.5 0 017 0v2" {...common} />
            <Circle cx="12" cy="14.5" r="1" fill={color} />
          </>
        );
      case 'PROFILE':
        return (
          <>
            <Circle cx="12" cy="8" r="3.2" {...common} />
            <Path d="M5.5 18.5c1.7-2.9 4-4.3 6.5-4.3s4.8 1.4 6.5 4.3" {...common} />
          </>
        );
      case 'USERS':
        return (
          <>
            <Circle cx="9" cy="9" r="2.7" {...common} />
            <Circle cx="15.8" cy="9.4" r="2.3" {...common} />
            <Path d="M5.4 17.6c1.2-2 2.8-3.1 4.8-3.1 2 0 3.6 1.1 4.8 3.1" {...common} />
            <Path d="M13.2 17.6c.8-1.5 1.9-2.3 3.4-2.3 1.2 0 2.1.4 3 .9" {...common} />
          </>
        );
      case 'PHONE':
        return (
          <Path
            d="M8.1 5.8l2.1 2.4-1.5 2.2c.8 1.7 2.2 3.1 3.9 4l2.2-1.6 2.5 2.1-1.2 2.4c-.4.8-1.3 1.2-2.2 1-4.9-1.2-8.7-5.1-9.9-9.9-.2-.9.2-1.8 1-2.2l3.1-.4z"
            {...common}
          />
        );
      case 'INFO':
        return (
          <>
            <Circle cx="12" cy="12" r="8.2" {...common} />
            <Line x1="12" y1="10.2" x2="12" y2="15.8" {...common} />
            <Circle cx="12" cy="7.2" r="0.9" fill={color} />
          </>
        );
      case 'LESSON':
        return (
          <>
            <Path d="M5.5 6.2h5.6c1.5 0 2.8.8 3.4 2 0-1.2 1.3-2 2.8-2H19v11.6h-1.7c-1.4 0-2.5.3-3.4 1.1-.9-.8-2-1.1-3.4-1.1H5.5V6.2z" {...common} />
            <Line x1="12.9" y1="8.2" x2="12.9" y2="17.5" {...common} />
          </>
        );
      case 'PRICE':
        return (
          <>
            <Path d="M6 7.5h9.2l3.3 3.3-7 7a2 2 0 01-2.8 0l-5-5a2 2 0 010-2.8l2.3-2.5z" {...common} />
            <Circle cx="13.3" cy="10.1" r="1.1" fill={color} />
          </>
        );
      case 'TEXT':
        return (
          <>
            <Rect x="5" y="4.8" width="14" height="14.5" rx="2.5" {...common} />
            <Line x1="8" y1="9" x2="16" y2="9" {...common} />
            <Line x1="8" y1="12.2" x2="16" y2="12.2" {...common} />
            <Line x1="8" y1="15.4" x2="13.5" y2="15.4" {...common} />
          </>
        );
      case 'TRUST':
        return (
          <>
            <Path d="M12 4.5l6 2v4.4c0 4.1-2.3 6.8-6 8.6-3.7-1.8-6-4.5-6-8.6V6.5l6-2z" {...common} />
            <Path d="M12 8.2l1.1 2.3 2.5.4-1.8 1.8.4 2.5L12 14l-2.2 1.2.4-2.5-1.8-1.8 2.5-.4L12 8.2z" fill={color} stroke="none" />
          </>
        );
      case 'MATCH':
        return (
          <>
            <Circle cx="8" cy="12" r="3.3" {...common} />
            <Circle cx="16" cy="12" r="3.3" {...common} />
            <Path d="M10.6 10.4l2.8 3.2" {...common} />
            <Path d="M10.6 13.6l2.8-3.2" {...common} />
          </>
        );
      case 'STAR':
        return (
          <Path d="M12 4.8l2 4.1 4.5.6-3.2 3.1.8 4.5L12 15l-4.1 2.1.8-4.5-3.2-3.1 4.5-.6L12 4.8z" fill={color} stroke="none" />
        );
      case 'CHECK':
        return (
          <>
            <Circle cx="12" cy="12" r="8.3" {...common} />
            <Path d="M8.1 12.2l2.5 2.5 5.3-5.3" {...common} />
          </>
        );
      case 'FLAG':
        return (
          <>
            <Line x1="7" y1="4.8" x2="7" y2="18.8" {...common} />
            <Path d="M7 6.4h8.4l-2 2.8 2 2.8H7" {...common} />
            <Line x1="7" y1="18.8" x2="4.8" y2="18.8" {...common} />
          </>
        );
      case 'KEY':
        return (
          <>
            <Circle cx="9.2" cy="12" r="3.2" {...common} />
            <Path d="M12.3 12h6.4M16.6 12v2.2M14.8 12v1.5" {...common} />
          </>
        );
      case 'SEARCH':
        return (
          <>
            <Circle cx="10.5" cy="10.5" r="4.8" {...common} />
            <Line x1="14.2" y1="14.2" x2="19" y2="19" {...common} />
            <Circle cx="9.2" cy="10.1" r="0.9" fill={color} />
            <Circle cx="11.8" cy="10.1" r="0.9" fill={color} />
          </>
        );
      case 'BELL':
        return (
          <>
            <Path d="M7.5 15.4V11a4.5 4.5 0 119 0v4.4l1.2 1.4H6.3l1.2-1.4z" {...common} />
            <Path d="M10 18.2a2.2 2.2 0 004 0" {...common} />
          </>
        );
      case 'INSTRUCTOR':
        return (
          <>
            <Circle cx="10" cy="10" r="3.2" {...common} />
            <Path d="M5.8 18.2c1.2-2.2 2.7-3.4 4.9-3.4 1.1 0 2.1.3 3 .9" {...common} />
            <Path d="M16.2 7.1l.7 1.4 1.6.2-1.1 1.1.3 1.5-1.5-.8-1.4.8.2-1.5-1-1.1 1.5-.2.7-1.4z" fill={color} stroke="none" />
          </>
        );
      case 'STUDENT':
        return (
          <>
            <Circle cx="12" cy="8.4" r="3" {...common} />
            <Path d="M6.2 18.1c1.5-2.5 3.5-3.8 5.8-3.8 2.4 0 4.4 1.3 5.8 3.8" {...common} />
            <Path d="M7.2 6.3L12 4l4.8 2.3L12 8.6 7.2 6.3z" {...common} />
          </>
        );
      case 'REQUESTS':
        return (
          <>
            <Rect x="6.3" y="5.5" width="11.4" height="14" rx="2.4" {...common} />
            <Line x1="9" y1="9.2" x2="15" y2="9.2" {...common} />
            <Line x1="9" y1="12.3" x2="15" y2="12.3" {...common} />
            <Path d="M9.2 15.5l1.4 1.4 3.2-3.2" {...common} />
          </>
        );
      case 'LOGOUT':
        return (
          <>
            <Path d="M9 4.8H6.8A1.8 1.8 0 005 6.6v10.8a1.8 1.8 0 001.8 1.8H9" {...common} />
            <Path d="M12.2 8.2l4 3.8-4 3.8" {...common} />
            <Line x1="8.5" y1="12" x2="16" y2="12" {...common} />
          </>
        );
      case 'PRIVACY':
        return (
          <>
            <Path d="M12 4.5l6 2v4.4c0 4.1-2.3 6.8-6 8.6-3.7-1.8-6-4.5-6-8.6V6.5l6-2z" {...common} />
            <Rect x="9.1" y="10.4" width="5.8" height="4.6" rx="1.2" {...common} />
            <Path d="M10.3 10.4V9.3a1.7 1.7 0 013.4 0v1.1" {...common} />
          </>
        );
      case 'LEVEL':
        return (
          <>
            <Rect x="5" y="13.5" width="3" height="5" rx="1" fill={color} />
            <Rect x="10.5" y="10.5" width="3" height="8" rx="1" fill={color} opacity="0.8" />
            <Rect x="16" y="7.5" width="3" height="11" rx="1" fill={color} opacity="0.6" />
          </>
        );
      case 'SUPPORT':
        return (
          <>
            <Path d="M6.2 7.2h11.6a2.2 2.2 0 012.2 2.2v5.2a2.2 2.2 0 01-2.2 2.2H12l-3.6 2.3v-2.3H6.2A2.2 2.2 0 014 14.6V9.4a2.2 2.2 0 012.2-2.2z" {...common} />
            <Circle cx="9" cy="12" r="0.8" fill={color} />
            <Circle cx="12" cy="12" r="0.8" fill={color} />
            <Circle cx="15" cy="12" r="0.8" fill={color} />
          </>
        );
      case 'CHAT':
        return (
          <>
            <Path d="M5.2 7.4h9.6A2.2 2.2 0 0117 9.6v4.8a2.2 2.2 0 01-2.2 2.2H10l-3 2v-2H7.4a2.2 2.2 0 01-2.2-2.2V9.6a2.2 2.2 0 012-2.2z" {...common} />
            <Path d="M14.8 10h2a2 2 0 012 2v3.8a2 2 0 01-2 2h-.8v1.8l-2.6-1.8" {...common} />
          </>
        );
      case 'LOCATION':
        return (
          <>
            <Path d="M12 19c-3.2-3.2-5.2-6-5.2-8.8A5.2 5.2 0 0112 5a5.2 5.2 0 015.2 5.2c0 2.8-2 5.6-5.2 8.8z" {...common} />
            <Circle cx="12" cy="10.2" r="1.8" {...common} />
          </>
        );
      case 'CLOCK':
        return (
          <>
            <Circle cx="12" cy="12" r="8.2" {...common} />
            <Path d="M12 8v4.2l2.8 2" {...common} />
          </>
        );
      case 'MAP':
        return (
          <>
            <Path d="M5.5 7.2l4.3-1.6 4.4 1.6 4.3-1.6v11.2l-4.3 1.6-4.4-1.6-4.3 1.6V7.2z" {...common} />
            <Line x1="9.8" y1="5.6" x2="9.8" y2="18.4" {...common} />
            <Line x1="14.2" y1="7.2" x2="14.2" y2="20" {...common} />
          </>
        );
      case 'CALENDAR':
        return (
          <>
            <Rect x="4.8" y="6.3" width="14.4" height="13.2" rx="2.2" {...common} />
            <Line x1="4.8" y1="10" x2="19.2" y2="10" {...common} />
            <Line x1="8.4" y1="4.8" x2="8.4" y2="7.6" {...common} />
            <Line x1="15.6" y1="4.8" x2="15.6" y2="7.6" {...common} />
            <Rect x="8.3" y="12.3" width="3.2" height="3.2" rx="0.8" fill={color} />
          </>
        );
      case 'FEED':
        return (
          <>
            <Rect x="5.1" y="5.6" width="13.8" height="12.8" rx="2.4" {...common} />
            <Line x1="8" y1="9.2" x2="16" y2="9.2" {...common} />
            <Line x1="8" y1="12.2" x2="16" y2="12.2" {...common} />
            <Line x1="8" y1="15.2" x2="13.5" y2="15.2" {...common} />
            <Circle cx="18.1" cy="7" r="2.1" fill={color} />
          </>
        );
      case 'PHOTO':
        return (
          <>
            <Rect x="5.1" y="6.1" width="13.8" height="11.8" rx="2.2" {...common} />
            <Circle cx="9.2" cy="10" r="1.4" {...common} />
            <Path d="M7.1 15.8l3.4-3.6 2.7 2.6 1.7-1.8 2 2.8" {...common} />
          </>
        );
      case 'FILTER':
        return (
          <>
            <Path d="M5.5 7h13M8.5 12h7M10.5 17h3" {...common} />
            <Circle cx="15.2" cy="7" r="1.2" fill={color} />
            <Circle cx="9.3" cy="12" r="1.2" fill={color} />
            <Circle cx="12" cy="17" r="1.2" fill={color} />
          </>
        );
      case 'BAN':
        return (
          <>
            <Circle cx="12" cy="12" r="8.2" {...common} />
            <Line x1="7.2" y1="16.8" x2="16.8" y2="7.2" {...common} />
          </>
        );
      case 'CLOSE':
        return (
          <>
            <Line x1="7.4" y1="7.4" x2="16.6" y2="16.6" {...common} />
            <Line x1="16.6" y1="7.4" x2="7.4" y2="16.6" {...common} />
          </>
        );
      case 'HOME':
        return (
          <>
            <Path d="M4.5 10.7L12 4.8l7.5 5.9" {...common} />
            <Path d="M6.8 9.8v9.1h10.4V9.8" {...common} />
            <Rect x="10.2" y="13.2" width="3.6" height="5.7" rx="1" {...common} />
          </>
        );
      case 'RENTAL':
        return (
          <>
            <Circle cx="8.4" cy="12" r="3" {...common} />
            <Path d="M11.2 12h7M16.4 12v2.4M14.5 12v1.7" {...common} />
          </>
        );
      case 'REPORT':
        return (
          <>
            <Line x1="5.2" y1="18.4" x2="19.2" y2="18.4" {...common} />
            <Rect x="6" y="11.6" width="2.8" height="6.8" rx="1" fill={color} />
            <Rect x="10.6" y="8.8" width="2.8" height="9.6" rx="1" fill={color} opacity="0.82" />
            <Rect x="15.2" y="6" width="2.8" height="12.4" rx="1" fill={color} opacity="0.64" />
          </>
        );
      case 'SETTINGS':
        return (
          <>
            <Line x1="5.5" y1="8" x2="18.5" y2="8" {...common} />
            <Line x1="5.5" y1="12" x2="18.5" y2="12" {...common} />
            <Line x1="5.5" y1="16" x2="18.5" y2="16" {...common} />
            <Circle cx="9" cy="8" r="1.7" fill={color} />
            <Circle cx="14.5" cy="12" r="1.7" fill={color} />
            <Circle cx="10.8" cy="16" r="1.7" fill={color} />
          </>
        );
      case 'DASHBOARD':
        return (
          <>
            <Rect x="5" y="5" width="5.8" height="5.8" rx="1.4" {...common} />
            <Rect x="13.2" y="5" width="5.8" height="5.8" rx="1.4" {...common} />
            <Rect x="5" y="13.2" width="5.8" height="5.8" rx="1.4" {...common} />
            <Rect x="13.2" y="13.2" width="5.8" height="5.8" rx="1.4" {...common} />
          </>
        );
      case 'SH':
        return (
          <>
            <Rect x="4.5" y="6" width="15" height="12" rx="2.6" {...common} />
            <Line x1="12" y1="6" x2="12" y2="18" {...common} />
            <Circle cx="12" cy="12" r="2.2" {...common} />
          </>
        );
      case 'EK':
        return (
          <>
            <Ellipse cx="10.2" cy="10.3" rx="3.2" ry="4.2" {...common} />
            <Line x1="12.8" y1="13.3" x2="17.8" y2="18.3" {...common} />
            <Circle cx="16.8" cy="7.4" r="1.7" {...common} />
          </>
        );
      case 'SOCCER':
        return (
          <>
            <Circle cx="12" cy="12" r="8" {...common} />
            <Path d="M12 8.4l2.2 1.6-.8 2.6h-2.8L9.8 10 12 8.4z" {...common} />
            <Line x1="8.2" y1="14.2" x2="10.4" y2="12.6" {...common} />
            <Line x1="15.8" y1="14.2" x2="13.6" y2="12.6" {...common} />
          </>
        );
      case 'BASKETBALL':
        return (
          <>
            <Circle cx="12" cy="12" r="8" {...common} />
            <Path d="M4.8 12h14.4M12 4.8c2.2 2.2 3.4 4.6 3.4 7.2S14.2 17 12 19.2M12 4.8C9.8 7 8.6 9.4 8.6 12s1.2 5 3.4 7.2" {...common} />
          </>
        );
      case 'TENNIS':
        return (
          <>
            <Circle cx="12" cy="12" r="8" {...common} />
            <Path d="M8 5.6c2.2 1.6 3.4 3.8 3.4 6.4S10.2 16.8 8 18.4" {...common} />
            <Path d="M16 5.6c-2.2 1.6-3.4 3.8-3.4 6.4s1.2 4.8 3.4 6.4" {...common} />
          </>
        );
      case 'VOLLEYBALL':
        return (
          <>
            <Circle cx="12" cy="12" r="8" {...common} />
            <Path d="M7.2 8.2c2.6.5 4.8 2 6.2 4.2M14.6 5.4c.3 2.4-.3 4.7-1.8 6.8M6.2 14.4c2.2-.9 4.7-1 7-.2" {...common} />
          </>
        );
      case 'SWIM':
        return (
          <>
            <Circle cx="9" cy="8.2" r="2" {...common} />
            <Path d="M11 10.2l3.1 1.3 2.2-2.2" {...common} />
            <Path d="M4.5 16.2c1.3 0 1.9-.8 3.1-.8s1.8.8 3 .8 1.8-.8 3-.8 1.8.8 3 .8 1.8-.8 3.1-.8" {...common} />
          </>
        );
      case 'RUN':
        return (
          <>
            <Circle cx="13.3" cy="6.8" r="1.8" {...common} />
            <Path d="M11.8 9.2l-2.4 2.5 2.6 1.4 1.4 3.1" {...common} />
            <Path d="M11.6 10.2l3 .8 2-2.2" {...common} />
            <Path d="M9.5 12.2l-2.4 3.3" {...common} />
          </>
        );
      case 'FITNESS':
        return (
          <>
            <Rect x="3.8" y="9.1" width="2.2" height="5.8" rx="1" fill={color} />
            <Rect x="6.7" y="7.5" width="2" height="9" rx="1" fill={color} />
            <Line x1="8.8" y1="12" x2="15.2" y2="12" {...common} />
            <Rect x="15.3" y="7.5" width="2" height="9" rx="1" fill={color} />
            <Rect x="18" y="9.1" width="2.2" height="5.8" rx="1" fill={color} />
          </>
        );
      case 'BIKE':
        return (
          <>
            <Circle cx="7.2" cy="16.2" r="3" {...common} />
            <Circle cx="16.8" cy="16.2" r="3" {...common} />
            <Path d="M7.2 16.2l3.1-5.4h2.4l2.2 5.4M10.3 10.8l2.2 0 1.7-2.2M12.7 10.8h2.1" {...common} />
          </>
        );
      case 'SPORT':
        return (
          <>
            <Circle cx="12" cy="12" r="7.8" {...common} />
            <Path d="M12 7.6l1.4 2.9 3.1.4-2.2 2.1.5 3.1-2.8-1.4-2.8 1.4.5-3.1-2.2-2.1 3.1-.4L12 7.6z" {...common} />
          </>
        );
      case 'ADD':
        return (
          <>
            <Circle cx="12" cy="12" r="8.2" {...common} />
            <Line x1="12" y1="8" x2="12" y2="16" {...common} />
            <Line x1="8" y1="12" x2="16" y2="12" {...common} />
          </>
        );
      case 'ARROW_RIGHT':
        return <Polyline points="9,6 15,12 9,18" {...common} />;
      case 'DOTS':
        return (
          <>
            <Circle cx="7" cy="12" r="1.5" fill={color} />
            <Circle cx="12" cy="12" r="1.5" fill={color} />
            <Circle cx="17" cy="12" r="1.5" fill={color} />
          </>
        );
      case 'FEMALE':
        return (
          <>
            <Circle cx="12" cy="9" r="4" {...common} />
            <Line x1="12" y1="13" x2="12" y2="19" {...common} />
            <Line x1="9.5" y1="16.5" x2="14.5" y2="16.5" {...common} />
          </>
        );
      case 'MALE':
        return (
          <>
            <Circle cx="10" cy="14" r="4" {...common} />
            <Path d="M13.5 10.5l4.5-4.5M14.5 6h3.5v3.5" {...common} />
          </>
        );
      case 'OTHER':
        return (
          <>
            <Circle cx="12" cy="8.5" r="3.2" {...common} />
            <Path d="M7.5 18.2c1.2-2.2 2.8-3.3 4.5-3.3s3.3 1.1 4.5 3.3" {...common} />
            <Line x1="17.2" y1="6.3" x2="20" y2="9.1" {...common} />
            <Line x1="20" y1="6.3" x2="17.2" y2="9.1" {...common} />
          </>
        );
      case 'GOOGLE':
        return (
          <>
            <Circle cx="12" cy="12" r="7.8" {...common} />
            <Path d="M16 12h-4.2" {...common} />
            <Path d="M11.8 8.2A4.3 4.3 0 108.1 15.6" {...common} />
          </>
        );
      case 'FACEBOOK':
        return (
          <>
            <Rect x="6.2" y="4.8" width="11.6" height="14.4" rx="3" {...common} />
            <Path d="M13.8 8.4h-1.4c-.9 0-1.4.5-1.4 1.4v1.4h2.8l-.3 2.3H11v4" {...common} />
          </>
        );
      default:
        return (
          <Path
            d="M12 4.8l1.6 4.1 4.1 1.6-4.1 1.6-1.6 4.1-1.6-4.1-4.1-1.6 4.1-1.6L12 4.8z"
            fill={color}
            stroke="none"
          />
        );
    }
  };

  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {renderIcon()}
    </Svg>
  );
};

export default SportMateIcon;
