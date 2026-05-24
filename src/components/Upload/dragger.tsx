import React, { FC, useState, DragEvent, ReactNode, useRef } from 'react'
import classNames from 'classnames'

interface DraggerProps {
  onFile: (files: FileList) => void;
  children?: ReactNode;
  style?:React.CSSProperties
}

export const Dragger: FC<DraggerProps> = (props) => {
  const { onFile, children, style} = props
  const [ dragOver, setDragOver ] = useState(false)
  const fileInput = useRef<HTMLInputElement>(null)
  const klass = classNames('viking-uploader-dragger', {
    'is-dragover': dragOver
  })
  const handleDrop = (e: DragEvent<HTMLElement>) => {
    e.preventDefault()
    setDragOver(false)
    onFile(e.dataTransfer.files)
  }
  const handleDrag = (e: DragEvent<HTMLElement>, over: boolean) => {
    e.preventDefault()
    setDragOver(over)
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
      onDragOver={e => { handleDrag(e, true)}}
      onDragLeave={e => { handleDrag(e, false)}}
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