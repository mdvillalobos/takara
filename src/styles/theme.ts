export const colors = {
    // Surfaces
    background: '#1C2B30',
    surface: '#26393F',
    surfaceElevated: '#263B41',
    surfaceInset: '#1C3036',
    surfaceSubtle: '#1E3035',
    surfaceInteractive: '#293E44',
    surfaceSelected: '#2B4146',
    surfaceActive: '#2E454B',
    surfaceTinted: '#2C4147',
    surfaceSoft: '#30494F',
    surfaceRaised: '#344C52',
    surfaceHighlighted: '#3C555C',
    surfaceMuted: '#405C62',

    // Gradient
    gradientStart: '#1C2B30',
    gradientEnd: '#263B40',

    accountGradientStart: '#35565D',
    accountArcBlue: '#80B9EE12',
    accountArcGreen: '#8ED88714',
    accountBadge: '#1C303680',

    // Brand and interactions
    primary: '#51B449',
    primaryDark: '#328234',
    primaryDeep: '#102918',
    primaryDisabled: '#3F684B',
    primaryDisabledShadow: '#274832',
    onPrimaryDisabled: '#CEE5D1',
    onPrimary: '#FFFFFF',
    focusRing: '#EDC04B', // Button keyboard focus only

    // Text and symbols
    text: '#F5F7F7',
    textSecondary: '#A9BDC0',
    textMuted: '#829B9F',
    textSoft: '#C0D0D2',
    textSubtle: '#BFD1D4',
    textLight: '#D9E8E8',
    textWarm: '#F3F8ED',
    textInverse: '#152B30',

    // Accents
    accentGreen: '#51B449',
    accentGreenLight: '#BBEFB6',
    accentGreenDark: '#4F8F49',
    onGreen: '#8ED887',

    accentAmber: '#EDC04B',
    accentAmberLight: '#FFF0B1',
    accentAmberDark: '#B28C30',
    calendarPaper: '#F2E9CE',

    accentBlue: '#69D0DA',
    accentBlueStrong: '#42A8B7',
    accentBlueDark: '#2E7883',

    accentViolet: '#D796D4',
    accentVioletStrong: '#AA469F',
    accentVioletDark: '#793373',

    accentRed: '#FF9693',
    accentRedLight: '#FFC3C1',
    accentRedDark: '#C45F60',

    // Tints
    tintGreen: '#365D40',
    tintGreenDeep: '#375641',
    tintTeal: '#354E4D',

    // Indicators
    track: '#172A30',
    trackSubtle: '#1B2931',
    guide: '#7E9696',

    // Shadows and overlays
    shadow: '#122328',
    shadowDeep: '#102025',
    shadowRaised: '#182C32',
    shadowSoft: '#10232820',
    shadowFloating: '#11232850',
    shadowInset: '#142B3026',
    shadowOverlay: '#0F202780',
    overlay: '#111319A5',
    transparent: 'transparent',
} as const;

export const fonts = {
    regular: 'Nunito_400Regular',
    medium: 'Nunito_600SemiBold',
    bold: 'Nunito_700Bold',
    extraBold: 'Nunito_800ExtraBold',
    black: 'Nunito_900Black',
    display: 'LilitaOne_400Regular',
} as const;

export const radius = {
    xxs: 6,
    xs: 8,
    sm: 12,
    md: 14,
    lg: 18,
    xl: 22,
    xxl: 26,
    full: 9999,
    ellipse: '50%',
} as const;

export const fontSize = {
    xs: 10,
    sm: 11,
    md: 12,
    lg: 14,
    xl: 16,
    xxl: 18,
    xxxl: 20,
    displaySm: 24,
    displayMd: 27,
    displayXl: 44,
    display: 34,
} as const;
