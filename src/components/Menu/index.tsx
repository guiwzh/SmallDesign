import { FC } from 'react'
import Menu, { MenuProps } from './menu'
import SubMenu, { SubMenuProps } from './subMenu'
import MenuItem, { MenuItemProps } from './menuItem'


export type IMenuComponent = FC<MenuProps> & {
  Item: FC<MenuItemProps>,
  SubMenu: FC<SubMenuProps>
}
/**
 * 用带 #__PURE__ 标注的 Object.assign 挂载子组件。
 *
 * 原先写成两条顶层赋值语句（TransMenu.Item = MenuItem），打包器会把它当成无法移除的
 * 模块副作用，于是 MenuItem、SubMenu 以及它们背后的 Icon / Transition 会被一并钉死在
 * 产物里 —— 哪怕使用方只 import 了 Button。加上标注后，Menu 未被引用时整个表达式可被摇掉。
 */
const TransMenu = /*#__PURE__*/ Object.assign(Menu, {
  Item: MenuItem,
  SubMenu: SubMenu,
}) as IMenuComponent

export { default as MenuItem } from './menuItem'
export { default as SubMenu } from './subMenu'
export default TransMenu;