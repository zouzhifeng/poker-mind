import type { GlobalThemeOverrides } from 'naive-ui'

export const themeOverrides: GlobalThemeOverrides = {
  common: {
    bodyColor: '#0D0E11',
    cardColor: '#151619',
    modalColor: '#17181C',
    popoverColor: '#1A1B20',
    borderColor: 'rgba(255, 255, 255, 0.09)',
    textColor1: 'rgba(255, 255, 255, 0.92)',
    textColor2: 'rgba(255, 255, 255, 0.65)',
    textColor3: 'rgba(255, 255, 255, 0.42)',
    primaryColor: '#7C83F7',
    primaryColorHover: '#9298FF',
    primaryColorPressed: '#686FE0',
    primaryColorSuppl: '#7C83F7',
    errorColor: '#F26D78',
    successColor: '#48B88A',
    warningColor: '#E5B454',
    borderRadius: '8px',
    boxShadow1: '0 1px 2px rgba(0, 0, 0, .35), 0 0 0 1px rgba(255, 255, 255, .04)',
    boxShadow2: '0 12px 40px rgba(0, 0, 0, .42), 0 0 0 1px rgba(255, 255, 255, .08)',
  },
  Card: {
    borderColor: 'rgba(255, 255, 255, 0.08)',
    borderRadius: '10px',
  },
  Button: {
    borderRadiusMedium: '7px',
    borderRadiusSmall: '6px',
  },
  Input: {
    color: '#111216',
    colorFocus: '#131419',
    border: '1px solid rgba(255, 255, 255, .09)',
    borderFocus: '1px solid rgba(124, 131, 247, .72)',
  },
}
