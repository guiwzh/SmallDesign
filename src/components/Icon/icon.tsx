import React, { FC, ReactNode, SVGProps } from 'react'
import classNames from 'classnames'

export type ThemeProps = 'primary' | 'secondary' | 'success' | 'info' | 'warning' | 'danger' | 'light' | 'dark'

/**本库自带的图标名。全部为内联 SVG，无外部图标库依赖。 */
export type IconName =
  | 'file-alt'
  | 'spinner'
  | 'check-circle'
  | 'times-circle'
  | 'times'
  | 'angle-down'
  | 'search'

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'children' | 'ref'> {
  /**图标名 */
  icon: IconName;
  /** 支持框架主题 根据主题显示不同的颜色 */
  theme?: ThemeProps;
  /**持续旋转，用于 loading 态 */
  spin?: boolean;
  /**无障碍标题。传了会渲染成 <title> 并把图标暴露给读屏软件，不传则默认 aria-hidden */
  title?: string;
}

//统一 24x24 网格、描边式画法，颜色走 currentColor，尺寸跟随字号
const paths: Record<IconName, ReactNode> = {
  'file-alt': (
    <>
      <path d="M14 3H7a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1V7z" />
      <path d="M14 3v4h4" />
      <path d="M9 13h6M9 17h6" />
    </>
  ),
  spinner: (
    <>
      <circle cx="12" cy="12" r="9" opacity={0.25} />
      <path d="M21 12a9 9 0 0 0-9-9" />
    </>
  ),
  'check-circle': (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m8 12 3 3 5-6" />
    </>
  ),
  'times-circle': (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m9 9 6 6M15 9l-6 6" />
    </>
  ),
  times: <path d="M6 6l12 12M18 6L6 18" />,
  'angle-down': <path d="m6 9 6 6 6-6" />,
  search: (
    <>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-4.35-4.35" />
    </>
  ),
}

/**
 * 一组内置图标，基于内联 SVG 实现。
 *
 * 不依赖任何外部图标库，使用方无需注册即可显示。尺寸随字号走（1em），
 * 用 `font-size` 或 `style` 调整大小，用 `theme` 或 `color` 调整颜色。
 *
 * ~~~js
 * import { Icon } from '@guiwzh/small-design'
 * ~~~
 */
export const Icon: FC<IconProps> = (props) => {
  const { className, theme, icon, spin, title, ...restProps } = props
  const classes = classNames('viking-icon', className, {
    [`icon-${theme}`]: theme,
    'icon-spin': spin,
  })
  //只要有任一种无障碍名称，就不能再 aria-hidden，否则读屏会整个跳过这个图标
  const labelled = Boolean(title || restProps['aria-label'] || restProps['aria-labelledby'])
  return (
    <svg
      className={classes}
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      focusable="false"
      role={labelled ? 'img' : undefined}
      aria-hidden={labelled ? undefined : true}
      {...restProps}
    >
      {title ? <title>{title}</title> : null}
      {paths[icon]}
    </svg>
  )
}

export default Icon;
