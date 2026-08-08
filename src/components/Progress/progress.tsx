import React, { FC } from 'react'
import { ThemeProps } from '../Icon/icon'
export interface ProgressProps {
  percent: number;
  strokeHeight?: number;
  showText?: boolean;
  style?: React.CSSProperties;
  theme?: ThemeProps;
}

const Progress: FC<ProgressProps> = (props) => {
  const {
    percent,
    strokeHeight=15,
    showText=true,
    style,
    theme='primary',
  } = props
  //夹取到 0~100，否则传 150 会画出一条 150% 宽的进度条
  const safePercent = Math.min(100, Math.max(0, Number.isFinite(percent) ? percent : 0))
  return (
    <div className="viking-progress-bar" style={style}>
      <div
        className="viking-progress-bar-outer"
        style={{ height: `${strokeHeight}px`}}
        role="progressbar"
        aria-valuenow={safePercent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={`viking-progress-bar-inner color-${theme}`}
          style={{width: `${safePercent}%`}}
        >
          {showText && <span className="inner-text">{`${safePercent}%`}</span>}
        </div>
      </div>
    </div>
  )
}

export default Progress;
