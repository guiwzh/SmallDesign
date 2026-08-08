import React,{ FC, useContext, useState, useRef, useEffect, FunctionComponentElement, ReactNode } from 'react'
import classNames from 'classnames'
import { MenuContext } from './menu'
import { MenuItemProps } from './menuItem'
import Icon from '../Icon/icon';
import Transition from '../Transition/transition';
export interface SubMenuProps {
  index?: string;
  /**下拉菜单选项的文字 */
  title: string;
  /**下拉菜单选型的扩展类名 */
  className?: string;
  children?: ReactNode;
}

export const SubMenu: FC<SubMenuProps> = ({ index, title, children, className}) => {
  const context = useContext(MenuContext)
  const openedSubMenus = context.defaultOpenSubMenus as Array<string>
  
  const isOpend = (index && context.mode === 'vertical') ? openedSubMenus.includes(index) : false
  const [ menuOpen, setOpen ] = useState(isOpend) //控制下拉菜单的展开
  const classes = classNames('menu-item submenu-item', className, {
    'is-active': context.index === index,
    'is-opened': menuOpen,
    'is-vertical': context.mode === 'vertical'
  })
  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault()
    setOpen(!menuOpen)
  }
  const timer = useRef<ReturnType<typeof setTimeout>>()
  //卸载时清掉悬停延时，否则会在已卸载的组件上 setState
  useEffect(() => () => clearTimeout(timer.current), [])
  const handleMouse = (e: React.MouseEvent, toggle: boolean) => {
    clearTimeout(timer.current)
    e.preventDefault()
    timer.current = setTimeout(() => {
      setOpen(toggle)
    }, 300)
  }
  //键盘操作在两种模式下都要能开合，横向模式仅靠 hover 的话键盘用户根本进不去
  const handleTitleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      clearTimeout(timer.current)
      setOpen(!menuOpen)
    } else if (e.key === 'Escape' && menuOpen) {
      e.preventDefault()
      clearTimeout(timer.current)
      setOpen(false)
    }
  }
  const clickEvents = context.mode === 'vertical' ? {
    onClick: handleClick
  } : {}//仅有水平模式才支持点击展开
  const hoverEvents = context.mode !== 'vertical' ? {
    onMouseEnter: (e: React.MouseEvent) => { handleMouse(e, true)},
    onMouseLeave: (e: React.MouseEvent) => { handleMouse(e, false)}
  } : {}//仅有水平模式才支持鼠标移入移出展开
  
  const renderChildren = () => {
   
    const childrenComponent = React.Children.map(children, (child, i) => {
      if (!React.isValidElement(child)) {
        console.error("Warning: SubMenu has a child which is not a MenuItem component")
        return null
      }
      const childElement = child as FunctionComponentElement<MenuItemProps>
      const displayName = (childElement.type as { displayName?: string })?.displayName
      if (displayName === 'MenuItem' || displayName === 'SubMenu') {
        return React.cloneElement(childElement, {
          index: `${index}-${i}`
        })
      } else {
        console.error("Warning: SubMenu has a child which is not a MenuItem component")
        return null
      }
    })
    return (
      <Transition
        in={menuOpen}
        timeout={300}
        animation="zoom-in-top"
      >
        <ul className='viking-submenu'>
          {childrenComponent}
        </ul>
      </Transition>
    )
  }
  return (
    <li key={index} className={classes} {...hoverEvents}>
      <div
        className="submenu-title"
        role="button"
        tabIndex={context.focusIndex === index ? 0 : -1} //roving tabindex，同 MenuItem
        aria-haspopup="true"
        aria-expanded={menuOpen}
        onKeyDown={handleTitleKeyDown}
        onFocus={() => { if (index) context.onItemFocus?.(index) }}
        {...clickEvents}
      >
        {title}
        <Icon icon="angle-down" className="arrow-icon"/>
      </div>
      {renderChildren()}
    </li>
  )
}

//同 menuItem：SubMenu 依赖 Icon 与 Transition，顶层赋值会把 FontAwesome、
//react-transition-group 一并钉进使用方产物
const SubMenuWithName = /*#__PURE__*/ Object.assign(SubMenu, {
  displayName: 'SubMenu',
})

export default SubMenuWithName;