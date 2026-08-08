import React, { FC, useState, DragEvent, ReactNode, useRef } from 'react'
import classNames from 'classnames'

interface DraggerProps {
  onFile: (files: FileList) => void;
  children?: ReactNode;
  style?:React.CSSProperties;
  accept?: string;
  multiple?: boolean;
}

export const Dragger: FC<DraggerProps> = (props) => {
  const { onFile, children, style, accept, multiple } = props
  const [ dragOver, setDragOver ] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  //拖拽进出子元素时 dragleave 也会触发，用计数抵消，避免高亮状态闪烁
  const dragDepth = useRef(0)
  const klass = classNames('viking-uploader-dragger', {
    'is-dragover': dragOver
  })
  const handleDrop = (e: DragEvent<HTMLElement>) => {
    e.preventDefault()
    dragDepth.current = 0
    setDragOver(false)
    onFile(e.dataTransfer.files)
  }
  const handleDragEnter = (e: DragEvent<HTMLElement>) => {
    e.preventDefault()
    dragDepth.current++
    setDragOver(true)
  }
  const handleDragLeave = (e: DragEvent<HTMLElement>) => {
    e.preventDefault()
    dragDepth.current = Math.max(0, dragDepth.current - 1)
    if (dragDepth.current === 0) setDragOver(false)
  }
  const handleDragOver = (e: DragEvent<HTMLElement>) => {
    e.preventDefault() //不阻止默认行为的话 drop 事件不会触发
  }
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      fileInput.current?.click()
    }
  }
  return (
    <div 
      className={klass}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      style={style}
      role="button"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      aria-label="拖拽上传区域"
    >
      <input
        type="file"
        ref={fileInput}
        style={{ display: 'none' }}
        accept={accept}
        multiple={multiple}
        onChange={(e) => {
          if (e.target.files) {
            onFile(e.target.files)
            e.target.value = ''
          }
        }}
      />
      {children}
    </div>
  )
}

export default Dragger;